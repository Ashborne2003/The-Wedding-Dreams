import { CRMLead } from '@/lib/twd-types';

export interface GoogleSheetLeadPayload {
  id: string;
  created_at: string;
  name: string;
  phone: string;
  email: string;
  source: string;
  status: string;
  details: string;
  admin_notes: string;
}

type RawLeadLike = Partial<CRMLead> & Record<string, unknown>;

function asCleanString(val: unknown): string {
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  return '';
}

function formatAdminNotes(raw: RawLeadLike): string {
  const parts: string[] = [];

  const assignedTo = asCleanString(
    raw.assignedTo ??
      raw.assigned_to ??
      (raw.extra_data as Record<string, unknown> | undefined)?.assignedTo
  );
  if (assignedTo && assignedTo !== 'Unassigned') {
    parts.push(`Owner: ${assignedTo}`);
  }

  const followUp = asCleanString(
    raw.nextFollowUpDate ??
      raw.next_follow_up ??
      raw.next_follow_up_date ??
      (raw.extra_data as Record<string, unknown> | undefined)?.nextFollowUpDate
  );
  if (followUp) {
    parts.push(`Follow-up: ${followUp}`);
  }

  const rawNotes: unknown = raw.notes;
  if (Array.isArray(rawNotes)) {
    for (const entry of rawNotes) {
      if (typeof entry === 'string' && entry.trim()) {
        parts.push(entry.trim());
      } else if (entry && typeof entry === 'object') {
        const text = asCleanString((entry as { text?: unknown }).text);
        if (text) {
          parts.push(text);
        }
      }
    }
  } else if (typeof rawNotes === 'string' && rawNotes.trim()) {
    parts.push(rawNotes.trim());
  }

  const directAdminNotes = asCleanString(raw.admin_notes);
  if (directAdminNotes) {
    parts.push(directAdminNotes);
  }

  return parts.join(' | ');
}

export function normalizeLeadForSheet(row: RawLeadLike): GoogleSheetLeadPayload {
  const id = asCleanString(row.id);
  const created_at =
    asCleanString(row.created_at ?? row.createdAt) || new Date().toISOString();
  const name =
    asCleanString(row.couple_name ?? row.coupleName ?? row.name) ||
    'Unnamed Inquiry';
  const phone = asCleanString(row.phone);
  const email = asCleanString(row.email);
  const source = asCleanString(row.source) || 'Contact';
  const status = asCleanString(row.status) || 'New Lead';

  const interestedIn = asCleanString(row.interested_in ?? row.interestedIn);
  const location = asCleanString(row.location);
  const eventDate = asCleanString(row.event_date ?? row.eventDate);
  const guestCount = asCleanString(row.guest_count ?? row.guestCount);
  const theme = asCleanString(row.theme);
  const budgetRange = asCleanString(row.budget_range ?? row.budgetRange);
  const message = asCleanString(row.message);
  const directDetails = asCleanString(row.details);

  const detailSegments = directDetails
    ? [directDetails]
    : [
        interestedIn ? `Interest: ${interestedIn}` : '',
        location ? `Location: ${location}` : '',
        eventDate ? `Date: ${eventDate}` : '',
        guestCount ? `Guests: ${guestCount}` : '',
        theme ? `Theme: ${theme}` : '',
        budgetRange ? `Budget: ${budgetRange}` : '',
        message ? `Message: ${message}` : '',
      ].filter(Boolean);

  return {
    id,
    created_at,
    name,
    phone,
    email,
    source,
    status,
    details: detailSegments.join(' · '),
    admin_notes: formatAdminNotes(row),
  };
}

export interface SheetSyncResult {
  ok: boolean;
  skipped?: boolean;
  syncedCount?: number;
  error?: string;
}

export async function syncLeadToGoogleSheet(
  leadRow: RawLeadLike
): Promise<SheetSyncResult> {
  const webhookUrl = (process.env.GOOGLE_SHEETS_WEBHOOK_URL ?? '').trim();
  const secret = (process.env.GOOGLE_SHEETS_SYNC_SECRET ?? '').trim();

  if (!webhookUrl) {
    return { ok: true, skipped: true, syncedCount: 0 };
  }

  try {
    const lead = normalizeLeadForSheet(leadRow);
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, lead }),
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.warn(
        '[syncToGoogleSheet] Webhook returned non-OK:',
        res.status,
        errText
      );
      return { ok: false, error: `Webhook status ${res.status}` };
    }

    return { ok: true, syncedCount: 1 };
  } catch (err) {
    console.warn('[syncToGoogleSheet] Non-blocking sync error:', err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Google Sheets sync error',
    };
  }
}

export async function syncBulkLeadsToGoogleSheet(
  leadRows: RawLeadLike[]
): Promise<SheetSyncResult> {
  const webhookUrl = (process.env.GOOGLE_SHEETS_WEBHOOK_URL ?? '').trim();
  const secret = (process.env.GOOGLE_SHEETS_SYNC_SECRET ?? '').trim();

  if (!webhookUrl) {
    return { ok: true, skipped: true, syncedCount: 0 };
  }

  try {
    const leads = leadRows.map(normalizeLeadForSheet);
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, mode: 'bulk', leads }),
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.warn(
        '[syncToGoogleSheet] Bulk webhook returned non-OK:',
        res.status,
        errText
      );
      return { ok: false, syncedCount: 0, error: `Webhook status ${res.status}` };
    }

    return { ok: true, syncedCount: leads.length };
  } catch (err) {
    console.warn('[syncToGoogleSheet] Non-blocking bulk sync error:', err);
    return {
      ok: false,
      syncedCount: 0,
      error:
        err instanceof Error ? err.message : 'Google Sheets bulk sync error',
    };
  }
}
