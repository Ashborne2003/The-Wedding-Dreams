'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  FileSpreadsheet,
  IndianRupee,
  Kanban,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquarePlus,
  Phone,
  Search,
  Sparkles,
  Table2,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { supabase } from '@/lib/supabaseClient';
import {
  CRMLead,
  LEAD_SOURCES,
  LEAD_STAGES,
  LeadSource,
  LeadStatus,
} from '@/lib/twd-types';
import {
  estimateLeadLakhs,
  exportLeadsToCSV,
  formatLakhsOrCrores,
  getLeadFollowUpUrgency,
  getTodayISTDateString,
} from '@/lib/crm-utils';
import {
  WHATSAPP_CRM_TEMPLATES,
  buildWhatsAppUrl,
  normalizeWhatsAppPhone,
} from '@/lib/whatsapp-utils';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { Pagination } from '@/components/ui/Pagination';

const ADMIN_ITEMS_PER_PAGE = 10;
const DEFAULT_ASSIGNEES = ['Unassigned', 'Varun', 'Sales Team', 'Operations'];
import {
  AdminKanbanSkeleton,
  AdminTableSkeleton,
} from '@/components/ui/LuxurySkeletons';

interface CRMPipelineTabProps {
  selectedLeadId: string | null;
  onSelectLead: (id: string | null) => void;
  onNotify: (msg: string) => void;
  canExportCsv?: boolean;
  canDelete?: boolean;
  onlyAssignedLeads?: boolean;
  currentAdminName?: string;
  teamMemberNames?: string[];
  onConvertLeadToClientPortal?: (lead: CRMLead) => void;
}

const STAGE_STYLES: Record<LeadStatus, string> = {
  'New Lead':
    'border-[#9E1B24]/50 bg-[#9E1B24]/10 text-[#9E1B24] font-medium',
  Contacted: 'border-[#C59B27]/55 bg-[#F3EBE0] text-[#1E1614]',
  'Site Visit Done': 'border-[#C59B27]/65 bg-[#FBF7F0] text-[#1E1614]',
  'Proposal Sent': 'border-[#D97B86]/60 bg-[#D97B86]/15 text-[#9E1B24]',
  Booked: 'border-[#C59B27] bg-[#C59B27]/20 text-[#1E1614] font-medium',
  Lost: 'border-[#5C4F47]/30 bg-[#F3EBE0]/50 text-[#5C4F47]',
};

