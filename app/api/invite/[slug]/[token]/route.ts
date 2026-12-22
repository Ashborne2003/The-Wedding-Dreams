import { NextRequest, NextResponse } from 'next/server';
import { createServiceSupabaseClient } from '@/lib/adminRbac';
import { isMissingRelationError } from '@/lib/clientPortalServer';
import { sanitizeWeddingFunctions } from '@/lib/guestPortalHelpers';

const VALID_ATTENDING = new Set(['Yes', 'No', 'Maybe']);
const VALID_DIETARY = new Set(['Veg', 'Non-Veg', 'Jain', 'Mixed']);

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string; token: string }> }
) {
  try {
    const { slug, token } = await context.params;
    const cleanSlug = decodeURIComponent(slug ?? '').trim();
    const cleanToken = decodeURIComponent(token ?? '').trim();

    if (!cleanSlug || !cleanToken) {
      return NextResponse.json(
        { ok: false, error: 'Invalid invitation link.' },
        { status: 404 }
      );
    }

    const serviceClient = createServiceSupabaseClient();
    if (!serviceClient) {
      return NextResponse.json(
        { ok: false, error: 'Service configuration unavailable.' },
        { status: 500 }
      );
    }

    const { data: eventRow, error: eventErr } = await serviceClient
      .from('client_events')
      .select(
        'id, couple_name, wedding_date, wedding_city, invite_slug, wedding_functions'
      )
      .eq('invite_slug', cleanSlug)
      .maybeSingle();

    if (eventErr) {
      if (isMissingRelationError(eventErr)) {
        return NextResponse.json(
          { ok: false, error: 'Invite module not initialized.' },
          { status: 404 }
        );
      }
      return NextResponse.json(
        { ok: false, error: eventErr.message },
        { status: 500 }
      );
    }

    if (!eventRow) {
      return NextResponse.json(
        { ok: false, error: 'Invitation not found.' },
        { status: 404 }
      );
    }

    const { data: guestRow, error: guestErr } = await serviceClient
      .from('event_guests')
      .select(
        'id, event_id, guest_name, side, category, expected_headcount, is_outstation, invited_functions, invite_status, opened_at'
      )
      .eq('event_id', eventRow.id)
      .eq('invite_token', cleanToken)
      .maybeSingle();

    if (guestErr || !guestRow) {
      return NextResponse.json(
        { ok: false, error: 'Personal invitation token not found.' },
        { status: 404 }
      );
    }

    let currentStatus = guestRow.invite_status;
    if (
      currentStatus === 'Not Invited' ||
      currentStatus === 'Invite Sent'
    ) {
      const openedAt = new Date().toISOString();
      const { error: openErr } = await serviceClient
        .from('event_guests')
        .update({
          opened_at: openedAt,
          invite_status: 'Opened',
        })
        .eq('id', guestRow.id);
      if (!openErr) {
        currentStatus = 'Opened';
      }
    }

    const allFunctions = sanitizeWeddingFunctions(eventRow.wedding_functions);
    const invitedSet = new Set(
      (Array.isArray(guestRow.invited_functions)
        ? guestRow.invited_functions
        : []
      ).map((f: string) => f.trim().toLowerCase())
    );

    const visibleFunctions = allFunctions.filter((fn) =>
      invitedSet.has(fn.name.trim().toLowerCase())
    );

    const { data: existingRsvp } = await serviceClient
      .from('guest_rsvps')
      .select(
        'id, attending_status, confirmed_adults, confirmed_kids, dietary_preference, arrival_datetime, travel_details, pickup_needed, message_for_couple, submitted_at'
      )
      .eq('guest_id', guestRow.id)
      .maybeSingle();

    return NextResponse.json(
      {
        ok: true,
        invite: {
          couple_name: eventRow.couple_name,
          wedding_date: eventRow.wedding_date,
          wedding_city: eventRow.wedding_city,
          invite_slug: eventRow.invite_slug,
          guest_name: guestRow.guest_name,
          side: guestRow.side,
          category: guestRow.category,
          is_outstation: Boolean(guestRow.is_outstation),
          expected_headcount: guestRow.expected_headcount,
          invited_functions: Array.isArray(guestRow.invited_functions)
            ? guestRow.invited_functions
            : [],
          invite_status: currentStatus,
          wedding_functions: visibleFunctions,
          rsvp: existingRsvp ?? null,
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to load invitation.' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string; token: string }> }
) {
  try {
    const { slug, token } = await context.params;
    const cleanSlug = decodeURIComponent(slug ?? '').trim();
    const cleanToken = decodeURIComponent(token ?? '').trim();

    if (!cleanSlug || !cleanToken) {
      return NextResponse.json(
        { ok: false, error: 'Invalid invitation link.' },
        { status: 404 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      attending_status?: string;
      confirmed_adults?: number;
      confirmed_kids?: number;
      dietary_preference?: string;
      arrival_datetime?: string | null;
      travel_details?: string | null;
      pickup_needed?: boolean;
      message_for_couple?: string | null;
    };

    const attending = (body.attending_status ?? '').trim();
    if (!VALID_ATTENDING.has(attending)) {
      return NextResponse.json(
        { ok: false, error: 'Attending status must be Yes, No, or Maybe.' },
        { status: 400 }
      );
    }

    const serviceClient = createServiceSupabaseClient();
    if (!serviceClient) {
      return NextResponse.json(
        { ok: false, error: 'Service configuration unavailable.' },
        { status: 500 }
      );
    }

    const { data: eventRow } = await serviceClient
      .from('client_events')
      .select('id')
      .eq('invite_slug', cleanSlug)
      .maybeSingle();

    if (!eventRow) {
      return NextResponse.json(
        { ok: false, error: 'Invitation not found.' },
        { status: 404 }
      );
    }

    const { data: guestRow } = await serviceClient
      .from('event_guests')
      .select('id, event_id')
      .eq('event_id', eventRow.id)
      .eq('invite_token', cleanToken)
      .maybeSingle();

    if (!guestRow) {
      return NextResponse.json(
        { ok: false, error: 'Personal invitation token not found.' },
        { status: 404 }
      );
    }

    const adults =
      attending === 'No'
        ? 0
        : Math.max(0, Math.min(30, Math.round(Number(body.confirmed_adults || 0))));
    const kids =
      attending === 'No'
        ? 0
        : Math.max(0, Math.min(20, Math.round(Number(body.confirmed_kids || 0))));
    const dietRaw = (body.dietary_preference ?? 'Veg').trim();
    const dietary = VALID_DIETARY.has(dietRaw) ? dietRaw : 'Veg';

    const { data: savedRsvp, error: rsvpErr } = await serviceClient
      .from('guest_rsvps')
      .upsert(
        {
          guest_id: guestRow.id,
          event_id: eventRow.id,
          attending_status: attending,
          confirmed_adults: adults,
          confirmed_kids: kids,
          dietary_preference: dietary,
          arrival_datetime:
            attending === 'No'
              ? null
              : (body.arrival_datetime ?? '').trim() || null,
          travel_details:
            attending === 'No'
              ? null
              : (body.travel_details ?? '').trim() || null,
          pickup_needed: attending === 'No' ? false : Boolean(body.pickup_needed),
          message_for_couple: (body.message_for_couple ?? '').trim() || null,
          submitted_at: new Date().toISOString(),
        },
        { onConflict: 'guest_id' }
      )
      .select('*')
      .single();

    if (rsvpErr || !savedRsvp) {
      return NextResponse.json(
        { ok: false, error: rsvpErr?.message || 'Unable to save RSVP.' },
        { status: 500 }
      );
    }

    const nextInviteStatus =
      attending === 'No' ? 'Declined' : 'RSVP Confirmed';

    await serviceClient
      .from('event_guests')
      .update({ invite_status: nextInviteStatus })
      .eq('id', guestRow.id);

    return NextResponse.json({
      ok: true,
      rsvp: savedRsvp,
      invite_status: nextInviteStatus,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error submitting RSVP.' },
      { status: 500 }
    );
  }
}
