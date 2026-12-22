import { NextRequest, NextResponse } from 'next/server';
import { resolveAdminCaller } from '@/lib/adminRbac';
import {
  canManageClientsPortal,
  isMissingRelationError,
} from '@/lib/clientPortalServer';
import type {
  EventGuestRecord,
  GuestRsvpRecord,
} from '@/lib/clientPortalTypes';
import {
  computeGuestStats,
  sanitizeWeddingFunctions,
} from '@/lib/guestPortalHelpers';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await context.params;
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
        { ok: false, error: 'Insufficient permissions.' },
        { status: 403 }
      );
    }
    if (!resolved.serviceClient) {
      return NextResponse.json({
        ok: true,
        invite_slug: null,
        wedding_functions: [],
        guests: [],
        stats: computeGuestStats([], []),
      });
    }

    const [eventRes, guestsRes, rsvpsRes] = await Promise.all([
      resolved.serviceClient
        .from('client_events')
        .select('id, invite_slug, wedding_functions')
        .eq('id', eventId)
        .maybeSingle(),
      resolved.serviceClient
        .from('event_guests')
        .select('*')
        .eq('event_id', eventId)
        .order('created_at', { ascending: false }),
      resolved.serviceClient
        .from('guest_rsvps')
        .select('*')
        .eq('event_id', eventId),
    ]);

    if (guestsRes.error) {
      if (isMissingRelationError(guestsRes.error)) {
        return NextResponse.json({
          ok: true,
          tableMissing: true,
          invite_slug: null,
          wedding_functions: [],
          guests: [],
          stats: computeGuestStats([], []),
        });
      }
      return NextResponse.json(
        { ok: false, error: guestsRes.error.message },
        { status: 500 }
      );
    }

    const weddingFunctions = sanitizeWeddingFunctions(
      eventRes.data?.wedding_functions
    );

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
      invite_slug: eventRes.data?.invite_slug ?? null,
      wedding_functions: weddingFunctions,
      guests: joinedGuests,
      stats,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to fetch event hospitality list.' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await context.params;
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      guest_id?: string;
      room_number?: string | null;
      hospitality_notes?: string | null;
    };

    const resolved = await resolveAdminCaller(request, body.accessToken);
    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }
    if (!canManageClientsPortal(resolved.profile) || !resolved.serviceClient) {
      return NextResponse.json(
        { ok: false, error: 'Insufficient permissions.' },
        { status: 403 }
      );
    }

    const guestId = (body.guest_id ?? '').trim();
    if (!guestId) {
      return NextResponse.json(
        { ok: false, error: 'Guest ID is required.' },
        { status: 400 }
      );
    }

    const patch: Record<string, unknown> = {};
    if (body.room_number !== undefined) {
      patch.room_number =
        typeof body.room_number === 'string'
          ? body.room_number.trim() || null
          : null;
    }
    if (body.hospitality_notes !== undefined) {
      patch.hospitality_notes =
        typeof body.hospitality_notes === 'string'
          ? body.hospitality_notes.trim() || null
          : null;
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json(
        { ok: false, error: 'No room or hospitality fields provided.' },
        { status: 400 }
      );
    }

    const { data: updated, error } = await resolved.serviceClient
      .from('event_guests')
      .update(patch)
      .eq('id', guestId)
      .eq('event_id', eventId)
      .select('*')
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Unable to save hospitality details.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, guest: updated });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error updating hospitality record.' },
      { status: 500 }
    );
  }
}
