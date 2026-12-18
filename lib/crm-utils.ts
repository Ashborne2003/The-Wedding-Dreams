import { CRMLead } from './twd-types';

/**
 * Extracts an estimated numeric value in ₹ Lakhs from a CRMLead for live pipeline metrics.
 */
export function estimateLeadLakhs(lead: CRMLead): number {
  if (
    typeof lead.estimatedValueLakhs === 'number' &&
    Number.isFinite(lead.estimatedValueLakhs) &&
    lead.estimatedValueLakhs > 0
  ) {
    return lead.estimatedValueLakhs;
  }

  const text = (lead.budgetRange || '').replace(/,/g, '');

  // Handle Crores patterns like "₹1.5 Cr – ₹3 Cr" or "₹3.2 Cr"
  const crMatches = Array.from(text.matchAll(/(\d+(?:\.\d+)?)\s*Cr/gi)).map(
    (m) => parseFloat(m[1]) * 100
  );
  // Handle Lakhs patterns like "₹50L – ₹75L" or "Starting ₹45L"
  const lMatches = Array.from(
    text.matchAll(/(\d+(?:\.\d+)?)\s*(?:L|Lakhs?)\b/gi)
  ).map((m) => parseFloat(m[1]));

  const combined = [...crMatches, ...lMatches].filter(
    (v) => Number.isFinite(v) && v > 0
  );

  if (combined.length >= 2) {
    return Number(((combined[0] + combined[1]) / 2).toFixed(1));
  }
  if (combined.length === 1) {
    return Number(combined[0].toFixed(1));
  }

  // Handle raw rupee rates like "₹450000" -> convert to Lakhs
  const rawMatch = text.match(/₹\s*(\d{4,})/);
  if (rawMatch) {
    const inr = parseFloat(rawMatch[1]);
    if (Number.isFinite(inr) && inr > 0) {
      return Number(Math.max(1, inr / 100000).toFixed(1));
    }
  }

  return 45; // Default luxury wedding consultation estimate (₹45L)
}

export function formatLakhsOrCrores(lakhs: number): string {
  if (lakhs >= 100) {
    const cr = lakhs / 100;
    return `₹${cr.toFixed(cr >= 10 ? 1 : 2)} Cr`;
  }
  return `₹${lakhs.toFixed(lakhs >= 10 ? 1 : 2)} L`;
}

/**
 * Returns today's calendar date (`YYYY-MM-DD`) in IST (`Asia/Kolkata`).
 */
export function getTodayISTDateString(now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback to UTC+5:30 offset calculation
  }
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

export type FollowUpUrgency = 'overdue' | 'due-today' | 'upcoming' | 'none';

export function isClosedOrArchivedLeadStatus(status: string): boolean {
  const s = (status || '').trim().toLowerCase();
  return (
    s === 'booked' ||
    s === 'lost' ||
    s.includes('closed') ||
    s.includes('won') ||
    s.includes('archived')
  );
}

export function getLeadFollowUpUrgency(
  lead: Pick<CRMLead, 'nextFollowUpDate' | 'status'>,
  todayIST: string = getTodayISTDateString()
): FollowUpUrgency {
  const rawDate = (lead.nextFollowUpDate ?? '').trim().slice(0, 10);
  if (!rawDate || isClosedOrArchivedLeadStatus(lead.status)) {
    return 'none';
  }
  if (rawDate < todayIST) return 'overdue';
  if (rawDate === todayIST) return 'due-today';
  return 'upcoming';
}

function escapeCSVCell(value: string | number | undefined | null): string {
  const raw = String(value ?? '').replace(/\r?\n/g, ' ');
  // Guard against spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportLeadsToCSV(leads: CRMLead[], filename?: string): void {
  const headers = [
    'Lead ID',
    'Couple / Client Name',
    'Status',
    'Source',
    'Email',
    'Phone',
    'Destination / City',
    'Event Date',
    'Guest Count',
    'Theme',
    'Budget Range',
    'Estimated Value (Lakhs)',
    'Interested In',
    'Assigned To',
    'Next Follow-Up',
    'Notes Count',
    'Internal Notes',
    'Message',
    'Created At',
  ];

  const rows = leads.map((lead) => [
    escapeCSVCell(lead.id),
    escapeCSVCell(lead.coupleName),
    escapeCSVCell(lead.status),
    escapeCSVCell(lead.source),
    escapeCSVCell(lead.email),
    escapeCSVCell(lead.phone),
    escapeCSVCell(lead.location),
    escapeCSVCell(lead.eventDate),
    escapeCSVCell(lead.guestCount),
    escapeCSVCell(lead.theme),
    escapeCSVCell(lead.budgetRange),
    escapeCSVCell(estimateLeadLakhs(lead)),
    escapeCSVCell(lead.interestedIn),
    escapeCSVCell(lead.assignedTo?.trim() || 'Unassigned'),
    escapeCSVCell(lead.nextFollowUpDate || ''),
    escapeCSVCell(lead.notes?.length || 0),
    escapeCSVCell((lead.notes || []).map((n) => n.text).join(' | ')),
    escapeCSVCell(lead.message),
    escapeCSVCell(lead.createdAt),
  ]);

  const csvContent =
    '\uFEFF' +
    [
      headers.map(escapeCSVCell).join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download =
    filename || `twd-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
