import { NextRequest, NextResponse } from 'next/server';
import { resolveAdminCaller } from '@/lib/adminRbac';
import { canManageClientsPortal } from '@/lib/clientPortalServer';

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
      .from('event_checklist_items')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: true });

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, items: data ?? [] });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to fetch checklist items.' },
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
      function_name?: string;
      title?: string;
      description?: string;
      due_date?: string;
      owner_side?: string;
      status?: string;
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
        { ok: false, error: 'Insufficient permissions or missing service key.' },
        { status: 403 }
      );
    }

    const title = (body.title ?? '').trim();
    const functionName = (body.function_name ?? '').trim() || 'Wedding';
    if (!title) {
      return NextResponse.json(
        { ok: false, error: 'Task title is required.' },
        { status: 400 }
      );
    }

    const { data, error } = await resolved.serviceClient
      .from('event_checklist_items')
      .insert({
        event_id: eventId,
        function_name: functionName,
        title,
        description: (body.description ?? '').trim() || null,
        due_date: (body.due_date ?? '').trim() || null,
        owner_side: (body.owner_side ?? '').trim() || 'Agency',
        status: (body.status ?? '').trim() || 'Pending',
      })
      .select('*')
      .single();

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Failed to add checklist item.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, item: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error creating checklist item.' },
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
      function_name?: string;
      title?: string;
      description?: string;
      due_date?: string | null;
      owner_side?: string;
      status?: string;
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
        { ok: false, error: 'Checklist item ID is required.' },
        { status: 400 }
      );
    }

    const patch: Record<string, unknown> = {};
    if (body.function_name !== undefined) {
      patch.function_name = body.function_name.trim();
    }
    if (body.title !== undefined) {
      patch.title = body.title.trim();
    }
    if (body.description !== undefined) {
      patch.description = body.description.trim() || null;
    }
    if (body.due_date !== undefined) {
      patch.due_date = body.due_date ? body.due_date.trim() : null;
    }
    if (body.owner_side !== undefined) {
      patch.owner_side = body.owner_side.trim();
    }
    if (body.status !== undefined) {
      patch.status = body.status.trim();
    }

    const { data, error } = await resolved.serviceClient
      .from('event_checklist_items')
      .update(patch)
      .eq('id', itemId)
      .eq('event_id', eventId)
      .select('*')
      .single();

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Unable to update task.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, item: data });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error updating checklist item.' },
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
    const id =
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

    if (!id) {
      return NextResponse.json(
        { ok: false, error: 'Checklist item ID is required.' },
        { status: 400 }
      );
    }

    const { error } = await resolved.serviceClient
      .from('event_checklist_items')
      .delete()
      .eq('id', id)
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
      { ok: false, error: 'Unexpected error deleting checklist item.' },
      { status: 500 }
    );
  }
}
