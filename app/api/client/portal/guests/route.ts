import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  isMissingRelationError,
  resolveClientCaller,
} from '@/lib/clientPortalServer';
import type {
  EventGuestRecord,
  GuestRsvpRecord,
} from '@/lib/clientPortalTypes';
import {
  buildInviteSlugBase,
  computeGuestStats,
  generateInviteToken,
  sanitizeWeddingFunctions,
} from '@/lib/guestPortalHelpers';

const VALID_SIDES = new Set(['Bride Side', 'Groom Side', 'Common']);
const VALID_CATEGORIES = new Set([
  'VIP',
  'Close Family',
  'Friends',
  'Office',
  'Family',
]);
const VALID_STATUSES = new Set([
  'Not Invited',
  'Invite Sent',
  'Opened',
  'RSVP Confirmed',
  'Declined',
]);

interface GuestInputPayload {
  guest_name?: unknown;
  phone?: unknown;
  side?: unknown;
  category?: unknown;
  expected_headcount?: unknown;
  is_outstation?: unknown;
  invited_functions?: unknown;
}

function normalizeGuestInsert(raw: GuestInputPayload, eventId: string) {
  const guestName =
    typeof raw.guest_name === 'string' ? raw.guest_name.trim() : '';
  if (!guestName) return null;

  const sideRaw = typeof raw.side === 'string' ? raw.side.trim() : 'Common';
  const side = VALID_SIDES.has(sideRaw) ? sideRaw : 'Common';

  const catRaw =
    typeof raw.category === 'string' ? raw.category.trim() : 'Family';
  const category = VALID_CATEGORIES.has(catRaw) ? catRaw : 'Family';

  const headcountNum = Number(raw.expected_headcount);
  const expectedHeadcount =
    Number.isFinite(headcountNum) && headcountNum >= 1
      ? Math.min(50, Math.round(headcountNum))
      : 2;

  const invitedFunctions = Array.isArray(raw.invited_functions)
    ? raw.invited_functions
        .map((f) => (typeof f === 'string' ? f.trim() : ''))
        .filter(Boolean)
    : ['Wedding', 'Reception'];

  return {
    event_id: eventId,
    guest_name: guestName,
    phone: typeof raw.phone === 'string' ? raw.phone.trim() || null : null,
    side,
    category,
    expected_headcount: expectedHeadcount,
    is_outstation: Boolean(raw.is_outstation),
    invited_functions:
      invitedFunctions.length > 0 ? invitedFunctions : ['Wedding', 'Reception'],
    invite_token: generateInviteToken(),
    invite_status: 'Not Invited',
  };
}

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

    const { data: eventRow, error: eventErr } = await dbClient
      .from('client_events')
      .select(
        'id, couple_name, wedding_date, invite_slug, wedding_functions'
      )
      .eq('client_user_id', user.id)
      .maybeSingle();

    if (eventErr && isMissingRelationError(eventErr)) {
      return NextResponse.json({
        ok: true,
        tableMissing: true,
        invite_slug: null,
        wedding_functions: [],
        guests: [],
        stats: computeGuestStats([], []),
      });
    }

    if (!eventRow) {
      return NextResponse.json({
        ok: true,
        eventId: null,
        invite_slug: null,
        wedding_functions: [],
        guests: [],
        stats: computeGuestStats([], []),
      });
    }

    let inviteSlug =
      typeof eventRow.invite_slug === 'string' && eventRow.invite_slug.trim()
        ? eventRow.invite_slug.trim()
        : null;

    if (!inviteSlug) {
      const baseSlug = buildInviteSlugBase(
        eventRow.couple_name || 'celebration',
        eventRow.wedding_date
      );
      const trySaveSlug = async (candidate: string) => {
        const { data: updated, error: slugErr } = await dbClient
          .from('client_events')
          .update({ invite_slug: candidate })
          .eq('id', eventRow.id)
          .select('invite_slug')
          .single();
        return !slugErr && updated?.invite_slug ? updated.invite_slug : null;
      };

      inviteSlug =
        (await trySaveSlug(baseSlug)) ??
        (await trySaveSlug(
          `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`
        ));
    }

    const weddingFunctions = sanitizeWeddingFunctions(
      eventRow.wedding_functions
    );

    const [guestsRes, rsvpsRes] = await Promise.all([
      dbClient
        .from('event_guests')
        .select('*')
        .eq('event_id', eventRow.id)
        .order('created_at', { ascending: false }),
      dbClient
        .from('guest_rsvps')
        .select('*')
        .eq('event_id', eventRow.id),
    ]);

    if (guestsRes.error) {
      if (isMissingRelationError(guestsRes.error)) {
        return NextResponse.json({
          ok: true,
          tableMissing: true,
          eventId: eventRow.id,
          invite_slug: inviteSlug,
          wedding_functions: weddingFunctions,
          guests: [],
          stats: computeGuestStats([], weddingFunctions),
        });
      }
      return NextResponse.json(
        { ok: false, error: guestsRes.error.message },
        { status: 500 }
      );
    }

    const rsvpByGuestId = new Map<string, GuestRsvpRecord>();
    for (const r of (rsvpsRes.data ?? []) as GuestRsvpRecord[]) {
      rsvpByGuestId.set(r.guest_id, r);
    }

    const joinedGuests: EventGuestRecord[] = (
      (guestsRes.data ?? []) as EventGuestRecord[]
    ).map((g) => ({
      ...g,
      rsvp: rsvpByGuestId.get(g.id) ?? null,
    }));

    const stats = computeGuestStats(joinedGuests, weddingFunctions);

    return NextResponse.json({
      ok: true,
      eventId: eventRow.id,
      invite_slug: inviteSlug,
      wedding_functions: weddingFunctions,
      guests: joinedGuests,
      stats,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to fetch guest list.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      action?: string;
      invite_slug?: string;
      wedding_functions?: unknown;
      guests?: GuestInputPayload[];
      guest?: GuestInputPayload;
      guest_name?: string;
      phone?: string;
      side?: string;
      category?: string;
      expected_headcount?: number;
      is_outstation?: boolean;
      invited_functions?: string[];
    };

    const resolved = await resolveClientCaller(request, body.accessToken);
    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    const { user, dbClient } = resolved;

    const { data: ownEvent, error: eventErr } = await dbClient
      .from('client_events')
      .select('id, invite_slug, wedding_functions')
      .eq('client_user_id', user.id)
      .maybeSingle();

    if (eventErr || !ownEvent) {
      return NextResponse.json(
        { ok: false, error: 'Confirmed wedding event not found.' },
        { status: 404 }
      );
    }

    // 1. Update Wedding Functions Itinerary / Invite Slug
    if (
      body.action === 'update_functions' ||
      body.wedding_functions !== undefined ||
      typeof body.invite_slug === 'string'
    ) {
      const eventPatch: Record<string, unknown> = {};
      if (body.wedding_functions !== undefined) {
        eventPatch.wedding_functions = sanitizeWeddingFunctions(
          body.wedding_functions
        );
      }
      if (typeof body.invite_slug === 'string' && body.invite_slug.trim()) {
        const cleanSlug = body.invite_slug
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/^-+|-+$/g, '');
        if (cleanSlug.length >= 3) {
          eventPatch.invite_slug = cleanSlug;
        }
      }

      if (Object.keys(eventPatch).length > 0) {
        const { data: updatedEvent, error: updateErr } = await dbClient
          .from('client_events')
          .update(eventPatch)
          .eq('id', ownEvent.id)
          .eq('client_user_id', user.id)
          .select('invite_slug, wedding_functions')
          .single();

        if (updateErr) {
          return NextResponse.json(
            {
              ok: false,
              error:
                updateErr.code === '23505'
                  ? 'This custom invite link slug is already in use. Please choose another.'
                  : updateErr.message,
            },
            { status: updateErr.code === '23505' ? 409 : 500 }
          );
        }

        if (
          !Array.isArray(body.guests) &&
          !body.guest &&
          !body.guest_name
        ) {
          return NextResponse.json({
            ok: true,
            invite_slug: updatedEvent?.invite_slug ?? ownEvent.invite_slug,
            wedding_functions: sanitizeWeddingFunctions(
              updatedEvent?.wedding_functions
            ),
          });
        }
      }
    }

    // 2. Add single guest or bulk-import array of guests
    const rawList: GuestInputPayload[] = Array.isArray(body.guests)
      ? body.guests
      : body.guest
        ? [body.guest]
        : body.guest_name
          ? [
              {
                guest_name: body.guest_name,
                phone: body.phone,
                side: body.side,
                category: body.category,
                expected_headcount: body.expected_headcount,
                is_outstation: body.is_outstation,
                invited_functions: body.invited_functions,
              },
            ]
          : [];

    const rowsToInsert = rawList
      .map((item) => normalizeGuestInsert(item, ownEvent.id))
      .filter((r): r is NonNullable<typeof r> => r !== null);

    if (rowsToInsert.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'At least one valid guest name is required.' },
        { status: 400 }
      );
    }

    const { data: inserted, error: insertErr } = await dbClient
      .from('event_guests')
      .insert(rowsToInsert)
      .select('*');

    if (insertErr) {
      if (isMissingRelationError(insertErr)) {
        return NextResponse.json(
          {
            ok: false,
            tableMissing: true,
            error: 'Phase 3 SQL migration has not been run yet.',
          },
          { status: 500 }
        );
      }
      return NextResponse.json(
        { ok: false, error: insertErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        guests: (inserted ?? []) as EventGuestRecord[],
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error saving guest data.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      id?: string;
      guest_name?: string;
      phone?: string | null;
      side?: string;
      category?: string;
      expected_headcount?: number;
      is_outstation?: boolean;
      invited_functions?: string[];
      invite_status?: string;
    };

    const resolved = await resolveClientCaller(request, body.accessToken);
    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    const { user, dbClient } = resolved;
    const guestId = (body.id ?? '').trim();
    if (!guestId) {
      return NextResponse.json(
        { ok: false, error: 'Guest ID is required.' },
        { status: 400 }
      );
    }

    const { data: ownEvent } = await dbClient
      .from('client_events')
      .select('id')
      .eq('client_user_id', user.id)
      .maybeSingle();

    if (!ownEvent) {
      return NextResponse.json(
        { ok: false, error: 'Wedding event not found.' },
        { status: 404 }
      );
    }

    const patch: Record<string, unknown> = {};
    if (typeof body.guest_name === 'string' && body.guest_name.trim()) {
      patch.guest_name = body.guest_name.trim();
    }
    if (body.phone !== undefined) {
      patch.phone =
        typeof body.phone === 'string' ? body.phone.trim() || null : null;
    }
    if (typeof body.side === 'string' && VALID_SIDES.has(body.side.trim())) {
      patch.side = body.side.trim();
    }
    if (
      typeof body.category === 'string' &&
      VALID_CATEGORIES.has(body.category.trim())
    ) {
      patch.category = body.category.trim();
    }
    if (body.expected_headcount !== undefined) {
      const n = Number(body.expected_headcount);
      if (Number.isFinite(n) && n >= 1) {
        patch.expected_headcount = Math.min(50, Math.round(n));
      }
    }
    if (typeof body.is_outstation === 'boolean') {
      patch.is_outstation = body.is_outstation;
    }
    if (Array.isArray(body.invited_functions)) {
      const cleaned = body.invited_functions
        .map((f) => (typeof f === 'string' ? f.trim() : ''))
        .filter(Boolean);
      if (cleaned.length > 0) {
        patch.invited_functions = cleaned;
      }
    }
    if (
      typeof body.invite_status === 'string' &&
      VALID_STATUSES.has(body.invite_status.trim())
    ) {
      patch.invite_status = body.invite_status.trim();
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json(
        { ok: false, error: 'No valid guest fields provided.' },
        { status: 400 }
      );
    }

    const { data: updated, error: updateErr } = await dbClient
      .from('event_guests')
      .update(patch)
      .eq('id', guestId)
      .eq('event_id', ownEvent.id)
      .select('*')
      .single();

    if (updateErr || !updated) {
      return NextResponse.json(
        { ok: false, error: updateErr?.message || 'Unable to update guest.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, guest: updated });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error updating guest.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      id?: string;
    };
    const guestId =
      (body.id ?? request.nextUrl.searchParams.get('id') ?? '').trim();

    const resolved = await resolveClientCaller(request, body.accessToken);
    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    const { user, dbClient } = resolved;
    if (!guestId) {
      return NextResponse.json(
        { ok: false, error: 'Guest ID is required.' },
        { status: 400 }
      );
    }

    const { data: ownEvent } = await dbClient
      .from('client_events')
      .select('id')
      .eq('client_user_id', user.id)
      .maybeSingle();

    if (!ownEvent) {
      return NextResponse.json(
        { ok: false, error: 'Wedding event not found.' },
        { status: 404 }
      );
    }

    const { error: delErr } = await dbClient
      .from('event_guests')
      .delete()
      .eq('id', guestId)
      .eq('event_id', ownEvent.id);

    if (delErr) {
      return NextResponse.json(
        { ok: false, error: delErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error removing guest.' },
      { status: 500 }
    );
  }
}
