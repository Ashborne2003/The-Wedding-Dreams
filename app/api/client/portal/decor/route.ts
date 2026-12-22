import { NextRequest, NextResponse } from 'next/server';
import {
  isMissingRelationError,
  resolveClientCaller,
} from '@/lib/clientPortalServer';

const ALLOWED_REACTIONS = ['Love It', 'Needs Tweaks'] as const;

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
      .select('id, family_share_token, family_share_enabled')
      .eq('client_user_id', user.id)
      .maybeSingle();

    if (eventErr && isMissingRelationError(eventErr)) {
      return NextResponse.json({
        ok: true,
        tableMissing: true,
        updates: [],
      });
    }

    if (!eventRow) {
      return NextResponse.json({
        ok: true,
        eventId: null,
        updates: [],
      });
    }

    const { data: updates, error: decorErr } = await dbClient
      .from('event_decor_updates')
      .select('*')
      .eq('event_id', eventRow.id)
      .order('created_at', { ascending: false });

    if (decorErr) {
      if (isMissingRelationError(decorErr)) {
        return NextResponse.json({
          ok: true,
          tableMissing: true,
          eventId: eventRow.id,
          updates: [],
        });
      }
      return NextResponse.json(
        { ok: false, error: decorErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      eventId: eventRow.id,
      familyShareEnabled: Boolean(eventRow.family_share_enabled),
      familyShareToken: eventRow.family_share_token ?? null,
      updates: updates ?? [],
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to fetch decor updates.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      id?: string;
      client_reaction?: string | null;
      client_comment?: string | null;
    };

    const resolved = await resolveClientCaller(request, body.accessToken);
    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    const { user, dbClient } = resolved;
    const updateId = (body.id ?? '').trim();
    if (!updateId) {
      return NextResponse.json(
        { ok: false, error: 'Decor update ID is required.' },
        { status: 400 }
      );
    }

    const { data: targetUpdate, error: fetchErr } = await dbClient
      .from('event_decor_updates')
      .select('id, event_id')
      .eq('id', updateId)
      .maybeSingle();

    if (fetchErr || !targetUpdate) {
      return NextResponse.json(
        { ok: false, error: 'Decor update not found.' },
        { status: 404 }
      );
    }

    const { data: ownEvent } = await dbClient
      .from('client_events')
      .select('id')
      .eq('id', targetUpdate.event_id)
      .eq('client_user_id', user.id)
      .maybeSingle();

    if (!ownEvent) {
      return NextResponse.json(
        { ok: false, error: 'You do not have access to this decor update.' },
        { status: 403 }
      );
    }

    const patch: Record<string, unknown> = {};

    if (body.client_reaction !== undefined) {
      if (body.client_reaction === null || body.client_reaction === '') {
        patch.client_reaction = null;
      } else {
        const matched = ALLOWED_REACTIONS.find(
          (r) =>
            r.toLowerCase() === String(body.client_reaction).trim().toLowerCase()
        );
        if (!matched) {
          return NextResponse.json(
            {
              ok: false,
              error: 'Reaction must be "Love It", "Needs Tweaks", or null.',
            },
            { status: 400 }
          );
        }
        patch.client_reaction = matched;
      }
    }

    if (body.client_comment !== undefined) {
      const trimmed =
        typeof body.client_comment === 'string'
          ? body.client_comment.trim()
          : '';
      patch.client_comment = trimmed || null;
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json(
        { ok: false, error: 'No reaction or comment changes provided.' },
        { status: 400 }
      );
    }

    const { data: updated, error: updateErr } = await dbClient
      .from('event_decor_updates')
      .update(patch)
      .eq('id', updateId)
      .eq('event_id', ownEvent.id)
      .select('*')
      .single();

    if (updateErr || !updated) {
      return NextResponse.json(
        {
          ok: false,
          error: updateErr?.message || 'Unable to save decor feedback.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, update: updated });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error updating decor reaction.' },
      { status: 500 }
    );
  }
}
