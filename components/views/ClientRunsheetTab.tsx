'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import type { EventRunSheetItem } from '@/lib/clientPortalTypes';

interface ClientRunsheetTabProps {
  eventId: string;
  getAccessToken: () => Promise<string | null>;
}

function getLiveStatusBadge(status: string) {
  switch (status) {
    case 'On Track':
      return {
        classes: 'bg-sky-50 border-sky-200 text-sky-800',
        pulse: false,
        done: false,
      };
    case 'Started':
      return {
        classes:
          'bg-emerald-50 border-[#C59B27] text-emerald-900 shadow-[0_0_12px_-3px_rgba(197,155,39,0.5)]',
        pulse: true,
        done: false,
      };
    case 'Delayed':
      return {
        classes: 'bg-amber-50 border-amber-300 text-amber-900',
        pulse: false,
        done: false,
      };
    case 'Completed':
      return {
        classes: 'bg-emerald-50 border-emerald-200 text-emerald-800',
        pulse: false,
        done: true,
      };
    default:
      return {
        classes: 'bg-[#F3EBE0] border-[#C59B27]/35 text-[#5C4F47]',
        pulse: false,
        done: false,
      };
  }
}

export function ClientRunsheetTab({
  eventId,
  getAccessToken,
}: ClientRunsheetTabProps) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tableMissing, setTableMissing] = useState(false);
  const [items, setItems] = useState<EventRunSheetItem[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>('All Days');

  const loadRunsheet = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch('/api/client/portal/runsheet', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          tableMissing?: boolean;
          items?: EventRunSheetItem[];
        };
        if (res.ok && json.ok) {
          setTableMissing(Boolean(json.tableMissing));
          setItems(Array.isArray(json.items) ? json.items : []);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [getAccessToken]
  );

  useEffect(() => {
    void loadRunsheet(false);
  }, [loadRunsheet]);

  // Realtime sync for instant on-ground live status updates
  useEffect(() => {
    if (!supabase || !eventId) return;
    const sb = supabase;
    const channel = sb
      .channel(`client-runsheet-${eventId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_runsheet_items',
          filter: `event_id=eq.${eventId}`,
        },
        () => {
          void loadRunsheet(true);
        }
      )
      .subscribe();

    return () => {
      void sb.removeChannel(channel);
    };
  }, [eventId, loadRunsheet]);

  const dayOptions = useMemo(() => {
    const set = new Set<string>(['All Days']);
    for (const item of items) {
      if (item.event_day) set.add(item.event_day);
    }
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedDay === 'All Days') return items;
    return items.filter((item) => item.event_day === selectedDay);
  }, [items, selectedDay]);

  if (loading) {
    return (
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-10 text-center text-xs text-[#5C4F47] flex flex-col items-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#7A1620]" />
        <span>Loading Live Wedding Run-Sheet...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {tableMissing && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          Wedding Run-Sheet will populate once your planner completes the studio migration (`supabase/client_portal_phase4.sql`).
        </div>
      )}

      <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-5 sm:p-7 space-y-5">
        {/* Header & Refresh Live Status */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
              Minute-By-Minute Production
            </p>
            <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
              Live Wedding Day Run-Sheet
            </h3>
            <p className="text-xs sm:text-sm text-[#5C4F47] mt-1">
              Follow real-time ceremony cues, venue staging, and point-of-contact updates from our on-ground team.
            </p>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void loadRunsheet(true)}
            className="h-10 px-4 rounded-xl bg-[#F3EBE0] hover:bg-[#EADDCB] border border-[#C59B27]/50 text-xs font-semibold text-[#1E1614] inline-flex items-center gap-2 self-start sm:self-center cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#7A1620] ${
                refreshing ? 'animate-spin' : ''
              }`}
            />
            <span>Refresh Live Status</span>
          </button>
        </div>

        {/* Day Filter Pills */}
        {dayOptions.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {dayOptions.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  selectedDay === day
                    ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                    : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#5C4F47] hover:text-[#1E1614]'
                }`}
              >
                {day}
              </button>
            ))}
          </div>
        )}

        {/* Vertical Luxury Timeline */}
        {filteredItems.length === 0 ? (
          <div className="p-8 text-center text-xs sm:text-sm text-[#5C4F47] bg-[#FBF7F0] rounded-xl border border-[#C59B27]/25">
            Your wedding day minute-by-minute run-sheet will appear here as our production team finalizes ceremony cues.
          </div>
        ) : (
          <div className="relative pl-6 sm:pl-8 space-y-5 before:content-[''] before:absolute before:left-2.5 sm:before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#C59B27]/40">
            {filteredItems.map((item) => {
              const badge = getLiveStatusBadge(item.live_status);
              return (
                <article
                  key={item.id}
                  className="relative rounded-2xl bg-[#FBF7F0]/75 border border-[#C59B27]/40 p-4 sm:p-5 space-y-2.5"
                >
                  {/* Timeline node */}
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[1.35rem] sm:-left-[1.6rem] top-6 w-3.5 h-3.5 rounded-full border-2 border-[#FFFDF9] ${
                      badge.done
                        ? 'bg-emerald-600'
                        : badge.pulse
                          ? 'bg-[#C59B27] animate-pulse'
                          : 'bg-[#7A1620]'
                    }`}
                  />

                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.12em]">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F3EBE0] border border-[#C59B27]/45 text-[#7A1620] font-semibold">
                          {item.event_day}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#1E1614] text-xs">
                          <Clock className="w-3.5 h-3.5 text-[#C59B27]" />
                          {item.start_time}
                        </span>
                      </div>

                      <h4 className="font-serif text-xl sm:text-2xl text-[#1E1614]">
                        {item.title}
                      </h4>
                    </div>

                    <span
                      className={`self-start shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold ${badge.classes}`}
                    >
                      {badge.pulse && (
                        <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping" />
                      )}
                      {badge.done && <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>{item.live_status}</span>
                    </span>
                  </div>

                  {(item.location || item.point_of_contact) && (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#5C4F47]">
                      {item.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#C59B27]" />
                          {item.location}
                        </span>
                      )}
                      {item.point_of_contact && (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-[#C59B27]" />
                          POC: {item.point_of_contact}
                        </span>
                      )}
                    </div>
                  )}

                  {item.notes && (
                    <p className="text-xs text-[#5C4F47] leading-relaxed bg-[#FFFDF9] border border-[#C59B27]/25 rounded-xl px-3.5 py-2">
                      {item.notes}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