function formatDateShort(isoOrDate: string | undefined): string {
  if (!isoOrDate) return '—';
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function CRMPipelineTab({
  selectedLeadId,
  onSelectLead,
  onNotify,
  canExportCsv = true,
  canDelete = true,
  onlyAssignedLeads = false,
  currentAdminName = '',
  teamMemberNames = [],
  onConvertLeadToClientPortal,
}: CRMPipelineTabProps) {
  const {
    data,
    cloudStatus,
    updateLeadStatus,
    updateLeadDetails,
    addLeadNote,
    deleteLeadNote,
    deleteLead,
  } = useTWDData();
  const isFetchingCloud = cloudStatus.connectionState === 'syncing';

  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('');
  const [sourceFilter, setSourceFilter] = useState<string>('');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('');
  const [overdueOnly, setOverdueOnly] = useState<boolean>(false);
  const [customAssigneeDraft, setCustomAssigneeDraft] = useState<string>('');
  const [newNoteText, setNewNoteText] = useState('');
  const [pendingDeleteLead, setPendingDeleteLead] = useState<CRMLead | null>(
    null
  );
  const [whatsappModalLead, setWhatsappModalLead] = useState<CRMLead | null>(
    null
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('welcome');
  const [waPhoneDraft, setWaPhoneDraft] = useState<string>('');
  const [waMessageDraft, setWaMessageDraft] = useState<string>('');
  const [logNoteOnSend, setLogNoteOnSend] = useState<boolean>(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [isSyncingSheets, setIsSyncingSheets] = useState(false);

  const todayIST = useMemo(() => getTodayISTDateString(), []);

  const visibleBaseLeads = useMemo(() => {
    if (!onlyAssignedLeads) return data.leads;
    const myName = currentAdminName.trim().toLowerCase();
    return data.leads.filter((lead) => {
      const owner = (lead.assignedTo?.trim() || 'Unassigned').toLowerCase();
      if (owner === 'unassigned') return true;
      if (myName && owner === myName) return true;
      return false;
    });
  }, [currentAdminName, data.leads, onlyAssignedLeads]);

  const assigneeOptions = useMemo(() => {
    const seen = new Set<string>(DEFAULT_ASSIGNEES);
    for (const member of teamMemberNames) {
      const cleaned = member.trim();
      if (cleaned) seen.add(cleaned);
    }
    for (const lead of visibleBaseLeads) {
      const owner = lead.assignedTo?.trim();
      if (owner) seen.add(owner);
    }
    return Array.from(seen);
  }, [teamMemberNames, visibleBaseLeads]);

  const overdueCount = useMemo(
    () =>
      visibleBaseLeads.filter(
        (l) => getLeadFollowUpUrgency(l, todayIST) === 'overdue'
      ).length,
    [visibleBaseLeads, todayIST]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, stageFilter, sourceFilter, assigneeFilter, overdueOnly]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleBaseLeads.filter((lead) => {
      if (stageFilter && lead.status !== stageFilter) return false;
      if (sourceFilter && lead.source !== sourceFilter) return false;
      const owner = lead.assignedTo?.trim() || 'Unassigned';
      if (assigneeFilter && owner !== assigneeFilter) return false;
      if (overdueOnly && getLeadFollowUpUrgency(lead, todayIST) !== 'overdue') {
        return false;
      }
      if (q) {
        const notesText = (lead.notes || []).map((n) => n.text).join(' ');
        const hay = [
          String(lead.id || ''),
          lead.coupleName,
          lead.email,
          lead.phone,
          lead.source,
          owner,
          lead.location,
          lead.interestedIn,
          lead.theme,
          lead.message,
          notesText,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    visibleBaseLeads,
    searchQuery,
    stageFilter,
    sourceFilter,
    assigneeFilter,
    overdueOnly,
    todayIST,
  ]);

  const paginatedLeads = useMemo(() => {
    const start = (currentPage - 1) * ADMIN_ITEMS_PER_PAGE;
    return filteredLeads.slice(start, start + ADMIN_ITEMS_PER_PAGE);
  }, [filteredLeads, currentPage]);

  const activePipelineLakhs = useMemo(
    () =>
      filteredLeads
        .filter((l) => l.status !== 'Lost')
        .reduce((sum, l) => sum + estimateLeadLakhs(l), 0),
    [filteredLeads]
  );

  const selectedLead = useMemo(
    () => data.leads.find((l) => l.id === selectedLeadId) ?? null,
    [data.leads, selectedLeadId]
  );

  const handleExportCSV = () => {
    exportLeadsToCSV(filteredLeads);
    onNotify(`Exported ${filteredLeads.length} CRM leads to CSV.`);
  };

  const handleSyncToGoogleSheet = async () => {
    if (isSyncingSheets || data.leads.length === 0) return;
    setIsSyncingSheets(true);
    try {
      const sessionRes = supabase
        ? await supabase.auth.getSession().catch(() => null)
        : null;
      const accessToken = sessionRes?.data?.session?.access_token ?? '';

      const res = await fetch('/api/admin/sync-sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessToken,
          mode: 'bulk',
          leads: data.leads,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        skipped?: boolean;
        syncedCount?: number;
        error?: string;
      };

      if (!res.ok || !payload.ok) {
        onNotify(
          payload.error || 'Unable to sync leads to Google Sheets right now.'
        );
        return;
      }

      if (payload.skipped) {
        onNotify(
          'Google Sheets webhook URL is not configured in environment settings.'
        );
        return;
      }

      onNotify(
        `Synced ${payload.syncedCount ?? data.leads.length} leads to Google Sheets!`
      );
    } catch {
      onNotify('Unable to sync leads to Google Sheets right now.');
    } finally {
      setIsSyncingSheets(false);
    }
  };

  const handleStageChange = (lead: CRMLead, nextStatus: LeadStatus) => {
    updateLeadStatus(lead.id, nextStatus);
    onNotify(`Moved ${lead.coupleName} → ${nextStatus}.`);
  };

  const stepStage = (lead: CRMLead, delta: -1 | 1) => {
    const idx = LEAD_STAGES.indexOf(lead.status);
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= LEAD_STAGES.length) return;
    handleStageChange(lead, LEAD_STAGES[nextIdx]);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !newNoteText.trim()) return;
    addLeadNote(selectedLead.id, newNoteText);
    setNewNoteText('');
    onNotify(`Saved follow-up note for ${selectedLead.coupleName}.`);
  };

  const openWhatsAppModal = (lead: CRMLead) => {
    const defaultId =
      lead.status === 'Proposal Sent'
        ? 'proposal'
        : lead.status === 'Site Visit Done'
          ? 'venue-shortlist'
          : 'welcome';
    const tpl =
      WHATSAPP_CRM_TEMPLATES.find((t) => t.id === defaultId) ||
      WHATSAPP_CRM_TEMPLATES[0];
    setWhatsappModalLead(lead);
    setSelectedTemplateId(tpl.id);
    setWaPhoneDraft(lead.phone || '');
    setWaMessageDraft(tpl.buildMessage(lead));
    setLogNoteOnSend(true);
  };

  const handleSelectWhatsAppTemplate = (templateId: string) => {
    if (!whatsappModalLead) return;
    const tpl = WHATSAPP_CRM_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setSelectedTemplateId(tpl.id);
    setWaMessageDraft(tpl.buildMessage(whatsappModalLead));
  };

  const normalizedWaTarget = normalizeWhatsAppPhone(waPhoneDraft);
  const isWaTargetValid = normalizedWaTarget.length >= 10;

  const hasFilters = Boolean(
    searchQuery || stageFilter || sourceFilter || assigneeFilter || overdueOnly
  );

  return (
    <div className="space-y-6">
      {/* Header + View Switcher + CSV Export */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#C59B27]/30">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#9E1B24] uppercase font-medium">
            Client Concierge &amp; Sales Suite
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614] mt-1">
            CRM Lead Pipeline
          </h2>
          <p className="text-xs text-[#5C4F47] mt-1 tabular-nums">
            Showing {filteredLeads.length} of {visibleBaseLeads.length}{' '}
            inquiries · Active Value:{' '}
            <span className="font-medium text-[#9E1B24]">
              {formatLakhsOrCrores(activePipelineLakhs)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Table vs Kanban Toggle */}
          <div className="inline-flex border border-[#C59B27]/45 bg-[#FFFDF9]">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`px-3.5 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-[#9E1B24] text-[#FFFDF9]'
                  : 'text-[#1E1614] hover:bg-[#F3EBE0]'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Kanban Board</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3.5 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#9E1B24] text-[#FFFDF9]'
                  : 'text-[#1E1614] hover:bg-[#F3EBE0]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Table View</span>
            </button>
          </div>

          {canExportCsv && (
            <>
              <button
                type="button"
                onClick={handleExportCSV}
                className="px-4 py-2 bg-[#FFFDF9] border border-[#C59B27]/55 hover:border-[#9E1B24] hover:text-[#9E1B24] text-xs font-medium text-[#1E1614] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#C59B27]" />
                <span>Export CSV</span>
              </button>

              <button
                type="button"
                onClick={handleSyncToGoogleSheet}
                disabled={isSyncingSheets || data.leads.length === 0}
                className="px-4 py-2 bg-[#7A1620] hover:bg-[#5F1018] disabled:opacity-55 border border-[#C59B27]/65 text-xs font-medium text-[#FBF7F0] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {isSyncingSheets ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F3DF99]" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#F3DF99]" />
                )}
                <span>
                  {isSyncingSheets ? 'Syncing...' : 'Sync to Google Sheet'}
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-[#C59B27] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Lead ID, name, phone, or email..."
              className="w-full h-10 pl-9 pr-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] placeholder:text-[#5C4F47]/65 focus:outline-none focus:border-[#9E1B24]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              aria-label="Filter by pipeline stage"
              className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
            >
              <option value="">All 6 Pipeline Stages</option>
              {LEAD_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              aria-label="Filter by lead source"
              className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
            >
              <option value="">All Sources</option>
              {LEAD_SOURCES.map((src: LeadSource) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              aria-label="Filter by assigned team member"
              className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
            >
              <option value="">Assigned To: Everyone</option>
              {assigneeOptions.map((member) => (
                <option key={member} value={member}>
                  {member}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#C59B27]/20">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOverdueOnly((prev) => !prev)}
              aria-pressed={overdueOnly}
              className={`px-3 py-1.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                overdueOnly
                  ? 'bg-rose-700 border-rose-700 text-white'
                  : overdueCount > 0
                    ? 'bg-rose-50 border-rose-300 text-rose-800 hover:bg-rose-100'
                    : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#5C4F47] hover:border-[#9E1B24]'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Overdue Follow-ups ({overdueCount})</span>
            </button>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStageFilter('');
                setSourceFilter('');
                setAssigneeFilter('');
                setOverdueOnly(false);
              }}
              className="text-xs text-[#9E1B24] hover:text-[#1E1614] underline cursor-pointer"
            >
              Clear all filters
            </button>
          )}
        </div>
      </div>

      {/* VIEW 1: TABLE VIEW */}
      {viewMode === 'table' &&
        (isFetchingCloud ? (
          <AdminTableSkeleton
            columns={[
              { label: 'Couple & Contact' },
              { label: 'Source & Interest' },
              { label: 'Assigned To' },
              { label: 'Destination & Date' },
              { label: 'Est. Value' },
              { label: 'Next Follow-Up' },
              { label: 'Pipeline Stage' },
              { label: 'Details', align: 'right' },
            ]}
            rows={6}
            minWidthClass="min-w-[1040px]"
            headerRowClassName="bg-[#F3EBE0]/80 border-b border-[#C59B27]/30 text-[11px] uppercase tracking-[0.1em] text-[#5C4F47]"
            label="Loading CRM lead pipeline table"
          />
        ) : (
          <div className="bg-[#FFFDF9] border border-[#C59B27]/35 overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left border-collapse">
              <thead>
                <tr className="bg-[#F3EBE0]/80 border-b border-[#C59B27]/30 text-[11px] uppercase tracking-[0.1em] text-[#5C4F47]">
                  <th className="py-3.5 px-4 font-medium">Couple &amp; Contact</th>
                  <th className="py-3.5 px-4 font-medium">Source &amp; Interest</th>
                  <th className="py-3.5 px-4 font-medium">Assigned To</th>
                  <th className="py-3.5 px-4 font-medium">Destination &amp; Date</th>
                  <th className="py-3.5 px-4 font-medium">Est. Value</th>
                  <th className="py-3.5 px-4 font-medium">Next Follow-Up</th>
                  <th className="py-3.5 px-4 font-medium">Pipeline Stage</th>
                  <th className="py-3.5 px-4 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C59B27]/20 text-xs">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-12 text-center text-[#5C4F47]"
                  >
                    No leads match your current filters.
                  </td>
                </tr>
              ) : (
                paginatedLeads.map((lead) => {
                  const urgency = getLeadFollowUpUrgency(lead, todayIST);
                  const owner = lead.assignedTo?.trim() || 'Unassigned';
                  return (
                    <tr
                      key={lead.id}
                      className={`transition-colors ${
                        urgency === 'overdue'
                          ? 'bg-rose-50/75 hover:bg-rose-50'
                          : 'hover:bg-[#FBF7F0]/90'
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => onSelectLead(lead.id)}
                          className="text-left group cursor-pointer"
                        >
                          <p className="font-medium text-sm text-[#1E1614] group-hover:text-[#9E1B24] transition-colors">
                            {lead.coupleName}
                          </p>
                          <p className="text-[11px] text-[#5C4F47] tabular-nums">
                            {lead.phone} · {lead.email}
                          </p>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 max-w-[210px]">
                        <span className="inline-block px-2 py-0.5 border border-[#C59B27]/40 bg-[#F3EBE0]/75 text-[10px] font-medium text-[#1E1614] mb-1">
                          {lead.source}
                        </span>
                        <p className="text-xs text-[#5C4F47] truncate">
                          {lead.interestedIn}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={owner}
                          aria-label={`Assign lead ${lead.coupleName}`}
                          onChange={(e) => {
                            const nextOwner = e.target.value;
                            updateLeadDetails(lead.id, { assignedTo: nextOwner });
                            onNotify(`Assigned ${lead.coupleName} → ${nextOwner}.`);
                          }}
                          className="h-8 px-2 bg-[#FBF7F0] border border-[#C59B27]/40 text-[11px] text-[#1E1614] focus:outline-none focus:border-[#9E1B24] cursor-pointer max-w-[135px]"
                        >
                          {assigneeOptions.map((member) => (
                            <option key={member} value={member}>
                              {member}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-[#1E1614] font-medium">
                          {lead.location}
                        </p>
                        <p className="text-[11px] text-[#5C4F47] tabular-nums">
                          {lead.eventDate} · {lead.guestCount}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 tabular-nums">
                        <p className="font-medium text-[#9E1B24]">
                          {formatLakhsOrCrores(estimateLeadLakhs(lead))}
                        </p>
                        <p className="text-[10px] text-[#5C4F47]">
                          {lead.budgetRange}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 tabular-nums">
                        <div className="space-y-1">
                          <input
                            type="date"
                            value={lead.nextFollowUpDate || ''}
                            aria-label={`Next follow-up date for ${lead.coupleName}`}
                            onChange={(e) => {
                              updateLeadDetails(lead.id, {
                                nextFollowUpDate: e.target.value || undefined,
                              });
                              onNotify(
                                e.target.value
                                  ? `Follow-up set to ${formatDateShort(e.target.value)}.`
                                  : 'Cleared follow-up reminder date.'
                              );
                            }}
                            className="h-8 px-2 bg-[#FFFDF9] border border-[#C59B27]/40 text-[11px] text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                          />
                          {urgency === 'overdue' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 border border-rose-300 text-[10px] font-semibold text-rose-800">
                              Overdue
                            </span>
                          )}
                          {urgency === 'due-today' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-[10px] font-semibold text-amber-800">
                              Due Today
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={lead.status}
                          aria-label={`Change stage for ${lead.coupleName}`}
                          onChange={(e) =>
                            handleStageChange(lead, e.target.value as LeadStatus)
                          }
                          className={`h-8 px-2.5 text-[11px] border focus:outline-none cursor-pointer ${STAGE_STYLES[lead.status]}`}
                        >
                          {LEAD_STAGES.map((stage) => (
                            <option
                              key={stage}
                              value={stage}
                              className="bg-[#FFFDF9] text-[#1E1614]"
                            >
                              {stage}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openWhatsAppModal(lead)}
                            title={`Send WhatsApp to ${lead.coupleName}`}
                            className="px-2.5 py-1.5 border border-[#C59B27]/50 bg-[#FFFDF9] hover:border-[#9E1B24] hover:text-[#9E1B24] text-[11px] font-medium text-[#1E1614] inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <MessageCircle className="w-3 h-3 text-[#C59B27]" />
                            <span>Send WhatsApp</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectLead(lead.id)}
                            className="px-3 py-1.5 border border-[#C59B27]/45 bg-[#FBF7F0] hover:border-[#9E1B24] hover:text-[#9E1B24] text-[11px] font-medium text-[#1E1614] transition-colors cursor-pointer"
                          >
                            Inspect
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          <Pagination
            currentPage={currentPage}
            totalItems={filteredLeads.length}
            itemsPerPage={ADMIN_ITEMS_PER_PAGE}
            onPageChange={setCurrentPage}
            itemLabel="Leads"
            compact
          />
        </div>
        ))}

      {/* VIEW 2: KANBAN PIPELINE VIEW */}
      {viewMode === 'kanban' &&
        (isFetchingCloud ? (
          <AdminKanbanSkeleton stages={LEAD_STAGES} />
        ) : (
          <div className="overflow-x-auto pb-3">
            <div className="flex gap-4 min-w-max">
            {LEAD_STAGES.map((stage) => {
              const stageLeads = filteredLeads.filter(
                (l) => l.status === stage
              );
              const stageLakhs = stageLeads.reduce(
                (sum, l) => sum + estimateLeadLakhs(l),
                0
              );
              const stageIdx = LEAD_STAGES.indexOf(stage);

              return (
                <div
                  key={stage}
                  className="w-[290px] sm:w-[305px] shrink-0 bg-[#F3EBE0]/65 border border-[#C59B27]/35 flex flex-col max-h-[680px]"
                >
                  {/* Column Header */}
                  <div className="p-3.5 border-b border-[#C59B27]/30 bg-[#FFFDF9] space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-lg text-[#1E1614] font-medium">
                        {stage}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[11px] border tabular-nums ${STAGE_STYLES[stage]}`}
                      >
                        {stageLeads.length}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C4F47] tabular-nums">
                      Column Value:{' '}
                      <span className="font-medium text-[#1E1614]">
                        {stageLakhs > 0 ? formatLakhsOrCrores(stageLakhs) : '₹0'}
                      </span>
                    </p>
                  </div>

                  {/* Column Cards */}
                  <div className="p-3 space-y-3 overflow-y-auto flex-1">
                    {stageLeads.length === 0 ? (
                      <div className="py-10 px-3 text-center border border-dashed border-[#C59B27]/35 text-[11px] text-[#5C4F47]">
                        No leads in {stage}
                      </div>
                    ) : (
                      stageLeads.map((lead) => {
                        const urgency = getLeadFollowUpUrgency(lead, todayIST);
                        const owner = lead.assignedTo?.trim() || 'Unassigned';
                        return (
                        <div
                          key={lead.id}
                          className={`p-3.5 space-y-2.5 border transition-colors ${
                            urgency === 'overdue'
                              ? 'bg-rose-50/75 border-rose-300 hover:border-[#9E1B24]'
                              : 'bg-[#FFFDF9] border-[#C59B27]/35 hover:border-[#9E1B24]/60'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectLead(lead.id)}
                            className="w-full text-left space-y-1.5 cursor-pointer group"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-medium text-sm text-[#1E1614] group-hover:text-[#9E1B24] leading-snug">
                                {lead.coupleName}
                              </p>
                              <span className="text-xs font-semibold text-[#9E1B24] tabular-nums shrink-0">
                                {formatLakhsOrCrores(estimateLeadLakhs(lead))}
                              </span>
                            </div>

                            <div className="flex items-center flex-wrap gap-1.5">
                              <span className="px-1.5 py-0.5 bg-[#F3EBE0] border border-[#C59B27]/30 text-[10px] text-[#1E1614]">
                                {lead.source}
                              </span>
                              <span className="px-1.5 py-0.5 bg-[#FBF7F0] border border-[#C59B27]/35 text-[10px] text-[#5C4F47] inline-flex items-center gap-1">
                                <UserCheck className="w-2.5 h-2.5 text-[#C59B27]" />
                                {owner}
                              </span>
                              {urgency === 'overdue' && (
                                <span className="px-1.5 py-0.5 rounded-full bg-rose-100 border border-rose-300 text-[10px] font-semibold text-rose-800">
                                  Overdue
                                </span>
                              )}
                              {urgency === 'due-today' && (
                                <span className="px-1.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-[10px] font-semibold text-amber-800">
                                  Due Today
                                </span>
                              )}
                                {lead.budgetBreakdown &&
                                  lead.budgetBreakdown.length > 0 && (
                                    <span className="px-1.5 py-0.5 bg-[#9E1B24]/10 text-[10px] text-[#9E1B24]">
                                      Budget Breakdown
                                    </span>
                                  )}
                                {(lead.source === 'Wedding Quiz' ||
                                  lead.quizResponses) && (
                                  <span className="px-1.5 py-0.5 bg-[#C59B27]/20 text-[10px] text-[#1E1614] font-medium">
                                    Quiz Responses
                                  </span>
                                )}
                              </div>

                            <p className="text-[11px] text-[#5C4F47] truncate">
                              {lead.location} · {lead.eventDate}
                            </p>
                            <p className="text-[11px] text-[#5C4F47] line-clamp-1">
                              {lead.interestedIn}
                            </p>

                            {lead.nextFollowUpDate && (
                              <p
                                className={`text-[10px] inline-flex items-center gap-1 pt-0.5 tabular-nums ${
                                  urgency === 'overdue'
                                    ? 'text-rose-700 font-semibold'
                                    : urgency === 'due-today'
                                      ? 'text-amber-700 font-semibold'
                                      : 'text-[#9E1B24]'
                                }`}
                              >
                                <Calendar className="w-3 h-3" />
                                <span>
                                  Follow-up:{' '}
                                  {formatDateShort(lead.nextFollowUpDate)}
                                </span>
                              </p>
                            )}
                          </button>

                          {/* Quick Stage Controls */}
                          <div className="pt-2.5 border-t border-[#C59B27]/20 space-y-2">
                            <div className="flex items-center gap-1.5 w-full min-w-0">
                              <button
                                type="button"
                                disabled={stageIdx === 0}
                                onClick={() => stepStage(lead, -1)}
                                title="Move to previous stage"
                                className="h-8 w-8 shrink-0 inline-flex items-center justify-center border border-[#C59B27]/35 bg-[#FBF7F0] hover:border-[#9E1B24] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed rounded-lg"
                              >
                                <ChevronLeft className="w-3.5 h-3.5 text-[#1E1614]" />
                              </button>

                              <select
                                value={lead.status}
                                aria-label={`Move ${lead.coupleName}`}
                                onChange={(e) =>
                                  handleStageChange(
                                    lead,
                                    e.target.value as LeadStatus
                                  )
                                }
                                className="flex-1 min-w-0 w-full h-8 px-2 bg-[#FBF7F0] border border-[#C59B27]/35 text-[11px] text-[#1E1614] focus:outline-none focus:border-[#9E1B24] cursor-pointer rounded-lg"
                              >
                                {LEAD_STAGES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>

                              <button
                                type="button"
                                disabled={stageIdx === LEAD_STAGES.length - 1}
                                onClick={() => stepStage(lead, 1)}
                                title="Advance to next stage"
                                className="h-8 w-8 shrink-0 inline-flex items-center justify-center border border-[#C59B27]/35 bg-[#FBF7F0] hover:border-[#9E1B24] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed rounded-lg"
                              >
                                <ChevronRight className="w-3.5 h-3.5 text-[#1E1614]" />
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => openWhatsAppModal(lead)}
                                title={`Send WhatsApp to ${lead.coupleName}`}
                                className="h-8 px-2 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[#FBF7F0] border border-[#C59B27]/40 hover:border-[#9E1B24] text-[#1E1614] hover:text-[#9E1B24] cursor-pointer rounded-lg transition-colors"
                              >
                                <MessageCircle className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                                <span className="truncate">WhatsApp</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onSelectLead(lead.id)}
                                className="h-8 px-2 inline-flex items-center justify-center text-[11px] font-medium bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] cursor-pointer rounded-lg transition-colors"
                              >
                                Open
                              </button>
                            </div>
                          </div>
                        </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        ))}

      {/* LEAD DETAIL SLIDE-OVER DRAWER */}
      <AnimatePresence>
        {selectedLead && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => onSelectLead(null)}
            className="fixed inset-0 z-[65] bg-[#1E1614]/45 backdrop-blur-sm flex justify-end"
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl h-full bg-[#FFFDF9] border-l border-[#C59B27]/45 overflow-y-auto p-6 sm:p-8 flex flex-col justify-between gap-8"
            >
              <div className="space-y-6">
                {/* Drawer Header */}
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#C59B27]/30">
                  <div className="space-y-1.5">
                    <div className="flex items-center flex-wrap gap-2">
                      <span className="px-2.5 py-0.5 border border-[#C59B27]/45 bg-[#F3EBE0] text-[11px] font-medium text-[#1E1614]">
                        {selectedLead.source} Lead
                      </span>
                      <span className="text-[11px] text-[#5C4F47] tabular-nums">
                        Received {formatDateShort(selectedLead.createdAt)}
                      </span>
                    </div>
                    <h3 className="font-serif text-3xl sm:text-4xl text-[#1E1614]">
                      {selectedLead.coupleName}
                    </h3>
                    <p className="text-xs text-[#9E1B24] font-medium">
                      {selectedLead.interestedIn}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openWhatsAppModal(selectedLead)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#C59B27]/65 bg-[#FBF7F0] hover:border-[#9E1B24] hover:text-[#9E1B24] text-xs font-medium text-[#1E1614] transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#C59B27]" />
                      <span>Send WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectLead(null)}
                      aria-label="Close lead details"
                      className="p-1.5 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Quick Pipeline Stage, Ownership & Follow-Up Controls */}
                <div className="space-y-4 bg-[#F3EBE0]/70 border border-[#C59B27]/35 p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                        Pipeline Stage
                      </label>
                      <select
                        value={selectedLead.status}
                        onChange={(e) =>
                          handleStageChange(
                            selectedLead,
                            e.target.value as LeadStatus
                          )
                        }
                        className="w-full h-9 px-2.5 bg-[#FFFDF9] border border-[#C59B27]/50 text-xs font-medium text-[#1E1614] focus:outline-none focus:border-[#9E1B24] cursor-pointer"
                      >
                        {LEAD_STAGES.map((stage) => (
                          <option key={stage} value={stage}>
                            {stage}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                        Assigned To
                      </label>
                      <select
                        value={selectedLead.assignedTo?.trim() || 'Unassigned'}
                        onChange={(e) => {
                          const nextOwner = e.target.value;
                          updateLeadDetails(selectedLead.id, {
                            assignedTo: nextOwner,
                          });
                          onNotify(
                            `Assigned ${selectedLead.coupleName} → ${nextOwner}.`
                          );
                        }}
                        className="w-full h-9 px-2.5 bg-[#FFFDF9] border border-[#C59B27]/50 text-xs font-medium text-[#1E1614] focus:outline-none focus:border-[#9E1B24] cursor-pointer"
                      >
                        {assigneeOptions.map((member) => (
                          <option key={member} value={member}>
                            {member}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <label className="block text-[11px] font-medium text-[#5C4F47]">
                          Next Follow-Up Date
                        </label>
                        {getLeadFollowUpUrgency(selectedLead, todayIST) ===
                          'overdue' && (
                          <span className="px-1.5 py-0.5 rounded-full bg-rose-100 border border-rose-300 text-[9px] font-semibold text-rose-800">
                            Overdue
                          </span>
                        )}
                        {getLeadFollowUpUrgency(selectedLead, todayIST) ===
                          'due-today' && (
                          <span className="px-1.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-[9px] font-semibold text-amber-800">
                            Due Today
                          </span>
                        )}
                      </div>
                      <input
                        type="date"
                        value={selectedLead.nextFollowUpDate || ''}
                        onChange={(e) => {
                          updateLeadDetails(selectedLead.id, {
                            nextFollowUpDate: e.target.value || undefined,
                          });
                          onNotify('Updated next follow-up reminder date.');
                        }}
                        className="w-full h-9 px-2.5 bg-[#FFFDF9] border border-[#C59B27]/50 text-xs text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                        Est. Deal Value (₹ Lakhs)
                      </label>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={estimateLeadLakhs(selectedLead)}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (Number.isFinite(val) && val > 0) {
                            updateLeadDetails(selectedLead.id, {
                              estimatedValueLakhs: val,
                            });
                          }
                        }}
                        className="w-full h-9 px-2.5 bg-[#FFFDF9] border border-[#C59B27]/50 text-xs text-[#9E1B24] font-medium tabular-nums focus:outline-none focus:border-[#9E1B24]"
                      />
                    </div>
                  </div>

                  {/* Custom Team Member Assignment */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#C59B27]/25">
                    <span className="text-[11px] text-[#5C4F47] font-medium">
                      Custom Assignee:
                    </span>
                    <input
                      type="text"
                      value={customAssigneeDraft}
                      onChange={(e) => setCustomAssigneeDraft(e.target.value)}
                      placeholder="Type team member name..."
                      className="flex-1 min-w-[160px] h-8 px-2.5 bg-[#FFFDF9] border border-[#C59B27]/45 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                    />
                    <button
                      type="button"
                      disabled={!customAssigneeDraft.trim()}
                      onClick={() => {
                        const custom = customAssigneeDraft.trim();
                        if (!custom) return;
                        updateLeadDetails(selectedLead.id, {
                          assignedTo: custom,
                        });
                        setCustomAssigneeDraft('');
                        onNotify(`Assigned ${selectedLead.coupleName} → ${custom}.`);
                      }}
                      className="h-8 px-3 bg-[#7A1620] hover:bg-[#5F1018] disabled:opacity-45 text-[#FBF7F0] text-[11px] font-medium cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      Save Assignee
                    </button>
                  </div>
                </div>

                {/* Client Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div className="p-3.5 bg-[#FBF7F0] border border-[#C59B27]/30 flex items-center gap-3">
                    <Phone className="w-4 h-4 text-[#C59B27] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-[#5C4F47]">
                        Phone / WhatsApp
                      </p>
                      <p className="font-medium text-[#1E1614] tabular-nums truncate">
                        {selectedLead.phone || 'Not provided'}
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 bg-[#FBF7F0] border border-[#C59B27]/30 flex items-center gap-3">
                    <Mail className="w-4 h-4 text-[#C59B27] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-[#5C4F47]">
                        Email Address
                      </p>
                      <p className="font-medium text-[#1E1614] truncate">
                        {selectedLead.email || 'Not provided'}
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 bg-[#FBF7F0] border border-[#C59B27]/30 flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-[#C59B27] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-[#5C4F47]">
                        Destination &amp; Date
                      </p>
                      <p className="font-medium text-[#1E1614] truncate">
                        {selectedLead.location} · {selectedLead.eventDate}
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 bg-[#FBF7F0] border border-[#C59B27]/30 flex items-center gap-3">
                    <Users className="w-4 h-4 text-[#C59B27] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-[#5C4F47]">
                        Guest Count &amp; Theme
                      </p>
                      <p className="font-medium text-[#1E1614] truncate">
                        {selectedLead.guestCount} · {selectedLead.theme}
                      </p>
                    </div>
                  </div>

                  <div className="sm:col-span-2 p-3.5 bg-[#FBF7F0] border border-[#C59B27]/30 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <IndianRupee className="w-4 h-4 text-[#9E1B24] shrink-0" />
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#5C4F47]">
                          Stated Budget Tier
                        </p>
                        <p className="font-medium text-[#1E1614] tabular-nums">
                          {selectedLead.budgetRange}
                        </p>
                      </div>
                    </div>
                    <span className="font-serif text-2xl text-[#9E1B24] tabular-nums">
                      {formatLakhsOrCrores(estimateLeadLakhs(selectedLead))}
                    </span>
                  </div>
                </div>

                {/* Budget Calculator Category Breakdown (if present) */}
                {selectedLead.budgetBreakdown &&
                  selectedLead.budgetBreakdown.length > 0 && (
                    <div className="bg-[#F3EBE0]/75 border border-[#C59B27]/40 p-5 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-[#9E1B24]" />
                          <h4 className="font-serif text-xl text-[#1E1614]">
                            Budget Calculator Allocation Breakdown
                          </h4>
                        </div>
                        <span className="text-xs font-medium text-[#9E1B24] tabular-nums">
                          {formatLakhsOrCrores(estimateLeadLakhs(selectedLead))}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {selectedLead.budgetBreakdown.map((item) => (
                          <div key={item.label} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[#1E1614] font-medium">
                                {item.label}
                              </span>
                              <span className="text-[#5C4F47] tabular-nums">
                                {item.sharePercent}% ·{' '}
                                <span className="text-[#1E1614] font-medium">
                                  {formatLakhsOrCrores(item.amountLakhs)}
                                </span>
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-[#FFFDF9] border border-[#C59B27]/25 overflow-hidden">
                              <div
                                className="h-full bg-[#9E1B24]"
                                style={{
                                  width: `${Math.min(100, Math.max(4, item.sharePercent))}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Dedicated Quiz Responses Breakdown (for Wedding Quiz leads) */}
                {(selectedLead.source === 'Wedding Quiz' ||
                  selectedLead.quizResponses) && (
                  <div className="bg-[#F3EBE0]/80 border border-[#C59B27]/45 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#C59B27]/30">
                      <div className="flex items-center gap-2">
                        <ClipboardList className="w-4 h-4 text-[#9E1B24]" />
                        <h4 className="font-serif text-xl text-[#1E1614]">
                          Quiz Responses
                        </h4>
                      </div>
                      {selectedLead.quizResponses?.personaTitle && (
                        <span className="text-xs font-medium text-[#9E1B24]">
                          {selectedLead.quizResponses.personaTitle}
                        </span>
                      )}
                    </div>

                    {selectedLead.quizResponses ? (
                      <div className="space-y-4 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="p-3 bg-[#FFFDF9] border border-[#C59B27]/30 space-y-1">
                            <p className="text-[10px] uppercase tracking-wider text-[#5C4F47]">
                              Event Types Selected
                            </p>
                            <p className="font-medium text-[#1E1614] leading-relaxed">
                              {selectedLead.quizResponses.eventTypes.join(
                                ' · '
                              )}
                            </p>
                          </div>

                          <div className="p-3 bg-[#FFFDF9] border border-[#C59B27]/30 space-y-1">
                            <p className="text-[10px] uppercase tracking-wider text-[#5C4F47]">
                              Aesthetic Theme
                            </p>
                            <p className="font-medium text-[#1E1614]">
                              {selectedLead.quizResponses.theme}
                            </p>
                          </div>

                          <div className="p-3 bg-[#FFFDF9] border border-[#C59B27]/30 space-y-1">
                            <p className="text-[10px] uppercase tracking-wider text-[#5C4F47]">
                              Venue Style &amp; Destination
                            </p>
                            <p className="font-medium text-[#1E1614]">
                              {selectedLead.quizResponses.venueCategory} ·{' '}
                              {selectedLead.quizResponses.location}
                            </p>
                          </div>

                          <div className="p-3 bg-[#FFFDF9] border border-[#C59B27]/30 space-y-1">
                            <p className="text-[10px] uppercase tracking-wider text-[#5C4F47]">
                              Scale &amp; Budget Comfort
                            </p>
                            <p className="font-medium text-[#1E1614] tabular-nums">
                              {selectedLead.quizResponses.guestCount} Guests ·{' '}
                              {selectedLead.quizResponses.budgetTier}
                            </p>
                          </div>
                        </div>

                        <div className="p-3.5 bg-[#FFFDF9] border border-[#C59B27]/30 space-y-2">
                          <p className="text-[10px] uppercase tracking-wider text-[#5C4F47]">
                            Selected Services Checklist (
                            {selectedLead.quizResponses.servicesNeeded.length})
                          </p>
                          <p className="text-xs text-[#1E1614] leading-relaxed">
                            {selectedLead.quizResponses.servicesNeeded.join(
                              '  ·  '
                            )}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-[#5C4F47]">
                        Quiz summary logged in inquiry brief below.
                      </p>
                    )}
                  </div>
                )}

                {/* Inquiry Brief / Client Message */}
                <div className="space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium">
                    Client Inquiry Brief
                  </p>
                  <div className="p-4 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] leading-relaxed">
                    {selectedLead.message || 'No additional brief provided.'}
                  </div>
                </div>

                {/* Internal Follow-Up Notes */}
                <div className="space-y-4 pt-2 border-t border-[#C59B27]/25">
                  <div className="flex items-center justify-between">
                    <h4 className="font-serif text-2xl text-[#1E1614]">
                      Internal Follow-Up Notes
                    </h4>
                    <span className="text-xs text-[#5C4F47] tabular-nums">
                      {selectedLead.notes?.length || 0} notes
                    </span>
                  </div>

                  <form onSubmit={handleAddNote} className="space-y-2.5">
                    <textarea
                      rows={2}
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                      placeholder="Log call summary, venue recce notes, or next proposal step..."
                      className="w-full p-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] placeholder:text-[#5C4F47]/65 focus:outline-none focus:border-[#9E1B24]"
                    />
                    <button
                      type="submit"
                      disabled={!newNoteText.trim()}
                      className="px-4 py-2 bg-[#9E1B24] hover:bg-[#82151D] disabled:opacity-45 text-[#FFFDF9] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" />
                      <span>Add Timestamped Note</span>
                    </button>
                  </form>

                  <div className="space-y-2.5">
                    {!selectedLead.notes || selectedLead.notes.length === 0 ? (
                      <p className="text-xs text-[#5C4F47] italic">
                        No internal follow-up notes logged yet.
                      </p>
                    ) : (
                      selectedLead.notes.map((note) => (
                        <div
                          key={note.id}
                          className="p-3.5 bg-[#FBF7F0] border border-[#C59B27]/30 flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <p className="text-xs text-[#1E1614] leading-relaxed">
                              {note.text}
                            </p>
                            <p className="text-[10px] text-[#5C4F47] tabular-nums">
                              {formatDateTime(note.createdAt)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              deleteLeadNote(selectedLead.id, note.id);
                              onNotify('Deleted follow-up note.');
                            }}
                            aria-label="Delete note"
                            className="p-1 text-[#5C4F47] hover:text-[#9E1B24] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Drawer Footer: Delete Lead */}
              <div className="pt-5 border-t border-[#C59B27]/30 flex items-center justify-between gap-3">
                {canDelete ? (
                  <button
                    type="button"
                    onClick={() => setPendingDeleteLead(selectedLead)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#9E1B24]/45 text-xs font-medium text-[#9E1B24] hover:bg-[#9E1B24] hover:text-[#FFFDF9] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Lead</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-[#5C4F47]">
                    Delete locked by Admin policy
                  </span>
                )}
                <div className="flex items-center gap-2">
                  {onConvertLeadToClientPortal &&
                    (selectedLead.status === 'Booked' ||
                      /closed|won/i.test(selectedLead.status)) && (
                      <button
                        type="button"
                        onClick={() => onConvertLeadToClientPortal(selectedLead)}
                        className="px-4 py-2.5 bg-[#7A1620] hover:bg-[#5F1018] border border-[#C59B27]/65 text-[#FBF7F0] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#F3DF99]" />
                        <span>Convert to Client Portal</span>
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() => onSelectLead(null)}
                    className="px-5 py-2.5 border border-[#C59B27]/50 bg-[#FBF7F0] text-xs font-medium text-[#1E1614] hover:border-[#9E1B24] cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1-Click WhatsApp Proposal & Follow-Up Modal */}
      <AnimatePresence>
        {whatsappModalLead && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setWhatsappModalLead(null)}
            className="fixed inset-0 z-[75] bg-[#1E1614]/55 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Send WhatsApp Proposal and Follow-Up"
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[#FFFDF9] border border-[#C59B27]/65 shadow-[0_24px_64px_-20px_rgba(30,22,20,0.45)] overflow-hidden"
            >
              {/* Modal Header */}
              <div className="px-6 py-4 bg-[#F3EBE0] border-b border-[#C59B27]/40 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium inline-flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5 text-[#C59B27]" />
                    <span>Concierge WhatsApp Outreach</span>
                  </p>
                  <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614] mt-0.5">
                    {whatsappModalLead.coupleName}
                  </h3>
                  <p className="text-xs text-[#5C4F47] mt-0.5 tabular-nums">
                    {whatsappModalLead.location} · {whatsappModalLead.eventDate} ·{' '}
                    {whatsappModalLead.budgetRange}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWhatsappModalLead(null)}
                  aria-label="Close WhatsApp composer"
                  className="p-1.5 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
                {/* Target Phone Input + Normalized Preview */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-7">
                    <label className="block text-[11px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium mb-1.5">
                      Client Phone / WhatsApp Number
                    </label>
                    <input
                      type="text"
                      value={waPhoneDraft}
                      onChange={(e) => setWaPhoneDraft(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24]"
                    />
                  </div>
                  <div className="sm:col-span-5 h-10 px-3 bg-[#F3EBE0]/75 border border-[#C59B27]/35 flex items-center justify-between text-xs">
                    <span className="text-[#5C4F47]">wa.me target:</span>
                    <span
                      className={`font-medium tabular-nums ${
                        isWaTargetValid ? 'text-[#1E1614]' : 'text-[#9E1B24]'
                      }`}
                    >
                      {isWaTargetValid
                        ? `+${normalizedWaTarget}`
                        : 'Enter 10+ digits'}
                    </span>
                  </div>
                </div>

                {/* 4 Luxury Template Buttons */}
                <div className="space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium">
                    Select Personalized Proposal / Follow-Up Template
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {WHATSAPP_CRM_TEMPLATES.map((tpl) => {
                      const active = selectedTemplateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleSelectWhatsAppTemplate(tpl.id)}
                          className={`px-3.5 py-2.5 text-left text-xs border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#9E1B24] bg-[#9E1B24]/10 text-[#9E1B24] font-medium'
                              : 'border-[#C59B27]/40 bg-[#FBF7F0] text-[#1E1614] hover:border-[#C59B27]'
                          }`}
                        >
                          {tpl.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Editable Message Textarea */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="wa-message-draft"
                      className="text-[11px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium"
                    >
                      Personalized Message (Editable)
                    </label>
                    <span className="text-[11px] text-[#5C4F47] tabular-nums">
                      {waMessageDraft.length} chars
                    </span>
                  </div>
                  <textarea
                    id="wa-message-draft"
                    rows={7}
                    value={waMessageDraft}
                    onChange={(e) => setWaMessageDraft(e.target.value)}
                    className="w-full p-3.5 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs sm:text-sm text-[#1E1614] leading-relaxed focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                {/* Optional Log Note Checkbox */}
                <label className="flex items-center gap-2.5 text-xs text-[#1E1614] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={logNoteOnSend}
                    onChange={(e) => setLogNoteOnSend(e.target.checked)}
                    className="w-4 h-4 accent-[#9E1B24] cursor-pointer"
                  />
                  <span>
                    Automatically log a timestamped WhatsApp outreach note in
                    this lead&apos;s CRM notes
                  </span>
                </label>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 bg-[#F3EBE0]/65 border-t border-[#C59B27]/35 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setWhatsappModalLead(null)}
                  className="px-4 py-2.5 border border-[#C59B27]/50 bg-[#FFFDF9] hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                {isWaTargetValid && waMessageDraft.trim() ? (
                  <a
                    href={buildWhatsAppUrl(waPhoneDraft, waMessageDraft)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      if (logNoteOnSend && whatsappModalLead) {
                        const tplLabel =
                          WHATSAPP_CRM_TEMPLATES.find(
                            (t) => t.id === selectedTemplateId
                          )?.label || 'Custom Message';
                        addLeadNote(
                          whatsappModalLead.id,
                          `WhatsApp sent (${tplLabel}) to +${normalizedWaTarget}`
                        );
                      }
                      onNotify(
                        `Opened WhatsApp conversation for ${whatsappModalLead?.coupleName}.`
                      );
                      setWhatsappModalLead(null);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 text-[#F3DF99]" />
                    <span>Send on WhatsApp</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#9E1B24]/45 text-[#FFFDF9] text-xs font-medium tracking-wide cursor-not-allowed"
                  >
                    <MessageCircle className="w-4 h-4 text-[#F3DF99]" />
                    <span>Enter Valid Number &amp; Message</span>
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Lead Confirmation */}
      <ConfirmDialog
        open={Boolean(pendingDeleteLead)}
        title="Delete CRM Lead?"
        description={`Permanently remove "${pendingDeleteLead?.coupleName ?? ''}" and all associated follow-up notes from your CRM pipeline?`}
        confirmLabel="Delete Lead"
        onCancel={() => setPendingDeleteLead(null)}
        onConfirm={() => {
          if (pendingDeleteLead) {
            deleteLead(pendingDeleteLead.id);
            if (selectedLeadId === pendingDeleteLead.id) {
              onSelectLead(null);
            }
            onNotify(`Deleted CRM lead for ${pendingDeleteLead.coupleName}.`);
          }
          setPendingDeleteLead(null);
        }}
      />
    </div>
  );
}
