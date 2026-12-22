'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  IndianRupee,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import type {
  BudgetSummary,
  EventBudgetItem,
  EventDocumentRecord,
} from '@/lib/clientPortalTypes';
import { formatInrCurrency } from '@/lib/financePortalHelpers';

interface ClientBudgetDocsTabProps {
  getAccessToken: () => Promise<string | null>;
}

function formatShortDate(dateStr?: string | null): string {
  if (!dateStr) return 'Flexible / TBD';
  const parsed = new Date(
    dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`
  );
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function ClientBudgetDocsTab({
  getAccessToken,
}: ClientBudgetDocsTabProps) {
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [summary, setSummary] = useState<BudgetSummary>({
    total_budget: 0,
    total_allocated: 0,
    total_paid: 0,
    total_pending: 0,
    total_overdue: 0,
  });
  const [items, setItems] = useState<EventBudgetItem[]>([]);
  const [documents, setDocuments] = useState<EventDocumentRecord[]>([]);

  const loadFinance = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch('/api/client/portal/finance', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        tableMissing?: boolean;
        summary?: BudgetSummary;
        items?: EventBudgetItem[];
        documents?: EventDocumentRecord[];
      };
      if (res.ok && json.ok) {
        setTableMissing(Boolean(json.tableMissing));
        if (json.summary) setSummary(json.summary);
        setItems(Array.isArray(json.items) ? json.items : []);
        setDocuments(Array.isArray(json.documents) ? json.documents : []);
      }
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    void loadFinance();
  }, [loadFinance]);

  if (loading) {
    return (
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-10 text-center text-xs text-[#5C4F47] flex flex-col items-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#7A1620]" />
        <span>Loading Budget &amp; Contracts Vault...</span>
      </div>
    );
  }

  const denominator =
    summary.total_budget > 0
      ? summary.total_budget
      : summary.total_allocated > 0
        ? summary.total_allocated
        : 1;
  const paidPercent = Math.min(
    100,
    Math.round((summary.total_paid / denominator) * 100)
  );
  const outstandingTotal = summary.total_pending + summary.total_overdue;

  return (
    <div className="space-y-8">
      {tableMissing && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          Budget &amp; Contracts Vault will populate once your planner completes the studio migration (`supabase/client_portal_phase4.sql`).
        </div>
      )}

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/45 p-5 sm:p-6 shadow-[0_14px_34px_-24px_rgba(30,22,20,0.2)] space-y-2">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold inline-flex items-center gap-1.5">
            <IndianRupee className="w-3.5 h-3.5 text-[#C59B27]" />
            <span>Total Wedding Budget</span>
          </p>
          <p className="font-serif text-3xl sm:text-4xl text-[#1E1614]">
            {formatInrCurrency(summary.total_budget)}
          </p>
          <p className="text-xs text-[#5C4F47]">
            Scheduled Milestones:{' '}
            <strong>{formatInrCurrency(summary.total_allocated)}</strong>
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFDF9] border border-emerald-200 p-5 sm:p-6 shadow-[0_14px_34px_-24px_rgba(30,22,20,0.2)] space-y-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-emerald-800 font-semibold inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Total Paid</span>
            </p>
            <p className="font-serif text-3xl sm:text-4xl text-emerald-900 mt-1">
              {formatInrCurrency(summary.total_paid)}
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#5C4F47]">
              <span>Payment Progress</span>
              <span className="font-semibold text-emerald-800 tabular-nums">
                {paidPercent}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-emerald-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                style={{ width: `${paidPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div
          className={`rounded-2xl bg-[#FFFDF9] border p-5 sm:p-6 shadow-[0_14px_34px_-24px_rgba(30,22,20,0.2)] space-y-2 ${
            summary.total_overdue > 0
              ? 'border-rose-300'
              : 'border-amber-200'
          }`}
        >
          <p
            className={`text-[10px] uppercase tracking-[0.2em] font-semibold inline-flex items-center gap-1.5 ${
              summary.total_overdue > 0 ? 'text-rose-800' : 'text-amber-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Pending / Upcoming</span>
          </p>
          <p
            className={`font-serif text-3xl sm:text-4xl ${
              summary.total_overdue > 0 ? 'text-rose-800' : 'text-[#1E1614]'
            }`}
          >
            {formatInrCurrency(outstandingTotal)}
          </p>
          <p className="text-xs text-[#5C4F47]">
            {summary.total_overdue > 0 ? (
              <span className="text-rose-700 font-medium">
                Includes {formatInrCurrency(summary.total_overdue)} overdue
              </span>
            ) : (
              'Scheduled across upcoming milestones'
            )}
          </p>
        </div>
      </div>

      {/* Payment Milestones List */}
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-5 sm:p-7 space-y-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
            Transparent Ledger
          </p>
          <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
            Payment Milestones
          </h3>
        </div>

        {items.length === 0 ? (
          <div className="p-8 text-center text-xs sm:text-sm text-[#5C4F47] bg-[#FBF7F0] rounded-xl border border-[#C59B27]/25">
            Your planner has not logged payment milestones yet.
          </div>
        ) : (
          <div className="divide-y divide-[#C59B27]/20 border border-[#C59B27]/30 rounded-xl bg-[#FBF7F0]/55 overflow-hidden">
            {items.map((item) => {
              const isPaid = item.payment_status === 'Paid';
              const isOverdue = item.payment_status === 'Overdue';
              return (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.12em]">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F3EBE0] border border-[#C59B27]/45 text-[#7A1620] font-semibold">
                        {item.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#5C4F47]">
                        <Calendar className="w-3 h-3 text-[#C59B27]" />
                        {isPaid && item.paid_at
                          ? `Paid on ${formatShortDate(item.paid_at)}`
                          : `Due ${formatShortDate(item.due_date)}`}
                      </span>
                    </div>

                    <p className="font-serif text-xl text-[#1E1614]">
                      {item.title}
                    </p>
                    {item.notes && (
                      <p className="text-xs text-[#5C4F47]">{item.notes}</p>
                    )}
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <p className="font-serif text-2xl text-[#1E1614]">
                      {formatInrCurrency(item.amount)}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold ${
                        isPaid
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : isOverdue
                            ? 'bg-rose-50 border-rose-200 text-rose-800'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}
                    >
                      {isPaid ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      <span>{item.payment_status}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Contracts & Invoices Vault */}
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-5 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C59B27]" />
              <span>Private Digital Vault</span>
            </p>
            <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
              Contracts &amp; Invoices
            </h3>
          </div>
        </div>

        {documents.length === 0 ? (
          <div className="p-8 text-center text-xs sm:text-sm text-[#5C4F47] bg-[#FBF7F0] rounded-xl border border-[#C59B27]/25">
            No contracts, invoices, or receipts have been uploaded yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {documents.map((doc) => (
              <article
                key={doc.id}
                className="rounded-2xl bg-[#FBF7F0]/75 border border-[#C59B27]/40 p-4 sm:p-5 flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#F3EBE0] border border-[#C59B27]/40 flex items-center justify-center text-[#7A1620] shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#FFFDF9] border border-[#C59B27]/35 text-[10px] uppercase tracking-[0.12em] font-semibold text-[#7A1620]">
                      {doc.doc_type}
                    </span>
                    <h4 className="font-serif text-lg text-[#1E1614] truncate">
                      {doc.title}
                    </h4>
                    <p className="text-[11px] text-[#5C4F47]">
                      Uploaded {formatShortDate(doc.created_at)}
                    </p>
                  </div>
                </div>

                <a
                  href={doc.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3.5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>View / Download</span>
                </a>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
