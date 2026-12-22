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
      return NextResponse.json({ ok: true, proposals: [] });
    }

    const { data, error } = await resolved.serviceClient
      .from('event_proposals')
      .select('*')
      .eq('event_id', eventId)
      .order('updated_at', { ascending: false });

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, proposals: data ?? [] });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to fetch proposals.' },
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
      category?: string;
      title?: string;
      subtitle?: string;
      price_estimate?: string;
      image_url?: string;
      planner_notes?: string;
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

    const title = (body.title ?? '').trim();
    const category = (body.category ?? '').trim() || 'Venue';
    if (!title) {
      return NextResponse.json(
        { ok: false, error: 'Proposal title is required.' },
        { status: 400 }
      );
    }

    const { data, error } = await resolved.serviceClient
      .from('event_proposals')
      .insert({
        event_id: eventId,
        category,
        title,
        subtitle: (body.subtitle ?? '').trim() || null,
        price_estimate: (body.price_estimate ?? '').trim() || null,
        image_url: (body.image_url ?? '').trim() || null,
        planner_notes: (body.planner_notes ?? '').trim() || null,
        client_status: 'Pending Review',
        updated_at: new Date().toISOString(),
      })
      .select('*')
      .single();

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Failed to push proposal.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, proposal: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error creating proposal.' },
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
      category?: string;
      title?: string;
      subtitle?: string;
      price_estimate?: string;
      image_url?: string;
      planner_notes?: string;
      client_status?: string;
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

    const proposalId = (body.id ?? '').trim();
    if (!proposalId) {
      return NextResponse.json(
        { ok: false, error: 'Proposal ID is required.' },
        { status: 400 }
      );
    }

    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (body.category !== undefined) patch.category = body.category.trim();
    if (body.title !== undefined) patch.title = body.title.trim();
    if (body.subtitle !== undefined) {
      patch.subtitle = body.subtitle.trim() || null;
    }
    if (body.price_estimate !== undefined) {
      patch.price_estimate = body.price_estimate.trim() || null;
    }
    if (body.image_url !== undefined) {
      patch.image_url = body.image_url.trim() || null;
    }
    if (body.planner_notes !== undefined) {
      patch.planner_notes = body.planner_notes.trim() || null;
    }
    if (body.client_status !== undefined) {
      patch.client_status = body.client_status.trim();
    }

    const { data, error } = await resolved.serviceClient
      .from('event_proposals')
      .update(patch)
      .eq('id', proposalId)
      .eq('event_id', eventId)
      .select('*')
      .single();

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Unable to update proposal.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, proposal: data });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error updating proposal.' },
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
        { ok: false, error: 'Proposal ID is required.' },
        { status: 400 }
      );
    }

    const { error } = await resolved.serviceClient
      .from('event_proposals')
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
      { ok: false, error: 'Unexpected error deleting proposal.' },
      { status: 500 }
    );
  }
}
