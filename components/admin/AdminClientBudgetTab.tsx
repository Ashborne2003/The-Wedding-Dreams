'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  IndianRupee,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  BudgetCategory,
  EventBudgetItem,
  EventDocumentRecord,
  EventDocumentType,
  PaymentStatus,
} from '@/lib/clientPortalTypes';
import {
  computeBudgetSummary,
  formatInrCurrency,
} from '@/lib/financePortalHelpers';

interface AdminClientBudgetTabProps {
  eventId: string;
  plannerName: string;
  getToken: () => Promise<string>;
  onNotify: (msg: string) => void;
}

const BUDGET_CATEGORIES: BudgetCategory[] = [
  'Venue',
  'Decor',
  'Catering',
  'Photography',
  'Hospitality',
  'Agency Fee',
  'General',
  'Other',
];

const PAYMENT_STATUSES: PaymentStatus[] = ['Pending', 'Paid', 'Overdue'];
const DOC_TYPES: EventDocumentType[] = [
  'Contract',
  'Invoice',
  'Receipt',
  'Vendor Agreement',
  'Other',
];

export function AdminClientBudgetTab({
  eventId,
  plannerName,
  getToken,
  onNotify,
}: AdminClientBudgetTabProps) {
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);

  const [totalBudgetInput, setTotalBudgetInput] = useState('0');
  const [savedTotalBudget, setSavedTotalBudget] = useState(0);
  const [savingBudget, setSavingBudget] = useState(false);

  const [items, setItems] = useState<EventBudgetItem[]>([]);
  const [documents, setDocuments] = useState<EventDocumentRecord[]>([]);

  // Add Milestone form
  const [mTitle, setMTitle] = useState('');
  const [mCategory, setMCategory] = useState<BudgetCategory>('Venue');
  const [mAmount, setMAmount] = useState('');
  const [mDueDate, setMDueDate] = useState('');
  const [mStatus, setMStatus] = useState<PaymentStatus>('Pending');
  const [mNotes, setMNotes] = useState('');
  const [addingMilestone, setAddingMilestone] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Upload Document form
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<EventDocumentType>('Contract');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const docFileRef = useRef<HTMLInputElement>(null);

  const loadFinance = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/clients/${eventId}/budget`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        cache: 'no-store',
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        tableMissing?: boolean;
        total_budget?: number;
        items?: EventBudgetItem[];
        documents?: EventDocumentRecord[];
      };
      if (res.ok && json.ok) {
        setTableMissing(Boolean(json.tableMissing));
        const budget = Number(json.total_budget ?? 0);
        setSavedTotalBudget(budget);
        setTotalBudgetInput(String(budget));
        setItems(Array.isArray(json.items) ? json.items : []);
        setDocuments(Array.isArray(json.documents) ? json.documents : []);
      }
    } finally {
      setLoading(false);
    }
  }, [eventId, getToken]);

  useEffect(() => {
    void loadFinance();
  }, [loadFinance]);

  const summary = useMemo(
    () => computeBudgetSummary(savedTotalBudget, items),
    [savedTotalBudget, items]
  );

  const handleSaveTotalBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Math.max(0, Number(totalBudgetInput || 0));
    setSavingBudget(true);
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/clients/${eventId}/budget`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          accessToken: token,
          kind: 'update_budget',
          total_budget: numeric,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        total_budget?: number;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        onNotify(json.error || 'Could not update total budget.');
        return;
      }
      const next = Number(json.total_budget ?? numeric);
      setSavedTotalBudget(next);
      setTotalBudgetInput(String(next));
      onNotify(`Total budget updated to ${formatInrCurrency(next)}.`);
    } finally {
      setSavingBudget(false);
    }
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim()) {
      onNotify('Milestone title is required.');
      return;
    }
    setAddingMilestone(true);
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/clients/${eventId}/budget`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          accessToken: token,
          kind: 'milestone',
          title: mTitle.trim(),
          category: mCategory,
          amount: Math.max(0, Number(mAmount || 0)),
          due_date: mDueDate || null,
          payment_status: mStatus,
          notes: mNotes.trim() || null,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        item?: EventBudgetItem;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.item) {
        onNotify(json.error || 'Could not add payment milestone.');
        return;
      }
      setItems((prev) => [...prev, json.item!]);
      setMTitle('');
      setMAmount('');
      setMDueDate('');
      setMNotes('');
      setMStatus('Pending');
      onNotify('Payment milestone added.');
    } finally {
      setAddingMilestone(false);
    }
  };

  const handleUpdateMilestoneStatus = async (
    itemId: string,
    nextStatus: PaymentStatus
  ) => {
    setUpdatingId(itemId);
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/clients/${eventId}/budget`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          accessToken: token,
          id: itemId,
          payment_status: nextStatus,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        item?: EventBudgetItem;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.item) {
        onNotify(json.error || 'Could not update milestone status.');
        return;
      }
      setItems((prev) =>
        prev.map((it) => (it.id === itemId ? json.item! : it))
      );
      onNotify(`Milestone marked as ${nextStatus}.`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteMilestone = async (itemId: string) => {
    const token = await getToken();
    const res = await fetch(`/api/admin/clients/${eventId}/budget`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        accessToken: token,
        target: 'milestone',
        id: itemId,
      }),
    });
    if (res.ok) {
      setItems((prev) => prev.filter((it) => it.id !== itemId));
      onNotify('Payment milestone removed.');
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || !docFile) {
      onNotify('Please enter a document title and attach a PDF or image.');
      return;
    }
    setUploadingDoc(true);
    try {
      const token = await getToken();
      const fd = new FormData();
      fd.append('accessToken', token);
      fd.append('title', docTitle.trim());
      fd.append('doc_type', docType);
      fd.append('uploaded_by_name', plannerName || 'Studio Team');
      fd.append('file', docFile);

      const res = await fetch(`/api/admin/clients/${eventId}/budget`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: fd,
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        document?: EventDocumentRecord;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.document) {
        onNotify(json.error || 'Document upload failed.');
        return;
      }
      setDocuments((prev) => [json.document!, ...prev]);
      setDocTitle('');
      setDocFile(null);
      if (docFileRef.current) docFileRef.current.value = '';
      onNotify('Document uploaded to client vault!');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    const token = await getToken();
    const res = await fetch(`/api/admin/clients/${eventId}/budget`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        accessToken: token,
        target: 'document',
        id: docId,
      }),
    });
    if (res.ok) {
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      onNotify('Document deleted.');
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-[#5C4F47] flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#7A1620]" />
        <span>Loading Budget &amp; Contracts Vault...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-xs">
      {tableMissing && (
        <div className="p-4 bg-amber-50 border border-amber-200 text-amber-900">
          Phase 4 SQL migration (`supabase/client_portal_phase4.sql`) needs to
          be run in Supabase before saving budget items or documents.
        </div>
      )}

      {/* Total Budget Input + Live Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <form
          onSubmit={handleSaveTotalBudget}
          className="bg-[#FFFDF9] border border-[#C59B27]/45 p-4 space-y-2.5"
        >
          <p className="text-[10px] uppercase tracking-[0.14em] text-[#7A1620] font-semibold inline-flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5 text-[#C59B27]" />
            <span>Total Wedding Budget (₹)</span>
          </p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              step="1000"
              value={totalBudgetInput}
              onChange={(e) => setTotalBudgetInput(e.target.value)}
              className="flex-1 min-w-0 h-9 px-2.5 bg-[#FBF7F0] border border-[#C59B27]/40 font-semibold text-[#1E1614]"
            />
            <button
              type="submit"
              disabled={savingBudget}
              className="h-9 px-3 bg-[#7A1620] text-[#FBF7F0] font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              {savingBudget ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>Save</span>
            </button>
          </div>
          <p className="text-[11px] text-[#5C4F47]">
            Target: <strong>{formatInrCurrency(summary.total_budget)}</strong>
          </p>
        </form>

        <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-4 space-y-1">
          <p className="text-[10px] uppercase tracking-[0.14em] text-emerald-800 font-semibold">
            Total Paid
          </p>
          <p className="font-serif text-3xl text-emerald-900">
            {formatInrCurrency(summary.total_paid)}
          </p>
          <p className="text-[11px] text-[#5C4F47]">
            Received across {items.filter((i) => i.payment_status === 'Paid').length}{' '}
            milestones
          </p>
        </div>

        <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-4 space-y-1">
          <p className="text-[10px] uppercase tracking-[0.14em] text-amber-800 font-semibold">
            Pending Milestones
          </p>
          <p className="font-serif text-3xl text-[#1E1614]">
            {formatInrCurrency(summary.total_pending)}
          </p>
          <p className="text-[11px] text-[#5C4F47]">
            Upcoming scheduled payments
          </p>
        </div>

        <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-4 space-y-1">
          <p className="text-[10px] uppercase tracking-[0.14em] text-rose-800 font-semibold">
            Overdue Balance
          </p>
          <p className="font-serif text-3xl text-rose-800">
            {formatInrCurrency(summary.total_overdue)}
          </p>
          <p className="text-[11px] text-[#5C4F47]">
            Allocated Total: {formatInrCurrency(summary.total_allocated)}
          </p>
        </div>
      </div>

      {/* Add Payment Milestone Form */}
      <form
        onSubmit={handleAddMilestone}
        className="bg-[#FFFDF9] border border-[#C59B27]/40 p-5 space-y-3"
      >
        <p className="font-serif text-xl text-[#1E1614]">
          Add Payment Milestone / Expense
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            value={mTitle}
            onChange={(e) => setMTitle(e.target.value)}
            placeholder="Title (e.g. Decor 50% Advance) *"
            className="lg:col-span-2 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
          />
          <select
            value={mCategory}
            onChange={(e) => setMCategory(e.target.value as BudgetCategory)}
            className="h-9 px-2.5 bg-[#FBF7F0] border border-[#C59B27]/40"
          >
            {BUDGET_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            value={mAmount}
            onChange={(e) => setMAmount(e.target.value)}
            placeholder="Amount (₹) *"
            className="h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
          />
          <input
            type="date"
            value={mDueDate}
            onChange={(e) => setMDueDate(e.target.value)}
            className="h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
          <select
            value={mStatus}
            onChange={(e) => setMStatus(e.target.value as PaymentStatus)}
            className="h-9 px-2.5 bg-[#FBF7F0] border border-[#C59B27]/40"
          >
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                Status: {s}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={mNotes}
            onChange={(e) => setMNotes(e.target.value)}
            placeholder="Optional notes (UPI / bank ref / terms)"
            className="sm:col-span-2 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
          />
          <button
            type="submit"
            disabled={addingMilestone || !mTitle.trim()}
            className="h-9 px-4 bg-[#7A1620] text-[#FBF7F0] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {addingMilestone ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            <span>Add Milestone</span>
          </button>
        </div>
      </form>

      {/* Milestones List */}
      <div className="bg-[#FFFDF9] border border-[#C59B27]/40 divide-y divide-[#C59B27]/20">
        {items.length === 0 ? (
          <div className="p-8 text-center text-[#5C4F47]">
            No payment milestones added yet.
          </div>
        ) : (
          items.map((item) => {
            const isPaid = item.payment_status === 'Paid';
            const isOverdue = item.payment_status === 'Overdue';
            const busy = updatingId === item.id;
            return (
              <div
                key={item.id}
                className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 bg-[#F3EBE0] border border-[#C59B27]/40 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#7A1620]">
                      {item.category}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[10px] font-semibold ${
                        isPaid
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : isOverdue
                            ? 'bg-rose-50 border-rose-200 text-rose-800'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}
                    >
                      {item.payment_status}
                    </span>
                    {item.due_date && (
                      <span className="text-[11px] text-[#5C4F47]">
                        Due: {item.due_date}
                      </span>
                    )}
                  </div>
                  <p className="font-medium text-sm text-[#1E1614]">
                    {item.title} —{' '}
                    <span className="text-[#7A1620] font-semibold">
                      {formatInrCurrency(item.amount)}
                    </span>
                  </p>
                  {item.notes && (
                    <p className="text-[11px] text-[#5C4F47]">{item.notes}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void handleUpdateMilestoneStatus(
                        item.id,
                        isPaid ? 'Pending' : 'Paid'
                      )
                    }
                    className={`h-8 px-3 border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                      isPaid
                        ? 'bg-[#F3EBE0] border-[#C59B27]/45 text-[#1E1614]'
                        : 'bg-emerald-700 border-emerald-700 text-white hover:bg-emerald-800'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isPaid ? 'Reopen Pending' : 'Mark Paid'}</span>
                  </button>

                  {!isPaid && !isOverdue && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void handleUpdateMilestoneStatus(item.id, 'Overdue')
                      }
                      className="h-8 px-2.5 border border-rose-200 bg-rose-50 text-rose-800 text-[11px] font-medium cursor-pointer"
                    >
                      Mark Overdue
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleDeleteMilestone(item.id)}
                    className="p-1.5 border border-rose-200 text-rose-700 hover:bg-rose-600 hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Contracts & Invoices Vault */}
      <div className="space-y-4">
        <form
          onSubmit={handleUploadDocument}
          className="bg-[#FFFDF9] border border-[#C59B27]/40 p-5 space-y-3"
        >
          <p className="font-serif text-xl text-[#1E1614]">
            Contracts &amp; Invoices Vault
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="Document Title (e.g. Master Agreement) *"
              className="sm:col-span-2 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
            />
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as EventDocumentType)}
              className="h-9 px-2.5 bg-[#FBF7F0] border border-[#C59B27]/40"
            >
              {DOC_TYPES.map((dt) => (
                <option key={dt} value={dt}>
                  {dt}
                </option>
              ))}
            </select>
            <input
              ref={docFileRef}
              type="file"
              accept="application/pdf,image/*"
              onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
              className="h-9 text-[11px] file:mr-2 file:py-1.5 file:px-3 file:border file:border-[#C59B27]/45 file:bg-[#F3EBE0] file:cursor-pointer"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#5C4F47]">
              {docFile
                ? `Selected: ${docFile.name}`
                : 'Upload PDF contracts, invoices, or payment receipts.'}
            </span>
            <button
              type="submit"
              disabled={uploadingDoc || !docTitle.trim() || !docFile}
              className="h-9 px-4 bg-[#7A1620] text-[#FBF7F0] font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {uploadingDoc ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploadingDoc ? 'Uploading...' : 'Upload Document'}</span>
            </button>
          </div>
        </form>

        <div className="bg-[#FFFDF9] border border-[#C59B27]/40 divide-y divide-[#C59B27]/20">
          {documents.length === 0 ? (
            <div className="p-8 text-center text-[#5C4F47]">
              No contracts or invoices uploaded yet.
            </div>
          ) : (
            documents.map((doc) => (
              <div
                key={doc.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-[#7A1620] shrink-0" />
                  <div>
                    <p className="font-medium text-sm text-[#1E1614]">
                      {doc.title}
                    </p>
                    <p className="text-[11px] text-[#5C4F47]">
                      {doc.doc_type} · Uploaded by{' '}
                      {doc.uploaded_by_name || 'Studio Team'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={doc.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-3 border border-[#C59B27]/45 bg-[#FBF7F0] hover:bg-[#F3EBE0] text-[#1E1614] text-[11px] font-medium inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-[#7A1620]" />
                    <span>Open / Download</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleDeleteDocument(doc.id)}
                    className="p-1.5 border border-rose-200 text-rose-700 hover:bg-rose-600 hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
