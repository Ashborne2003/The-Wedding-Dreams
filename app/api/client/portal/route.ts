import { NextRequest, NextResponse } from 'next/server';
import {
  isMissingRelationError,
  resolveClientCaller,
} from '@/lib/clientPortalServer';

export async function GET(request: NextRequest) {
  try {
    const queryToken =
      request.nextUrl.searchParams.get('accessToken') ?? undefined;
    const resolved = await resolveClientCaller(request, queryToken);

    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    const { user, dbClient } = resolved;
    const email = (user.email ?? '').trim().toLowerCase();
    const metaName =
      typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name.trim()
        : '';
    const metaPhone =
      typeof user.user_metadata?.phone === 'string'
        ? user.user_metadata.phone.trim()
        : '';

    // 1. Ensure client_profiles row exists (best-effort)
    let profile = {
      id: user.id,
      full_name: metaName || email.split('@')[0] || 'Guest',
      email,
      phone: metaPhone,
    };

    const { data: existingProfile, error: profErr } = await dbClient
      .from('client_profiles')
      .select('id, full_name, email, phone, updated_at')
      .eq('id', user.id)
      .maybeSingle();

    if (isMissingRelationError(profErr)) {
      return NextResponse.json({
        ok: true,
        tableMissing: true,
        profile,
        shortlists: [],
        event: null,
        checklist: [],
        proposals: [],
      });
    }

    if (existingProfile) {
      profile = {
        id: String(existingProfile.id),
        full_name:
          String(existingProfile.full_name ?? '').trim() || profile.full_name,
        email: String(existingProfile.email ?? '').trim() || email,
        phone: String(existingProfile.phone ?? '').trim() || metaPhone,
      };
    } else {
      await dbClient
        .from('client_profiles')
        .upsert(
          {
            id: user.id,
            full_name: profile.full_name,
            email,
            phone: metaPhone,
          },
          { onConflict: 'id' }
        )
        .then(
          () => null,
          () => null
        );
    }

    // 2. Fetch client shortlists
    const { data: shortlistRows } = await dbClient
      .from('client_shortlists')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    // 3. Fetch booked event (or auto-link by email if created before client signed up)
    let { data: eventRow } = await dbClient
      .from('client_events')
      .select('*')
      .eq('client_user_id', user.id)
      .maybeSingle();

    if (!eventRow && email && resolved.serviceClient) {
      const { data: emailMatched } = await resolved.serviceClient
        .from('client_events')
        .select('*')
        .is('client_user_id', null)
        .ilike('client_email', email)
        .limit(1)
        .maybeSingle();

      if (emailMatched) {
        const { data: linked } = await resolved.serviceClient
          .from('client_events')
          .update({ client_user_id: user.id })
          .eq('id', emailMatched.id)
          .select('*')
          .maybeSingle();
        eventRow = linked ?? emailMatched;
      }
    }

    let checklistRows: unknown[] = [];
    let proposalRows: unknown[] = [];

    if (eventRow?.id) {
      const [clRes, prRes] = await Promise.all([
        dbClient
          .from('event_checklist_items')
          .select('*')
          .eq('event_id', eventRow.id)
          .order('created_at', { ascending: true }),
        dbClient
          .from('event_proposals')
          .select('*')
          .eq('event_id', eventRow.id)
          .order('updated_at', { ascending: false }),
      ]);
      checklistRows = Array.isArray(clRes.data) ? clRes.data : [];
      proposalRows = Array.isArray(prRes.data) ? prRes.data : [];
    }

    return NextResponse.json({
      ok: true,
      tableMissing: false,
      profile,
      shortlists: Array.isArray(shortlistRows) ? shortlistRows : [],
      event: eventRow ?? null,
      checklist: checklistRows,
      proposals: proposalRows,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to load your wedding portal.' },
      { status: 500 }
    );
  }
}


export async function PATCH(request: NextRequest) {
  const caller = await resolveClientCaller(request);
  if (!caller.ok) {
    return NextResponse.json({ ok: false, error: caller.error }, { status: caller.status });
  }

  let body: { full_name?: unknown; phone?: unknown } = {};
  try {
    body = (await request.json()) as { full_name?: unknown; phone?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const fullName =
    typeof body.full_name === 'string' ? body.full_name.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';

  if (!fullName) {
    return NextResponse.json(
      { ok: false, error: 'Full name is required.' },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  const { data: profile, error } = await caller.dbClient
    .from('client_profiles')
    .upsert(
      {
        id: caller.user.id,
        full_name: fullName,
        email: caller.user.email || '',
        phone,
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (error) {
    if (isMissingRelationError(error)) {
      return NextResponse.json(
        { ok: false, tableMissing: true, error: 'Client portal tables not initialized.' },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { ok: false, error: error.message || 'Unable to update profile.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, profile });
}
