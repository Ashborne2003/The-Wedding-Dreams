import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  canManageTeam,
  extractBearerToken,
  normalizeAdminRole,
  normalizePermissions,
  resolveAdminCaller,
} from '@/lib/adminRbac';
import { logServerAdminAction } from '@/lib/auditLog';

interface CreateTeamBody {
  accessToken?: string;
  staffName?: string;
  email?: string;
  full_name?: string;
  password?: string;
  role?: string;
  permissions?: Record<string, unknown>;
}

interface UpdateTeamBody {
  accessToken?: string;
  staffName?: string;
  id?: string;
  full_name?: string;
  role?: string;
  permissions?: Record<string, unknown>;
  is_active?: boolean;
  new_password?: string;
}

export async function GET(request: NextRequest) {
  try {
    const queryToken =
      request.nextUrl.searchParams.get('accessToken') ?? undefined;
    const resolved = await resolveAdminCaller(request, queryToken);

    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    if (!canManageTeam(resolved.profile)) {
      return NextResponse.json(
        { ok: false, error: 'Insufficient permissions to view team members.' },
        { status: 403 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const accessToken = extractBearerToken(request, queryToken);

    const dbClient =
      resolved.serviceClient ??
      (supabaseUrl && anonKey && accessToken
        ? createClient(supabaseUrl, anonKey, {
            auth: { persistSession: false, autoRefreshToken: false },
            global: { headers: { Authorization: `Bearer ${accessToken}` } },
          })
        : null);

    if (!dbClient) {
      return NextResponse.json({
        ok: true,
        members: [],
        tableMissing: false,
      });
    }

    const { data, error } = await dbClient
      .from('admin_users')
      .select('id, email, full_name, role, permissions, is_active, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      const msg = (error.message || '').toLowerCase();
      const missing =
        error.code === '42P01' ||
        error.code === 'PGRST205' ||
        msg.includes('admin_users') ||
        msg.includes('does not exist');
      return NextResponse.json({
        ok: true,
        members: [],
        tableMissing: missing,
      });
    }

    const members = (Array.isArray(data) ? data : []).map((row) => {
      const role = normalizeAdminRole(row.role);
      return {
        id: String(row.id),
        email: String(row.email ?? ''),
        full_name: String(row.full_name ?? ''),
        role,
        permissions: normalizePermissions(row.permissions, role),
        is_active: row.is_active !== false,
        created_at: row.created_at ? String(row.created_at) : undefined,
      };
    });

    return NextResponse.json({
      ok: true,
      members,
      tableMissing: false,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to fetch team members.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as CreateTeamBody;
    const resolved = await resolveAdminCaller(request, body.accessToken);

    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    if (!canManageTeam(resolved.profile)) {
      return NextResponse.json(
        { ok: false, error: 'Only Founders, Owners, or Managers can add team members.' },
        { status: 403 }
      );
    }

    const serviceClient = resolved.serviceClient;
    if (!serviceClient) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'SUPABASE_SERVICE_ROLE_KEY is required on the server to create team accounts.',
        },
        { status: 500 }
      );
    }

    const email = (body.email ?? '').trim().toLowerCase();
    const fullName = (body.full_name ?? '').trim();
    const password = body.password ?? '';
    const role = normalizeAdminRole(body.role);
    const permissions = normalizePermissions(body.permissions, role);

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { ok: false, error: 'Please enter a valid work email address.' },
        { status: 400 }
      );
    }
    if (!fullName) {
      return NextResponse.json(
        { ok: false, error: 'Full name is required.' },
        { status: 400 }
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { ok: false, error: 'Temporary password must be at least 8 characters.' },
        { status: 400 }
      );
    }

    const { data: authCreated, error: authErr } =
      await serviceClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });

    if (authErr || !authCreated?.user) {
      return NextResponse.json(
        {
          ok: false,
          error:
            authErr?.message ||
            'Unable to create Supabase Auth account for this email.',
        },
        { status: 400 }
      );
    }

    const userId = authCreated.user.id;
    const { data: insertedRow, error: insertErr } = await serviceClient
      .from('admin_users')
      .insert({
        id: userId,
        email,
        full_name: fullName,
        role,
        permissions,
        is_active: true,
      })
      .select('id, email, full_name, role, permissions, is_active, created_at')
      .single();

    if (insertErr) {
      // Roll back the orphaned auth user so state remains consistent
      await serviceClient.auth.admin.deleteUser(userId).catch(() => null);
      return NextResponse.json(
        {
          ok: false,
          error:
            insertErr.message ||
            'Failed to store team member profile in admin_users.',
        },
        { status: 500 }
      );
    }

    await logServerAdminAction(serviceClient, {
      action: 'CREATE_TEAM_MEMBER',
      entityType: 'Team',
      entityId: userId,
      entityName: `${fullName} (${email})`,
      adminEmail: resolved.profile.email,
      staffName: body.staffName || resolved.profile.full_name,
      before: 'None',
      after: `${role} (Active)`,
      summary: `Created ${role} team member: ${fullName} (${email})`,
      details: { role, permissions },
    });

    return NextResponse.json(
      {
        ok: true,
        member: {
          id: String(insertedRow.id),
          email: String(insertedRow.email),
          full_name: String(insertedRow.full_name),
          role: normalizeAdminRole(insertedRow.role),
          permissions: normalizePermissions(
            insertedRow.permissions,
            normalizeAdminRole(insertedRow.role)
          ),
          is_active: insertedRow.is_active !== false,
          created_at: insertedRow.created_at
            ? String(insertedRow.created_at)
            : undefined,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error while creating team member.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as UpdateTeamBody;
    const resolved = await resolveAdminCaller(request, body.accessToken);

    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    if (!canManageTeam(resolved.profile)) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Only Founders, Owners, or Managers can update team members.',
        },
        { status: 403 }
      );
    }

    const serviceClient = resolved.serviceClient;
    if (!serviceClient) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'SUPABASE_SERVICE_ROLE_KEY is required on the server to update team members.',
        },
        { status: 500 }
      );
    }

    const targetId = (body.id ?? '').trim();
    if (!targetId) {
      return NextResponse.json(
        { ok: false, error: 'Target team member ID is required.' },
        { status: 400 }
      );
    }

    if (targetId === resolved.profile.id && body.is_active === false) {
      return NextResponse.json(
        { ok: false, error: 'You cannot deactivate your own active account.' },
        { status: 400 }
      );
    }

    const { data: existingRow, error: fetchErr } = await serviceClient
      .from('admin_users')
      .select('id, email, full_name, role, permissions, is_active, created_at')
      .eq('id', targetId)
      .maybeSingle();

    if (fetchErr || !existingRow) {
      return NextResponse.json(
        { ok: false, error: 'Team member not found in admin_users.' },
        { status: 404 }
      );
    }

    const targetEmail = String(existingRow.email ?? '');
    const targetName = String(existingRow.full_name ?? targetEmail);
    const prevRole = normalizeAdminRole(existingRow.role);
    const prevActive = existingRow.is_active !== false;

    // 1. Optional Password Reset
    if (typeof body.new_password === 'string' && body.new_password.length > 0) {
      if (body.new_password.length < 8) {
        return NextResponse.json(
          { ok: false, error: 'New password must be at least 8 characters.' },
          { status: 400 }
        );
      }

      const { error: pwErr } = await serviceClient.auth.admin.updateUserById(
        targetId,
        { password: body.new_password }
      );

      if (pwErr) {
        return NextResponse.json(
          { ok: false, error: pwErr.message || 'Unable to reset password.' },
          { status: 400 }
        );
      }

      await logServerAdminAction(serviceClient, {
        action: 'RESET_PASSWORD',
        entityType: 'Team',
        entityId: targetId,
        entityName: `${targetName} (${targetEmail})`,
        adminEmail: resolved.profile.email,
        staffName: body.staffName || resolved.profile.full_name,
        before: 'Previous password',
        after: 'Updated by Admin',
        summary: `Reset password for ${targetName} (${targetEmail})`,
      });
    }

    // 2. Optional Profile / Role / Permissions / Kill-Switch Update
    const updatePatch: Record<string, unknown> = {};
    const nextRole =
      body.role !== undefined ? normalizeAdminRole(body.role) : prevRole;
    if (body.role !== undefined) {
      updatePatch.role = nextRole;
    }
    if (body.full_name !== undefined && body.full_name.trim()) {
      updatePatch.full_name = body.full_name.trim();
    }
    if (body.permissions !== undefined) {
      updatePatch.permissions = normalizePermissions(body.permissions, nextRole);
    }
    if (typeof body.is_active === 'boolean') {
      updatePatch.is_active = body.is_active;
    }

    let updatedRow = existingRow;

    if (Object.keys(updatePatch).length > 0) {
      const { data: savedRow, error: updErr } = await serviceClient
        .from('admin_users')
        .update(updatePatch)
        .eq('id', targetId)
        .select('id, email, full_name, role, permissions, is_active, created_at')
        .single();

      if (updErr || !savedRow) {
        return NextResponse.json(
          {
            ok: false,
            error: updErr?.message || 'Unable to update team member record.',
          },
          { status: 500 }
        );
      }
      updatedRow = savedRow;

      const isDeactivating = prevActive && body.is_active === false;
      const nextActive = savedRow.is_active !== false;

      const changeSummaryParts: string[] = [];
      if (prevRole !== nextRole) {
        changeSummaryParts.push(`Role: ${prevRole} → ${nextRole}`);
      }
      if (prevActive !== nextActive) {
        changeSummaryParts.push(
          `Status: ${prevActive ? 'Active' : 'Deactivated'} → ${nextActive ? 'Active' : 'Deactivated'}`
        );
      }
      if (body.permissions !== undefined) {
        changeSummaryParts.push('Permissions updated');
      }

      await logServerAdminAction(serviceClient, {
        action: isDeactivating
          ? 'DEACTIVATE_TEAM_MEMBER'
          : 'UPDATE_TEAM_MEMBER',
        entityType: 'Team',
        entityId: targetId,
        entityName: `${String(savedRow.full_name)} (${targetEmail})`,
        adminEmail: resolved.profile.email,
        staffName: body.staffName || resolved.profile.full_name,
        before: {
          role: prevRole,
          is_active: prevActive,
        },
        after: {
          role: nextRole,
          is_active: nextActive,
        },
        summary:
          changeSummaryParts.join(' · ') ||
          `Updated team settings for ${String(savedRow.full_name)}`,
      });
    }

    const finalRole = normalizeAdminRole(updatedRow.role);
    return NextResponse.json({
      ok: true,
      member: {
        id: String(updatedRow.id),
        email: String(updatedRow.email),
        full_name: String(updatedRow.full_name),
        role: finalRole,
        permissions: normalizePermissions(updatedRow.permissions, finalRole),
        is_active: updatedRow.is_active !== false,
        created_at: updatedRow.created_at
          ? String(updatedRow.created_at)
          : undefined,
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error while updating team member.' },
      { status: 500 }
    );
  }
}
