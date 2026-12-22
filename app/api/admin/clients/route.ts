import { NextRequest, NextResponse } from 'next/server';
import { resolveAdminCaller } from '@/lib/adminRbac';
import {
  canManageClientsPortal,
  isMissingRelationError,
} from '@/lib/clientPortalServer';
import {
  AdminClientWorkspaceItem,
  ClientEvent,
  ClientMessage,
  ClientProfile,
  ClientShortlistRecord,
} from '@/lib/clientPortalTypes';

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

    if (!canManageClientsPortal(resolved.profile)) {
      return NextResponse.json(
        { ok: false, error: 'Insufficient permissions for Clients & Chat.' },
        { status: 403 }
      );
    }

    const serviceClient = resolved.serviceClient;
    if (!serviceClient) {
      return NextResponse.json({
        ok: true,
        clients: [],
        tableMissing: false,
        missingServiceKey: true,
      });
    }

    const [profRes, slRes, evRes, msgRes] = await Promise.all([
      serviceClient
        .from('client_profiles')
        .select('*')
        .order('updated_at', { ascending: false }),
      serviceClient
        .from('client_shortlists')
        .select('*')
        .order('created_at', { ascending: false }),
      serviceClient
        .from('client_events')
        .select('*')
        .order('created_at', { ascending: false }),
      serviceClient
        .from('client_messages')
        .select('*')
        .order('created_at', { ascending: true }),
    ]);

    if (
      isMissingRelationError(profRes.error) ||
      isMissingRelationError(evRes.error)
    ) {
      return NextResponse.json({
        ok: true,
        clients: [],
        tableMissing: true,
      });
    }

    const profiles = (profRes.data ?? []) as ClientProfile[];
    const shortlists = (slRes.data ?? []) as ClientShortlistRecord[];
    const events = (evRes.data ?? []) as ClientEvent[];
    const messages = (msgRes.data ?? []) as ClientMessage[];

    const byKey = new Map<string, AdminClientWorkspaceItem>();

    for (const p of profiles) {
      const userId = p.id;
      const email = (p.email ?? '').trim().toLowerCase();
      const userShortlists = shortlists.filter((s) => s.user_id === userId);
      const userMsgs = messages.filter((m) => m.client_user_id === userId);
      const lastMsg =
        userMsgs.length > 0 ? userMsgs[userMsgs.length - 1] : null;
      const matchedEvent =
        events.find((e) => e.client_user_id === userId) ??
        events.find(
          (e) => email && e.client_email.trim().toLowerCase() === email
        ) ??
        null;

      byKey.set(userId, {
        userId,
        email: p.email ?? '',
        fullName: p.full_name || p.email || 'Registered Client',
        phone: p.phone || matchedEvent?.client_phone || '',
        shortlists: userShortlists,
        messageCount: userMsgs.length,
        lastMessageAt: lastMsg?.created_at ?? null,
        lastMessagePreview: lastMsg
          ? lastMsg.message_text ||
            (lastMsg.media_type === 'video' ? 'Video attachment' : 'Image attachment')
          : null,
        event: matchedEvent,
      });
    }

    // Include any booked client_events that have not registered a client_profile yet
    for (const ev of events) {
      const emailLower = ev.client_email.trim().toLowerCase();
      const alreadyLinked =
        (ev.client_user_id && byKey.has(ev.client_user_id)) ||
        Array.from(byKey.values()).some(
          (item) => item.email.trim().toLowerCase() === emailLower
        );
      if (alreadyLinked) continue;

      byKey.set(`event-${ev.id}`, {
        userId: ev.client_user_id ?? null,
        email: ev.client_email,
        fullName: ev.couple_name,
        phone: ev.client_phone ?? '',
        shortlists: [],
        messageCount: 0,
        lastMessageAt: null,
        lastMessagePreview: null,
        event: ev,
      });
    }

    const clients = Array.from(byKey.values()).sort((a, b) => {
      const aTime = a.lastMessageAt || a.event?.created_at || '';
      const bTime = b.lastMessageAt || b.event?.created_at || '';
      return bTime.localeCompare(aTime);
    });

    return NextResponse.json({
      ok: true,
      clients,
      tableMissing: false,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to load client workspaces.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      client_user_id?: string | null;
      lead_id?: string | null;
      couple_name?: string;
      client_email?: string;
      client_phone?: string;
      wedding_date?: string;
      wedding_city?: string;
      assigned_planner_name?: string;
      assigned_planner_phone?: string;
      temporary_password?: string;
    };

    const resolved = await resolveAdminCaller(request, body.accessToken);
    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    if (!canManageClientsPortal(resolved.profile)) {
      return NextResponse.json(
        { ok: false, error: 'Insufficient permissions to confirm bookings.' },
        { status: 403 }
      );
    }

    const serviceClient = resolved.serviceClient;
    if (!serviceClient) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'SUPABASE_SERVICE_ROLE_KEY is required on the server to confirm client bookings.',
        },
        { status: 500 }
      );
    }

    const coupleName = (body.couple_name ?? '').trim();
    const clientEmail = (body.client_email ?? '').trim().toLowerCase();
    const weddingDate = (body.wedding_date ?? '').trim();

    if (!coupleName || !clientEmail || !weddingDate) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Couple name, client email, and wedding date are required.',
        },
        { status: 400 }
      );
    }

    let linkedUserId = body.client_user_id?.trim() || null;

    if (!linkedUserId) {
      const { data: matchedProfile } = await serviceClient
        .from('client_profiles')
        .select('id')
        .ilike('email', clientEmail)
        .limit(1)
        .maybeSingle();

      if (matchedProfile?.id) {
        linkedUserId = String(matchedProfile.id);
      }
    }

    // Optional: create Supabase Auth client login if temporary_password provided
    const tempPassword = (body.temporary_password ?? '').trim();
    if (!linkedUserId && tempPassword.length >= 8) {
      const { data: createdAuth } = await serviceClient.auth.admin.createUser({
        email: clientEmail,
        password: tempPassword,
        email_confirm: true,
        user_metadata: {
          role: 'client',
          full_name: coupleName,
          phone: (body.client_phone ?? '').trim(),
        },
      });
      if (createdAuth?.user?.id) {
        linkedUserId = createdAuth.user.id;
        await serviceClient.from('client_profiles').upsert(
          {
            id: linkedUserId,
            full_name: coupleName,
            email: clientEmail,
            phone: (body.client_phone ?? '').trim(),
          },
          { onConflict: 'id' }
        );
      }
    }

    const { data: eventRow, error: eventErr } = await serviceClient
      .from('client_events')
      .insert({
        client_user_id: linkedUserId,
        lead_id: body.lead_id?.trim() || null,
        couple_name: coupleName,
        client_email: clientEmail,
        client_phone: (body.client_phone ?? '').trim() || null,
        wedding_date: weddingDate,
        wedding_city: (body.wedding_city ?? '').trim() || null,
        assigned_planner_name:
          (body.assigned_planner_name ?? '').trim() || 'Varun',
        assigned_planner_phone:
          (body.assigned_planner_phone ?? '').trim() || '+91 98712 11995',
        status: 'Active',
      })
      .select('*')
      .single();

    if (eventErr || !eventRow) {
      return NextResponse.json(
        {
          ok: false,
          error:
            eventErr?.message ||
            'Unable to create booked client event. Confirm client_portal_phase1.sql has been executed.',
        },
        { status: 500 }
      );
    }

    // Auto-seed 5 starter checklist items for immediate concierge structure
    const starterItems = [
      {
        event_id: eventRow.id,
        function_name: 'Venue',
        title: 'Finalize Primary Venue & Room Block Contract',
        description:
          'Confirm heritage property dates, buyout terms, and arrival forecourt logistics.',
        owner_side: 'Agency',
        status: 'In Progress',
      },
      {
        event_id: eventRow.id,
        function_name: 'Hospitality',
        title: 'Share Master Guest List & Save-the-Date Schedule',
        description:
          'Upload family & VIP arrival list for airport transfer and hamper curation.',
        owner_side: 'Client',
        status: 'Pending',
      },
      {
        event_id: eventRow.id,
        function_name: 'Wedding',
        title: 'Approve Mandap Architecture & Floral Moodboard',
        description:
          'Review custom 3D scenography concepts and botanical color palettes.',
        owner_side: 'Agency',
        status: 'Pending',
      },
      {
        event_id: eventRow.id,
        function_name: 'Sangeet',
        title: 'Curate Sangeet Entertainment, Sound & Lighting Rig',
        description:
          'Lock headline artist, DJ lineup, and warm amber stage lighting cues.',
        owner_side: 'Agency',
        status: 'Pending',
      },
      {
        event_id: eventRow.id,
        function_name: 'Reception',
        title: 'Culinary Food Tasting & Signature Bar Menu Sign-Off',
        description:
          'Finalize multi-cuisine wedding banquet tasting and craft cocktail selection.',
        owner_side: 'Client',
        status: 'Pending',
      },
    ];

    const { data: checklistRows } = await serviceClient
      .from('event_checklist_items')
      .insert(starterItems)
      .select('*');

    return NextResponse.json(
      {
        ok: true,
        event: eventRow,
        checklist: Array.isArray(checklistRows) ? checklistRows : [],
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error while creating booked event.' },
      { status: 500 }
    );
  }
}
