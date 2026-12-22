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

    const { data: eventRow, error: eventErr } = await dbClient
      .from('client_events')
      .select('id')
      .eq('client_user_id', user.id)
      .maybeSingle();

    if (eventErr && isMissingRelationError(eventErr)) {
      return NextResponse.json({
        ok: true,
        tableMissing: true,
        eventId: null,
        items: [],
      });
    }

    if (!eventRow) {
      return NextResponse.json({
        ok: true,
        eventId: null,
        items: [],
      });
    }

    const { data: items, error } = await dbClient
      .from('event_runsheet_items')
      .select('*')
      .eq('event_id', eventRow.id)
      .order('event_day', { ascending: true })
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      if (isMissingRelationError(error)) {
        return NextResponse.json({
          ok: true,
          tableMissing: true,
          eventId: eventRow.id,
          items: [],
        });
      }
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      eventId: eventRow.id,
      items: items ?? [],
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to fetch wedding run-sheet.' },
      { status: 500 }
    );
  }
}
