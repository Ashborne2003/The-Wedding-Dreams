import { NextRequest, NextResponse } from 'next/server';
import { resolveClientCaller } from '@/lib/clientPortalServer';

const ALLOWED_STATUSES = [
  'Pending Review',
  'Approved',
  'Changes Requested',
  'Rejected',
] as const;

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ proposalId: string }> }
) {
  try {
    const { proposalId } = await context.params;
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      client_status?: string;
      client_feedback?: string;
    };

    const resolved = await resolveClientCaller(request, body.accessToken);
    if (!resolved.ok) {
      return NextResponse.json(
        { ok: false, error: resolved.error },
        { status: resolved.status }
      );
    }

    const { user, dbClient } = resolved;

    const { data: proposal, error: fetchErr } = await dbClient
      .from('event_proposals')
      .select('id, event_id')
      .eq('id', proposalId)
      .maybeSingle();

    if (fetchErr || !proposal) {
      return NextResponse.json(
        { ok: false, error: 'Proposal not found.' },
        { status: 404 }
      );
    }

    const { data: ownEvent } = await dbClient
      .from('client_events')
      .select('id')
      .eq('id', proposal.event_id)
      .eq('client_user_id', user.id)
      .maybeSingle();

    if (!ownEvent) {
      return NextResponse.json(
        { ok: false, error: 'You do not have access to this proposal.' },
        { status: 403 }
      );
    }

    const nextStatus = ALLOWED_STATUSES.find(
      (s) => s.toLowerCase() === (body.client_status ?? '').trim().toLowerCase()
    );

    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (nextStatus) {
      patch.client_status = nextStatus;
    }
    if (typeof body.client_feedback === 'string') {
      patch.client_feedback = body.client_feedback.trim();
    }

    const { data: updated, error: updErr } = await dbClient
      .from('event_proposals')
      .update(patch)
      .eq('id', proposalId)
      .select('*')
      .single();

    if (updErr || !updated) {
      return NextResponse.json(
        { ok: false, error: updErr?.message || 'Unable to save feedback.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, proposal: updated });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error updating proposal feedback.' },
      { status: 500 }
    );
  }
}
