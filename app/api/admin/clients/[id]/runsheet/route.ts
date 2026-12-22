import { NextRequest, NextResponse } from 'next/server';
import { resolveAdminCaller } from '@/lib/adminRbac';
import {
  canManageClientsPortal,
  isMissingRelationError,
} from '@/lib/clientPortalServer';

const VALID_RUNSHEET_STATUSES = new Set([
  'Upcoming',
  'On Track',
  'Started',
  'Delayed',
  'Completed',
]);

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
      return NextResponse.json({ ok: true, items: [] });
    }

    const { data, error } = await resolved.serviceClient
      .from('event_runsheet_items')
      .select('*')
      .eq('event_id', eventId)
      .order('event_day', { ascending: true })
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      if (isMissingRelationError(error)) {
        return NextResponse.json({ ok: true, items: [], tableMissing: true });
      }
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, items: data ?? [] });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to fetch wedding run-sheet.' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await context.params;
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      event_day?: string;
      start_time?: string;
      title?: string;
      location?: string | null;
      point_of_contact?: string | null;
      notes?: string | null;
      live_status?: string;
      sort_order?: number;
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

    const eventDay = (body.event_day ?? '').trim() || 'Day 1 - Wedding Day';
    const startTime = (body.start_time ?? '').trim();
    const title = (body.title ?? '').trim();

    if (!startTime || !title) {
      return NextResponse.json(
        { ok: false, error: 'Start time and activity title are required.' },
        { status: 400 }
      );
    }

    const statusRaw = (body.live_status ?? 'Upcoming').trim();
    const liveStatus = VALID_RUNSHEET_STATUSES.has(statusRaw)
      ? statusRaw
      : 'Upcoming';

    const sortOrder = Number.isFinite(Number(body.sort_order))
      ? Math.round(Number(body.sort_order))
      : 0;

    const { data: item, error } = await resolved.serviceClient
      .from('event_runsheet_items')
      .insert({
        event_id: eventId,
        event_day: eventDay,
        start_time: startTime,
        title,
        location: (body.location ?? '').trim() || null,
        point_of_contact: (body.point_of_contact ?? '').trim() || null,
        notes: (body.notes ?? '').trim() || null,
        live_status: liveStatus,
        sort_order: sortOrder,
      })
      .select('*')
      .single();

    if (error || !item) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Failed to add run-sheet item.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, item }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error creating run-sheet item.' },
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
      id?: string;
      event_day?: string;
      start_time?: string;
      title?: string;
      location?: string | null;
      point_of_contact?: string | null;
      notes?: string | null;
      live_status?: string;
      sort_order?: number;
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

    const itemId = (body.id ?? '').trim();
    if (!itemId) {
      return NextResponse.json(
        { ok: false, error: 'Run-sheet item ID is required.' },
        { status: 400 }
      );
    }

    const patch: Record<string, unknown> = {};
    if (typeof body.event_day === 'string' && body.event_day.trim()) {
      patch.event_day = body.event_day.trim();
    }
    if (typeof body.start_time === 'string' && body.start_time.trim()) {
      patch.start_time = body.start_time.trim();
    }
    if (typeof body.title === 'string' && body.title.trim()) {
      patch.title = body.title.trim();
    }
    if (body.location !== undefined) {
      patch.location = body.location ? String(body.location).trim() || null : null;
    }
    if (body.point_of_contact !== undefined) {
      patch.point_of_contact = body.point_of_contact
        ? String(body.point_of_contact).trim() || null
        : null;
    }
    if (body.notes !== undefined) {
      patch.notes = body.notes ? String(body.notes).trim() || null : null;
    }
    if (
      typeof body.live_status === 'string' &&
      VALID_RUNSHEET_STATUSES.has(body.live_status.trim())
    ) {
      patch.live_status = body.live_status.trim();
    }
    if (body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))) {
      patch.sort_order = Math.round(Number(body.sort_order));
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json(
        { ok: false, error: 'No valid fields provided.' },
        { status: 400 }
      );
    }

    const { data: updated, error } = await resolved.serviceClient
      .from('event_runsheet_items')
      .update(patch)
      .eq('id', itemId)
      .eq('event_id', eventId)
      .select('*')
      .single();

    if (error || !updated) {
      return NextResponse.json(
        {
          ok: false,
          error: error?.message || 'Unable to update run-sheet item.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, item: updated });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error updating run-sheet item.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await context.params;
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      id?: string;
    };
    const itemId =
      (body.id ?? request.nextUrl.searchParams.get('id') ?? '').trim();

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
    if (!itemId) {
      return NextResponse.json(
        { ok: false, error: 'Run-sheet item ID is required.' },
        { status: 400 }
      );
    }

    const { error } = await resolved.serviceClient
      .from('event_runsheet_items')
      .delete()
      .eq('id', itemId)
      .eq('event_id', eventId);

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error deleting run-sheet item.' },
      { status: 500 }
    );
  }
}
