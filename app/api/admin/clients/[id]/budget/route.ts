import { NextRequest, NextResponse } from 'next/server';
import { resolveAdminCaller } from '@/lib/adminRbac';
import {
  canManageClientsPortal,
  isMissingRelationError,
} from '@/lib/clientPortalServer';
import type {
  EventBudgetItem,
  EventDocumentRecord,
} from '@/lib/clientPortalTypes';
import { computeBudgetSummary } from '@/lib/financePortalHelpers';
import { SUPABASE_STORAGE_BUCKET } from '@/lib/supabaseClient';

const VALID_CATEGORIES = new Set([
  'General',
  'Venue',
  'Decor',
  'Catering',
  'Photography',
  'Hospitality',
  'Agency Fee',
  'Other',
]);

const VALID_PAYMENT_STATUSES = new Set(['Pending', 'Paid', 'Overdue']);
const VALID_DOC_TYPES = new Set([
  'Contract',
  'Invoice',
  'Receipt',
  'Vendor Agreement',
  'Other',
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
      return NextResponse.json({
        ok: true,
        total_budget: 0,
        summary: computeBudgetSummary(0, []),
        items: [],
        documents: [],
      });
    }

    const [eventRes, itemsRes, docsRes] = await Promise.all([
      resolved.serviceClient
        .from('client_events')
        .select('id, total_budget')
        .eq('id', eventId)
        .maybeSingle(),
      resolved.serviceClient
        .from('event_budget_items')
        .select('*')
        .eq('event_id', eventId)
        .order('due_date', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: true }),
      resolved.serviceClient
        .from('event_documents')
        .select('*')
        .eq('event_id', eventId)
        .order('created_at', { ascending: false }),
    ]);

    if (itemsRes.error && isMissingRelationError(itemsRes.error)) {
      return NextResponse.json({
        ok: true,
        tableMissing: true,
        total_budget: 0,
        summary: computeBudgetSummary(0, []),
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

    const totalBudget = Number(eventRes.data?.total_budget ?? 0);
    const items = (itemsRes.data ?? []) as EventBudgetItem[];
    const documents = (docsRes.data ?? []) as EventDocumentRecord[];

    return NextResponse.json({
      ok: true,
      total_budget: totalBudget,
      summary: computeBudgetSummary(totalBudget, items),
      items,
      documents,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to fetch budget and documents.' },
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
    const contentType = request.headers.get('content-type') || '';

    // Handle document upload via multipart/form-data
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const rawToken = formData.get('accessToken');
      const accessToken =
        typeof rawToken === 'string' && rawToken.trim()
          ? rawToken.trim()
          : undefined;

      const resolved = await resolveAdminCaller(request, accessToken);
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

      const title = String(formData.get('title') ?? '').trim();
      const rawDocType = String(formData.get('doc_type') ?? 'Contract').trim();
      const docType = VALID_DOC_TYPES.has(rawDocType) ? rawDocType : 'Contract';
      const uploadedBy =
        String(formData.get('uploaded_by_name') ?? '').trim() ||
        resolved.profile.full_name ||
        'Studio Team';
      const fileEntry = formData.get('file');
      let fileUrl = String(formData.get('file_url') ?? '').trim();

      if (!title) {
        return NextResponse.json(
          { ok: false, error: 'Document title is required.' },
          { status: 400 }
        );
      }

      if (fileEntry instanceof File && fileEntry.size > 0) {
        const isAllowed =
          fileEntry.type === 'application/pdf' ||
          fileEntry.type.startsWith('image/');
        if (!isAllowed) {
          return NextResponse.json(
            { ok: false, error: 'Only PDF or image documents are supported.' },
            { status: 400 }
          );
        }
        const safeName = fileEntry.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `event-documents/${eventId}/${Date.now()}-${safeName}`;
        const buffer = Buffer.from(await fileEntry.arrayBuffer());
        const { error: uploadErr } = await resolved.serviceClient.storage
          .from(SUPABASE_STORAGE_BUCKET)
          .upload(path, buffer, {
            contentType: fileEntry.type || undefined,
            upsert: false,
          });
        if (uploadErr) {
          return NextResponse.json(
            { ok: false, error: uploadErr.message || 'Document upload failed.' },
            { status: 500 }
          );
        }
        const { data: pub } = resolved.serviceClient.storage
          .from(SUPABASE_STORAGE_BUCKET)
          .getPublicUrl(path);
        fileUrl = pub?.publicUrl || '';
      }

      if (!fileUrl) {
        return NextResponse.json(
          { ok: false, error: 'Please attach a PDF or image document.' },
          { status: 400 }
        );
      }

      const { data: insertedDoc, error: docErr } = await resolved.serviceClient
        .from('event_documents')
        .insert({
          event_id: eventId,
          title,
          doc_type: docType,
          file_url: fileUrl,
          uploaded_by_name: uploadedBy,
        })
        .select('*')
        .single();

      if (docErr || !insertedDoc) {
        return NextResponse.json(
          {
            ok: false,
            error: docErr?.message || 'Unable to save document record.',
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        { ok: true, document: insertedDoc },
        { status: 201 }
      );
    }

    // Handle JSON mutations: update total_budget, add milestone, or add document URL
    const body = (await request.json().catch(() => ({}))) as {
      accessToken?: string;
      kind?: 'update_budget' | 'milestone' | 'document';
      total_budget?: number;
      title?: string;
      category?: string;
      amount?: number;
      due_date?: string | null;
      payment_status?: string;
      notes?: string | null;
      doc_type?: string;
      file_url?: string;
      uploaded_by_name?: string;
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

    if (body.kind === 'update_budget') {
      const nextBudget = Math.max(0, Number(body.total_budget ?? 0));
      if (!Number.isFinite(nextBudget)) {
        return NextResponse.json(
          { ok: false, error: 'Valid budget amount is required.' },
          { status: 400 }
        );
      }

      const { data: updatedEvent, error: updErr } = await resolved.serviceClient
        .from('client_events')
        .update({ total_budget: nextBudget })
        .eq('id', eventId)
        .select('id, total_budget')
        .single();

      if (updErr || !updatedEvent) {
        return NextResponse.json(
          { ok: false, error: updErr?.message || 'Unable to update budget.' },
          { status: 500 }
        );
      }

      return NextResponse.json({
        ok: true,
        total_budget: Number(updatedEvent.total_budget ?? nextBudget),
      });
    }

    if (body.kind === 'document') {
      const title = (body.title ?? '').trim();
      const fileUrl = (body.file_url ?? '').trim();
      const docType = VALID_DOC_TYPES.has((body.doc_type ?? '').trim())
        ? (body.doc_type ?? '').trim()
        : 'Contract';
      if (!title || !fileUrl) {
        return NextResponse.json(
          { ok: false, error: 'Document title and file URL are required.' },
          { status: 400 }
        );
      }
      const { data: doc, error: docErr } = await resolved.serviceClient
        .from('event_documents')
        .insert({
          event_id: eventId,
          title,
          doc_type: docType,
          file_url: fileUrl,
          uploaded_by_name:
            (body.uploaded_by_name ?? '').trim() ||
            resolved.profile.full_name ||
            'Studio Team',
        })
        .select('*')
        .single();
      if (docErr || !doc) {
        return NextResponse.json(
          { ok: false, error: docErr?.message || 'Unable to save document.' },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, document: doc }, { status: 201 });
    }

    // Default: add payment milestone
    const title = (body.title ?? '').trim();
    if (!title) {
      return NextResponse.json(
        { ok: false, error: 'Milestone title is required.' },
        { status: 400 }
      );
    }

    const categoryRaw = (body.category ?? 'General').trim();
    const category = VALID_CATEGORIES.has(categoryRaw)
      ? categoryRaw
      : 'General';
    const statusRaw = (body.payment_status ?? 'Pending').trim();
    const paymentStatus = VALID_PAYMENT_STATUSES.has(statusRaw)
      ? statusRaw
      : 'Pending';
    const amount = Math.max(0, Number(body.amount ?? 0));

    const { data: item, error: itemErr } = await resolved.serviceClient
      .from('event_budget_items')
      .insert({
        event_id: eventId,
        title,
        category,
        amount: Number.isFinite(amount) ? amount : 0,
        due_date: (body.due_date ?? '').trim() || null,
        payment_status: paymentStatus,
        paid_at: paymentStatus === 'Paid' ? new Date().toISOString() : null,
        notes: (body.notes ?? '').trim() || null,
      })
      .select('*')
      .single();

    if (itemErr || !item) {
      return NextResponse.json(
        { ok: false, error: itemErr?.message || 'Failed to add milestone.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, item }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error updating budget or documents.' },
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
      title?: string;
      category?: string;
      amount?: number;
      due_date?: string | null;
      payment_status?: string;
      notes?: string | null;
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
        { ok: false, error: 'Milestone ID is required.' },
        { status: 400 }
      );
    }

    const patch: Record<string, unknown> = {};
    if (typeof body.title === 'string' && body.title.trim()) {
      patch.title = body.title.trim();
    }
    if (
      typeof body.category === 'string' &&
      VALID_CATEGORIES.has(body.category.trim())
    ) {
      patch.category = body.category.trim();
    }
    if (body.amount !== undefined) {
      const amt = Math.max(0, Number(body.amount));
      if (Number.isFinite(amt)) patch.amount = amt;
    }
    if (body.due_date !== undefined) {
      patch.due_date = body.due_date ? String(body.due_date).trim() || null : null;
    }
    if (body.notes !== undefined) {
      patch.notes = body.notes ? String(body.notes).trim() || null : null;
    }
    if (
      typeof body.payment_status === 'string' &&
      VALID_PAYMENT_STATUSES.has(body.payment_status.trim())
    ) {
      const nextStatus = body.payment_status.trim();
      patch.payment_status = nextStatus;
      patch.paid_at = nextStatus === 'Paid' ? new Date().toISOString() : null;
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json(
        { ok: false, error: 'No valid fields provided.' },
        { status: 400 }
      );
    }

    const { data: updated, error } = await resolved.serviceClient
      .from('event_budget_items')
      .update(patch)
      .eq('id', itemId)
      .eq('event_id', eventId)
      .select('*')
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Unable to update milestone.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, item: updated });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unexpected error updating milestone.' },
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
      target?: 'milestone' | 'document';
    };

    const target =
      body.target ??
      (request.nextUrl.searchParams.get('target') === 'document'
        ? 'document'
        : 'milestone');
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
        { ok: false, error: 'Item ID is required.' },
        { status: 400 }
      );
    }

    const table =
      target === 'document' ? 'event_documents' : 'event_budget_items';

    const { error } = await resolved.serviceClient
      .from(table)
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
      { ok: false, error: 'Unexpected error deleting item.' },
      { status: 500 }
    );
  }
}
