'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  History,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  AdminAuditLogEntry,
  fetchAdminAuditLogs,
  pruneAdminAuditLogs,
} from '@/lib/auditLog';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';

type EntityFilter = 'All' | 'Venue' | 'Vendor' | 'Partner' | 'Lead' | 'Team';

const ENTITY_FILTERS: EntityFilter[] = [
  'All',
  'Venue',
  'Vendor',
  'Partner',
  'Lead',
  'Team',
];

const LOGS_PER_PAGE = 25;

interface ActivityLogTabProps {
  isFounder?: boolean;
  onNotify?: (msg: string) => void;
}

function formatISTTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return `${date.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })} IST`;
  } catch {
    return date.toISOString();
  }
}

function getActionBadgeStyle(action: string): string {
  switch (action) {
    case 'APPROVE_PARTNER':
    case 'CREATE_LISTING':
    case 'CREATE_TEAM_MEMBER':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'DELETE_LISTING':
    case 'REJECT_PARTNER':
    case 'DEACTIVATE_TEAM_MEMBER':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 'UPDATE_LISTING':
    case 'UNPUBLISH_LISTING':
    case 'UPDATE_LEAD_STATUS':
    case 'UPDATE_LEAD_NOTE':
    case 'UPDATE_TEAM_MEMBER':
    case 'RESET_PASSWORD':
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

function formatActionLabel(action: string): string {
  return action.replace(/_/g, ' ');
}

function stringifyCompact(val: unknown): string {
  if (val === undefined || val === null || val === '') return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>);
    if (entries.length === 0) return '';
    return entries.map(([k, v]) => `${k}: ${String(v)}`).join(', ');
  }
  return '';
}

function buildChangeSummary(log: AdminAuditLogEntry): {
  headline: string;
  beforeText: string;
  afterText: string;
} {
  const d = log.details || {};
  const rawSummary =
    typeof d.summary === 'string' && d.summary.trim() ? d.summary.trim() : '';
  const beforeText = stringifyCompact(d.before);
  const afterText = stringifyCompact(d.after);

  if (rawSummary) {
    return {
      headline: `${log.staff_name} · ${rawSummary}`,
      beforeText,
      afterText,
    };
  }

  if (beforeText || afterText) {
    return {
      headline: `${log.staff_name} updated ${log.entity_type}: ${beforeText || '—'} → ${afterText || '—'}`,
      beforeText,
      afterText,
    };
  }

  return {
    headline: `${log.staff_name} performed ${formatActionLabel(log.action).toLowerCase()}`,
    beforeText: '',
    afterText: '',
  };
}

