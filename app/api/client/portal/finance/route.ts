import { NextRequest, NextResponse } from 'next/server';
import {
  isMissingRelationError,
  resolveClientCaller,
} from '@/lib/clientPortalServer';
import type {
  EventBudgetItem,
  EventDocumentRecord,
} from '@/lib/clientPortalTypes';
import { computeBudgetSummary } from '@/lib/financePortalHelpers';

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
      .select('id, total_budget')
      .eq('client_user_id', user.id)
      .maybeSingle();

    if (eventErr && isMissingRelationError(eventErr)) {
      return NextResponse.json({
        ok: true,
        tableMissing: true,
        eventId: null,
        total_budget: 0,
        summary: computeBudgetSummary(0, []),
        items: [],
        documents: [],
      });
    }

    if (!eventRow) {
      return NextResponse.json({
        ok: true,
        eventId: null,
        total_budget: 0,
        summary: computeBudgetSummary(0, []),
        items: [],
        documents: [],
      });
    }

    const [itemsRes, docsRes] = await Promise.all([
      dbClient
        .from('event_budget_items')
        .select('*')
        .eq('event_id', eventRow.id)
        .order('due_date', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: true }),
      dbClient
        .from('event_documents')
        .select('*')
        .eq('event_id', eventRow.id)
        .order('created_at', { ascending: false }),
    ]);

    if (itemsRes.error && isMissingRelationError(itemsRes.error)) {
      return NextResponse.json({
        ok: true,
        tableMissing: true,
        eventId: eventRow.id,
        total_budget: Number(eventRow.total_budget ?? 0),
        summary: computeBudgetSummary(Number(eventRow.total_budget ?? 0), []),
        items: [],
        documents: [],
      });
    }

    if (itemsRes.error) {
      return NextResponse.json(
        { ok: false, error: itemsRes.error.message },
        { status: 500 }
      );
    }

    const totalBudget = Number(eventRow.total_budget ?? 0);
    const items = (itemsRes.data ?? []) as EventBudgetItem[];
    const documents = (docsRes.data ?? []) as EventDocumentRecord[];

    return NextResponse.json({
      ok: true,
      eventId: eventRow.id,
      total_budget: totalBudget,
      summary: computeBudgetSummary(totalBudget, items),
      items,
      documents,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to fetch wedding finance summary.' },
      { status: 500 }
    );
  }
}
