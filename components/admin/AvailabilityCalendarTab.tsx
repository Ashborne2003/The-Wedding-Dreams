'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export type AvailabilityEntryType =
  | 'blackout'
  | 'booked_wedding'
  | 'room_block'
  | 'consultation_slot';

export interface AvailabilityEntry {
  id: string;
  entry_date: string;
  end_date: string | null;
  entry_type: AvailabilityEntryType;
  title: string;
  venue_name: string | null;
  slot_time: string | null;
  notes: string | null;
  is_public_blocked: boolean;
  created_at: string;
}

const ENTRY_TYPE_META: Record<
  AvailabilityEntryType,
  {
    label: string;
    shortLabel: string;
    dotClass: string;
    badgeClass: string;
    markerBg: string;
  }
> = {
  blackout: {
    label: 'Blackout / Unavailable Date',
    shortLabel: 'Blackout',
    dotClass: 'bg-red-600',
    badgeClass: 'bg-red-50 border-red-200 text-red-800',
    markerBg: 'bg-red-600 text-white',
  },
  booked_wedding: {
    label: 'Booked Wedding / Event',
    shortLabel: 'Booked',
    dotClass: 'bg-[#C59B27]',
    badgeClass: 'bg-amber-50 border-[#C59B27]/60 text-[#7A5600]',
    markerBg: 'bg-[#C59B27] text-[#1E1614]',
  },
  room_block: {
    label: 'Venue Room-Block Hold',
    shortLabel: 'Room Block',
    dotClass: 'bg-[#7A1620]',
    badgeClass: 'bg-[#7A1620]/10 border-[#7A1620]/35 text-[#7A1620]',
    markerBg: 'bg-[#7A1620] text-[#FBF7F0]',
  },
  consultation_slot: {
    label: 'Open Consultation Slot',
    shortLabel: 'Consultation',
    dotClass: 'bg-emerald-600',
    badgeClass: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    markerBg: 'bg-emerald-600 text-white',
  },
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toIsoDate(year: number, monthIdx: number, day: number): string {
  const m = String(monthIdx + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function formatReadableDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function dateInEntry(iso: string, entry: AvailabilityEntry): boolean {
  const end = entry.end_date || entry.entry_date;
  return iso >= entry.entry_date && iso <= end;
}

interface AvailabilityCalendarTabProps {
  onNotify: (msg: string) => void;
}

export function AvailabilityCalendarTab({
  onNotify,
}: AvailabilityCalendarTabProps) {
  const [entries, setEntries] = useState<AvailabilityEntry[]>([]);
  const [tableMissing, setTableMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [viewYear, setViewYear] = useState<number>(() =>
    new Date().getFullYear()
  );
  const [viewMonth, setViewMonth] = useState<number>(() =>
    new Date().getMonth()
  );
  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);

  // Quick Add Entry Form state
  const [entryDate, setEntryDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [entryType, setEntryType] =
    useState<AvailabilityEntryType>('booked_wedding');
  const [title, setTitle] = useState('');
  const [venueName, setVenueName] = useState('');
  const [slotTime, setSlotTime] = useState('');
  const [notes, setNotes] = useState('');
  const [isPublicBlocked, setIsPublicBlocked] = useState(true);

  const getToken = useCallback(async () => {
    if (!supabase) return '';
    const res = await supabase.auth.getSession().catch(() => null);
    return res?.data?.session?.access_token ?? '';
  }, []);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/availability', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        cache: 'no-store',
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        entries?: AvailabilityEntry[];
        tableMissing?: boolean;
        error?: string;
      };
      if (json.tableMissing) {
        setTableMissing(true);
        setEntries([]);
        return;
      }
      if (!res.ok || !json.ok) {
        onNotify(json.error || 'Unable to load availability calendar.');
        return;
      }
      setTableMissing(false);
      setEntries(json.entries ?? []);
    } finally {
      setLoading(false);
    }
  }, [getToken, onNotify]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadEntries();
    });
  }, [loadEntries]);

  const monthLabel = useMemo(
    () =>
      new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
      }),
    [viewYear, viewMonth]
  );

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: ({ day: number; iso: string } | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toIsoDate(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const todayIso = useMemo(() => {
    const now = new Date();
    return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const upcomingEntries = useMemo(() => {
    if (selectedDayIso) {
      return entries.filter((e) => dateInEntry(selectedDayIso, e));
    }
    return [...entries].sort((a, b) =>
      a.entry_date.localeCompare(b.entry_date)
    );
  }, [entries, selectedDayIso]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDayIso(null);
  };

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryDate || !title.trim()) {
      onNotify('Start date and entry title are required.');
      return;
    }
    setSubmitting(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/availability', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          accessToken: token,
          entry_date: entryDate,
          end_date: endDate || null,
          entry_type: entryType,
          title: title.trim(),
          venue_name: venueName.trim() || null,
          slot_time: slotTime.trim() || null,
          notes: notes.trim() || null,
          is_public_blocked:
            entryType === 'consultation_slot' ? false : isPublicBlocked,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        entry?: AvailabilityEntry;
        tableMissing?: boolean;
        error?: string;
      };
      if (json.tableMissing) {
        setTableMissing(true);
        onNotify('Run supabase/sprint2_availability.sql first.');
        return;
      }
      if (!res.ok || !json.ok || !json.entry) {
        onNotify(json.error || 'Unable to save entry.');
        return;
      }
      setEntries((prev) =>
        [...prev, json.entry!].sort((a, b) =>
          a.entry_date.localeCompare(b.entry_date)
        )
      );
      setTitle('');
      setVenueName('');
      setSlotTime('');
      setNotes('');
      setEndDate('');
      onNotify(`Added "${json.entry.title}" to Availability Calendar.`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    setDeletingId(id);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/availability', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ accessToken: token, id }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        onNotify(json.error || 'Unable to remove entry.');
        return;
      }
      setEntries((prev) => prev.filter((item) => item.id !== id));
      onNotify('Removed calendar entry.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 text-[#1E1614]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#C59B27]/30">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#7A1620] uppercase font-medium inline-flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5 text-[#C59B27]" />
            <span>Sprint 2.2 · Operations Calendar</span>
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614] mt-1">
            Availability &amp; Dates
          </h2>
          <p className="text-xs text-[#5C4F47] mt-1">
            Manage blackout dates, booked weddings, venue room-block holds, and
            open consultation slots.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadEntries()}
          disabled={loading}
          className="h-9 px-4 bg-[#FFFDF9] border border-[#C59B27]/55 hover:border-[#7A1620] text-xs font-medium text-[#1E1614] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-55 self-start sm:self-auto"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7A1620]" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5 text-[#C59B27]" />
          )}
          <span>Refresh</span>
        </button>
      </div>

      {/* Missing Table Setup Banner */}
      {tableMissing && (
        <div className="bg-[#FFFDF9] border border-amber-300 p-5 rounded-2xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-amber-900">
              Availability Table Pending Setup
            </p>
            <p className="text-[#5C4F47] leading-relaxed">
              Run{' '}
              <code className="px-1.5 py-0.5 bg-[#F3EBE0] text-[#7A1620]">
                supabase/sprint2_availability.sql
              </code>{' '}
              in the Supabase SQL Editor to enable persistent calendar storage
              and public inquiry blackout date hints.
            </p>
          </div>
        </div>
      )}

      {/* Color-Coded Legend */}
      <div className="flex flex-wrap items-center gap-2.5">
        {(Object.keys(ENTRY_TYPE_META) as AvailabilityEntryType[]).map(
          (key) => {
            const meta = ENTRY_TYPE_META[key];
            return (
              <span
                key={key}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-medium ${meta.badgeClass}`}
              >
                <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                <span>{meta.label}</span>
              </span>
            );
          }
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Monthly Calendar Grid */}
        <div className="xl:col-span-8 bg-[#FFFDF9] border border-[#C59B27]/45 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-4 bg-[#F3EBE0] border-b border-[#C59B27]/35 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-serif text-2xl text-[#1E1614]">{monthLabel}</h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="w-8 h-8 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/45 hover:border-[#7A1620] inline-flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleJumpToday}
                className="h-8 px-3 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/45 hover:border-[#7A1620] text-xs font-medium cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="w-8 h-8 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/45 hover:border-[#7A1620] inline-flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-[#C59B27]/25 bg-[#FBF7F0]">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                className="py-2 text-center text-[10px] uppercase tracking-[0.12em] font-semibold text-[#7A1620]"
              >
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-[#C59B27]/20">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[78px] sm:min-h-[96px] bg-[#FBF7F0]/45"
                  />
                );
              }
              const dayEntries = entries.filter((e) =>
                dateInEntry(cell.iso, e)
              );
              const isToday = cell.iso === todayIso;
              const isSelected = cell.iso === selectedDayIso;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    setSelectedDayIso((prev) =>
                      prev === cell.iso ? null : cell.iso
                    );
                    setEntryDate(cell.iso);
                  }}
                  className={`min-h-[78px] sm:min-h-[96px] p-1.5 text-left align-top flex flex-col gap-1 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#7A1620]/10 ring-1 ring-inset ring-[#7A1620]'
                      : isToday
                        ? 'bg-[#C59B27]/12'
                        : 'hover:bg-[#F3EBE0]/60'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-semibold tabular-nums ${
                      isToday
                        ? 'bg-[#7A1620] text-[#FBF7F0]'
                        : 'text-[#1E1614]'
                    }`}
                  >
                    {cell.day}
                  </span>

                  <div className="flex flex-col gap-0.5 w-full overflow-hidden">
                    {dayEntries.slice(0, 3).map((ev) => {
                      const meta = ENTRY_TYPE_META[ev.entry_type];
                      return (
                        <span
                          key={ev.id}
                          title={`${ev.title} (${meta.label})`}
                          className={`px-1 py-0.5 rounded text-[9px] font-medium truncate ${meta.markerBg}`}
                        >
                          {ev.title}
                        </span>
                      );
                    })}
                    {dayEntries.length > 3 && (
                      <span className="text-[9px] text-[#5C4F47] px-1">
                        +{dayEntries.length - 3} more
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Quick Add Entry Form */}
        <form
          onSubmit={handleCreateEntry}
          className="xl:col-span-4 bg-[#FFFDF9] border border-[#C59B27]/45 rounded-2xl p-5 space-y-4 shadow-xs"
        >
          <div className="space-y-0.5 pb-2 border-b border-[#C59B27]/25">
            <h3 className="font-serif text-xl text-[#1E1614] inline-flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#7A1620]" />
              <span>Quick Add Entry</span>
            </h3>
            <p className="text-[11px] text-[#5C4F47]">
              Tap any day on the calendar to pre-fill the start date.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="avail-start"
                className="block text-[10px] uppercase tracking-[0.12em] text-[#7A1620] font-semibold"
              >
                Start Date *
              </label>
              <input
                id="avail-start"
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg bg-[#FBF7F0] border border-[#C59B27]/45 text-xs focus:outline-none focus:border-[#7A1620]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="avail-end"
                className="block text-[10px] uppercase tracking-[0.12em] text-[#5C4F47] font-semibold"
              >
                End Date
              </label>
              <input
                id="avail-end"
                type="date"
                min={entryDate || undefined}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg bg-[#FBF7F0] border border-[#C59B27]/45 text-xs focus:outline-none focus:border-[#7A1620]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="avail-type"
              className="block text-[10px] uppercase tracking-[0.12em] text-[#7A1620] font-semibold"
            >
              Entry Type
            </label>
            <select
              id="avail-type"
              value={entryType}
              onChange={(e) => {
                const next = e.target.value as AvailabilityEntryType;
                setEntryType(next);
                if (next === 'consultation_slot') {
                  setIsPublicBlocked(false);
                } else {
                  setIsPublicBlocked(true);
                }
              }}
              className="w-full h-9 px-2.5 rounded-lg bg-[#FBF7F0] border border-[#C59B27]/45 text-xs focus:outline-none focus:border-[#7A1620]"
            >
              <option value="booked_wedding">Booked Wedding / Event (Gold)</option>
              <option value="blackout">Blackout / Unavailable Date (Red)</option>
              <option value="room_block">Venue Room-Block Hold (Maroon)</option>
              <option value="consultation_slot">
                Open Consultation Slot (Green)
              </option>
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="avail-title"
              className="block text-[10px] uppercase tracking-[0.12em] text-[#7A1620] font-semibold"
            >
              Title *
            </label>
            <input
              id="avail-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sharma–Kapoor Wedding / Studio Closed"
              className="w-full h-9 px-3 rounded-lg bg-[#FBF7F0] border border-[#C59B27]/45 text-xs focus:outline-none focus:border-[#7A1620]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="avail-venue"
                className="block text-[10px] uppercase tracking-[0.12em] text-[#5C4F47] font-semibold"
              >
                Venue / Hotel
              </label>
              <input
                id="avail-venue"
                type="text"
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder="Optional venue name"
                className="w-full h-9 px-3 rounded-lg bg-[#FBF7F0] border border-[#C59B27]/45 text-xs focus:outline-none focus:border-[#7A1620]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="avail-time"
                className="block text-[10px] uppercase tracking-[0.12em] text-[#5C4F47] font-semibold"
              >
                Slot Time
              </label>
              <input
                id="avail-time"
                type="text"
                value={slotTime}
                onChange={(e) => setSlotTime(e.target.value)}
                placeholder="e.g. 11:00 AM"
                className="w-full h-9 px-3 rounded-lg bg-[#FBF7F0] border border-[#C59B27]/45 text-xs focus:outline-none focus:border-[#7A1620]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="avail-notes"
              className="block text-[10px] uppercase tracking-[0.12em] text-[#5C4F47] font-semibold"
            >
              Private Notes
            </label>
            <textarea
              id="avail-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Internal notes (never shown publicly)"
              className="w-full p-2.5 rounded-lg bg-[#FBF7F0] border border-[#C59B27]/45 text-xs focus:outline-none focus:border-[#7A1620]"
            />
          </div>

          {entryType !== 'consultation_slot' && (
            <label className="flex items-start gap-2.5 text-xs text-[#1E1614] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={isPublicBlocked}
                onChange={(e) => setIsPublicBlocked(e.target.checked)}
                className="twd-switch-input mt-0.5"
              />
              <span className="leading-snug">
                Show as unavailable on website inquiry date-picker
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={submitting || tableMissing}
            className="w-full h-10 rounded-xl bg-[#7A1620] hover:bg-[#5F1018] disabled:opacity-50 text-[#FBF7F0] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5 text-[#C59B27]" />
            )}
            <span>{submitting ? 'Saving...' : 'Save Calendar Entry'}</span>
          </button>
        </form>
      </div>

      {/* Upcoming List View */}
      <div className="bg-[#FFFDF9] border border-[#C59B27]/45 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F3EBE0] border-b border-[#C59B27]/30 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-xl text-[#1E1614]">
            {selectedDayIso
              ? `Entries on ${formatReadableDate(selectedDayIso)}`
              : `Upcoming Dates & Entries (${upcomingEntries.length})`}
          </h3>
          {selectedDayIso && (
            <button
              type="button"
              onClick={() => setSelectedDayIso(null)}
              className="text-xs font-medium text-[#7A1620] underline cursor-pointer"
            >
              Show All Upcoming
            </button>
          )}
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[#5C4F47]">
            Loading calendar entries...
          </div>
        ) : upcomingEntries.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5C4F47]">
            {selectedDayIso
              ? 'No entries scheduled for this date. Use Quick Add Entry to add one.'
              : 'No availability entries added yet.'}
          </div>
        ) : (
          <div className="divide-y divide-[#C59B27]/20">
            {upcomingEntries.map((entry) => {
              const meta = ENTRY_TYPE_META[entry.entry_type];
              return (
                <div
                  key={entry.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:bg-[#FBF7F0]/70 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-semibold ${meta.badgeClass}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`}
                        />
                        {meta.shortLabel}
                      </span>
                      <span className="font-serif text-base font-medium text-[#1E1614]">
                        {entry.title}
                      </span>
                      <span className="text-[#5C4F47] inline-flex items-center gap-1">
                        {entry.is_public_blocked ? (
                          <>
                            <Eye className="w-3 h-3 text-[#7A1620]" />
                            <span className="text-[10px]">Public notice on</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3 h-3 text-[#5C4F47]" />
                            <span className="text-[10px]">Internal only</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5C4F47]">
                      <span className="tabular-nums font-medium text-[#1E1614]">
                        {formatReadableDate(entry.entry_date)}
                        {entry.end_date && entry.end_date !== entry.entry_date
                          ? ` → ${formatReadableDate(entry.end_date)}`
                          : ''}
                      </span>
                      {entry.venue_name && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#C59B27]" />
                          {entry.venue_name}
                        </span>
                      )}
                      {entry.slot_time && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#C59B27]" />
                          {entry.slot_time}
                        </span>
                      )}
                    </div>

                    {entry.notes && (
                      <p className="text-[11px] text-[#5C4F47] italic">
                        {entry.notes}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === entry.id}
                    onClick={() => void handleDeleteEntry(entry.id)}
                    aria-label={`Delete ${entry.title}`}
                    className="h-8 px-3 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer self-start sm:self-center disabled:opacity-50 shrink-0"
                  >
                    {deletingId === entry.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Trash2 className="w-3 h-3" />
                    )}
                    <span>Remove</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