export function ActivityLogTab({
  isFounder = false,
  onNotify,
}: ActivityLogTabProps) {
  const [logs, setLogs] = useState<AdminAuditLogEntry[]>([]);
  const [tableMissing, setTableMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [entityFilter, setEntityFilter] = useState<EntityFilter>('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pruning, setPruning] = useState(false);
  const [confirmPruneOpen, setConfirmPruneOpen] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminAuditLogs(500);
      setLogs(res.logs);
      setTableMissing(res.tableMissing);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const filteredLogs = useMemo(() => {
    if (entityFilter === 'All') return logs;
    return logs.filter(
      (log) => log.entity_type.toLowerCase() === entityFilter.toLowerCase()
    );
  }, [logs, entityFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / LOGS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * LOGS_PER_PAGE;
  const paginatedLogs = filteredLogs.slice(
    pageStart,
    pageStart + LOGS_PER_PAGE
  );

  const handlePruneLogs = async () => {
    setConfirmPruneOpen(false);
    setPruning(true);
    try {
      const res = await pruneAdminAuditLogs(90);
      if (!res.ok) {
        onNotify?.(res.error || 'Could not prune older logs.');
        return;
      }
      onNotify?.('Pruned activity logs older than 90 days.');
      setCurrentPage(1);
      await loadLogs();
    } finally {
      setPruning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#C59B27]/30">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#9E1B24] uppercase font-medium">
            Read-Only Audit Trail · Authenticated Attribution
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614] mt-1">
            Admin Activity Log
          </h2>
          <p className="text-xs text-[#5C4F47] mt-1 tabular-nums">
            Showing {filteredLogs.length === 0 ? 0 : pageStart + 1}–
            {Math.min(pageStart + LOGS_PER_PAGE, filteredLogs.length)} of{' '}
            {filteredLogs.length} filtered events ({logs.length} fetched, max
            500).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {isFounder && !tableMissing && (
            <button
              type="button"
              disabled={pruning || loading}
              onClick={() => setConfirmPruneOpen(true)}
              className="px-3.5 py-2 bg-[#FFFDF9] border border-rose-300 hover:bg-rose-50 text-xs font-medium text-rose-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-55"
            >
              {pruning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
              <span>Prune Logs Older Than 90 Days</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void loadLogs()}
            disabled={loading}
            className="px-4 py-2 bg-[#FFFDF9] border border-[#C59B27]/55 hover:border-[#9E1B24] hover:text-[#9E1B24] text-xs font-medium text-[#1E1614] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-55"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9E1B24]" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5 text-[#C59B27]" />
            )}
            <span>Refresh Log</span>
          </button>
        </div>
      </div>

      {/* Entity Type Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {ENTITY_FILTERS.map((filter) => {
          const active = entityFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => {
                setEntityFilter(filter);
                setCurrentPage(1);
              }}
              aria-pressed={active}
              className={`px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                  : 'bg-[#FFFDF9] border-[#C59B27]/45 text-[#1E1614] hover:border-[#7A1620]'
              }`}
            >
              {filter}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-10 flex items-center justify-center gap-3">
          <Loader2 className="w-4 h-4 animate-spin text-[#9E1B24]" />
          <span className="text-xs text-[#5C4F47]">
            Loading recent admin activity...
          </span>
        </div>
      ) : tableMissing ? (
        <div className="bg-[#FFFDF9] border border-[#C59B27]/45 p-8 text-center space-y-2.5">
          <ShieldCheck className="w-8 h-8 text-[#C59B27] mx-auto" />
          <h3 className="font-serif text-2xl text-[#1E1614]">
            Audit Log Table Pending Setup
          </h3>
          <p className="text-xs text-[#5C4F47] max-w-lg mx-auto leading-relaxed">
            Run{' '}
            <code className="px-1.5 py-0.5 bg-[#F3EBE0] text-[#7A1620]">
              supabase/audit_logs.sql
            </code>{' '}
            in the Supabase SQL Editor to enable persistent audit tracking. All
            CMS and CRM actions continue operating normally.
          </p>
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="bg-[#FFFDF9] border border-dashed border-[#C59B27]/45 p-10 text-center space-y-2.5">
          <History className="w-8 h-8 text-[#C59B27] mx-auto" />
          <h3 className="font-serif text-2xl text-[#1E1614]">
            No Activity Recorded Yet
          </h3>
          <p className="text-xs text-[#5C4F47] max-w-md mx-auto">
            {entityFilter === 'All'
              ? 'Actions such as approving partners, editing venues/vendors, or updating CRM lead statuses and notes will appear here automatically.'
              : `No recent ${entityFilter} actions found in the latest 500 events.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-[#FFFDF9] border border-[#C59B27]/35 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="bg-[#F3EBE0] border-b border-[#C59B27]/35 text-[11px] uppercase tracking-[0.12em] text-[#7A1620]">
                  <th className="py-3 px-4 font-semibold">Timestamp (IST)</th>
                  <th className="py-3 px-4 font-semibold">Authenticated User</th>
                  <th className="py-3 px-4 font-semibold">Action</th>
                  <th className="py-3 px-4 font-semibold">Target Entity</th>
                  <th className="py-3 px-4 font-semibold">Change Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C59B27]/20 text-xs">
                {paginatedLogs.map((log) => {
                  const change = buildChangeSummary(log);
                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-[#FBF7F0]/70 transition-colors align-top"
                    >
                      <td className="py-3.5 px-4 text-[#5C4F47] whitespace-nowrap tabular-nums">
                        {formatISTTimestamp(log.created_at)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold text-[#1E1614]">
                            {log.staff_name}
                          </p>
                          <span className="px-1.5 py-0.5 bg-[#F3EBE0] border border-[#C59B27]/40 text-[9px] uppercase tracking-[0.08em] font-semibold text-[#7A1620]">
                            {log.staff_role}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5C4F47] mt-0.5">
                          {log.admin_email || '—'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 border text-[11px] font-medium rounded-full ${getActionBadgeStyle(
                            log.action
                          )}`}
                        >
                          {formatActionLabel(log.action)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[#1E1614]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 bg-[#F3EBE0] border border-[#C59B27]/35 text-[10px] uppercase tracking-[0.1em] text-[#7A1620] font-medium">
                            {log.entity_type}
                          </span>
                          <span className="font-medium">
                            {log.entity_name || '—'}
                          </span>
                        </div>
                        {log.entity_id ? (
                          <p className="text-[11px] text-[#5C4F47] font-mono mt-0.5">
                            ID: {log.entity_id.slice(0, 12)}
                            {log.entity_id.length > 12 ? '…' : ''}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3.5 px-4 text-[#1E1614] max-w-sm">
                        <p className="font-medium leading-snug">
                          {change.headline}
                        </p>
                        {(change.beforeText || change.afterText) && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                            {change.beforeText && (
                              <span className="px-2 py-0.5 rounded bg-rose-50/80 border border-rose-200/70 text-rose-800 line-through">
                                {change.beforeText}
                              </span>
                            )}
                            {change.beforeText && change.afterText && (
                              <span className="text-[#9E1B24] font-semibold">
                                →
                              </span>
                            )}
                            {change.afterText && (
                              <span className="px-2 py-0.5 rounded bg-emerald-50/80 border border-emerald-200/70 text-emerald-800 font-medium">
                                {change.afterText}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls (25 logs per page) */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 pt-1 text-xs">
              <p className="text-[#5C4F47] tabular-nums">
                Page {safePage} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-3 bg-[#FFFDF9] border border-[#C59B27]/45 hover:border-[#7A1620] disabled:opacity-40 text-[#1E1614] inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="h-8 px-3 bg-[#FFFDF9] border border-[#C59B27]/45 hover:border-[#7A1620] disabled:opacity-40 text-[#1E1614] inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmPruneOpen}
        title="Prune Activity Logs Older Than 90 Days?"
        description="Permanently delete audit log entries older than 90 days from Supabase to keep database storage lightweight. Recent 90-day logs remain intact."
        confirmLabel="Prune Old Logs"
        onCancel={() => setConfirmPruneOpen(false)}
        onConfirm={() => void handlePruneLogs()}
      />
    </div>
  );
}
