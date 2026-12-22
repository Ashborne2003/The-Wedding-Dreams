'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  EventRunSheetItem,
  RunSheetLiveStatus,
} from '@/lib/clientPortalTypes';

interface AdminClientRunsheetTabProps {
  eventId: string;
  getToken: () => Promise<string>;
  onNotify: (msg: string) => void;
}

const LIVE_STATUSES: RunSheetLiveStatus[] = [
  'Upcoming',
  'On Track',
  'Started',
  'Delayed',
  'Completed',
];

function statusPillClasses(status: string, active: boolean): string {
  if (!active) {
    return 'bg-[#FBF7F0] border-[#C59B27]/35 text-[#5C4F47] hover:border-[#7A1620]';
  }
  switch (status) {
    case 'On Track':
      return 'bg-sky-700 border-sky-700 text-white';
    case 'Started':
      return 'bg-amber-600 border-amber-600 text-white';
    case 'Delayed':
      return 'bg-rose-700 border-rose-700 text-white';
    case 'Completed':
      return 'bg-emerald-700 border-emerald-700 text-white';
    default:
      return 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]';
  }
}

export function AdminClientRunsheetTab({
  eventId,
  getToken,
  onNotify,
}: AdminClientRunsheetTabProps) {
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [items, setItems] = useState<EventRunSheetItem[]>([]);

  const [eventDay, setEventDay] = useState('Day 1 - Haldi & Mehendi');
  const [startTime, setStartTime] = useState('');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [poc, setPoc] = useState('');
  const [notes, setNotes] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [adding, setAdding] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadRunsheet = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/clients/${eventId}/runsheet`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        cache: 'no-store',
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        tableMissing?: boolean;
        items?: EventRunSheetItem[];
      };
      if (res.ok && json.ok) {
        setTableMissing(Boolean(json.tableMissing));
        const list = Array.isArray(json.items) ? json.items : [];
        setItems(list);
        setSortOrder(list.length + 1);
      }
    } finally {
      setLoading(false);
    }
  }, [eventId, getToken]);

  useEffect(() => {
    void loadRunsheet();
  }, [loadRunsheet]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startTime.trim() || !title.trim()) {
      onNotify('Start time and activity title are required.');
      return;
    }
    setAdding(true);
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/clients/${eventId}/runsheet`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          accessToken: token,
          event_day: eventDay.trim() || 'Wedding Day',
          start_time: startTime.trim(),
          title: title.trim(),
          location: location.trim() || null,
          point_of_contact: poc.trim() || null,
          notes: notes.trim() || null,
          sort_order: sortOrder,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        item?: EventRunSheetItem;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.item) {
        onNotify(json.error || 'Could not add run-sheet item.');
        return;
      }
      setItems((prev) => [...prev, json.item!]);
      setStartTime('');
      setTitle('');
      setLocation('');
      setPoc('');
      setNotes('');
      setSortOrder((n) => n + 1);
      onNotify('Added to Wedding Run-Sheet!');
    } finally {
      setAdding(false);
    }
  };

  const handleQuickStatus = async (
    itemId: string,
    nextStatus: RunSheetLiveStatus
  ) => {
    setUpdatingId(itemId);
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/clients/${eventId}/runsheet`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          accessToken: token,
          id: itemId,
          live_status: nextStatus,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        item?: EventRunSheetItem;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.item) {
        onNotify(json.error || 'Unable to update live status.');
        return;
      }
      setItems((prev) =>
        prev.map((it) => (it.id === itemId ? json.item! : it))
      );
      onNotify(`Status updated to ${nextStatus}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    const token = await getToken();
    const res = await fetch(`/api/admin/clients/${eventId}/runsheet`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ accessToken: token, id: itemId }),
    });
    if (res.ok) {
      setItems((prev) => prev.filter((it) => it.id !== itemId));
      onNotify('Run-sheet entry removed.');
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-[#5C4F47] flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#7A1620]" />
        <span>Loading Wedding Run-Sheet...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-xs">
      {tableMissing && (
        <div className="p-4 bg-amber-50 border border-amber-200 text-amber-900">
          Phase 4 SQL migration (`supabase/client_portal_phase4.sql`) needs to
          be run before saving run-sheet schedules.
        </div>
      )}

      {/* Add Schedule Item Form */}
      <form
        onSubmit={handleAddItem}
        className="bg-[#FFFDF9] border border-[#C59B27]/40 p-5 space-y-3"
      >
        <p className="font-serif text-xl text-[#1E1614]">
          Add Minute-by-Minute Run-Sheet Cue
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            value={eventDay}
            onChange={(e) => setEventDay(e.target.value)}
            placeholder="Event Day (e.g. Day 2 - Wedding Day)"
            className="h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
          />
          <input
            type="text"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            placeholder="Time (e.g. 04:00 PM) *"
            className="h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
          />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Activity Title (e.g. Baraat Arrival) *"
            className="sm:col-span-2 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g. Main Courtyard)"
            className="h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
          />
          <input
            type="text"
            value={poc}
            onChange={(e) => setPoc(e.target.value)}
            placeholder="Point of Contact (e.g. Varun - 98712...)"
            className="h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Cue notes (dhol, fireworks, lighting)"
            className="h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
          />
          <button
            type="submit"
            disabled={adding || !startTime.trim() || !title.trim()}
            className="h-9 px-4 bg-[#7A1620] text-[#FBF7F0] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {adding ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            <span>Add Cue</span>
          </button>
        </div>
      </form>

      {/* Run-Sheet Items List with 1-Tap Live Status Pills */}
      <div className="bg-[#FFFDF9] border border-[#C59B27]/40 divide-y divide-[#C59B27]/20">
        {items.length === 0 ? (
          <div className="p-8 text-center text-[#5C4F47]">
            No run-sheet cues added yet. Build the wedding day timeline above!
          </div>
        ) : (
          items.map((item) => {
            const busy = updatingId === item.id;
            return (
              <div key={item.id} className="p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.12em]">
                      <span className="px-2 py-0.5 bg-[#F3EBE0] border border-[#C59B27]/40 text-[#7A1620] font-semibold">
                        {item.event_day}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#1E1614]">
                        <Clock className="w-3 h-3 text-[#C59B27]" />
                        {item.start_time}
                      </span>
                      {item.location && (
                        <span className="inline-flex items-center gap-1 text-[#5C4F47]">
                          <MapPin className="w-3 h-3 text-[#C59B27]" />
                          {item.location}
                        </span>
                      )}
                      {item.point_of_contact && (
                        <span className="inline-flex items-center gap-1 text-[#5C4F47]">
                          <Phone className="w-3 h-3 text-[#C59B27]" />
                          {item.point_of_contact}
                        </span>
                      )}
                    </div>
                    <p className="font-serif text-xl text-[#1E1614]">
                      {item.title}
                    </p>
                    {item.notes && (
                      <p className="text-[11px] text-[#5C4F47]">{item.notes}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleDeleteItem(item.id)}
                    className="self-start p-1.5 border border-rose-200 text-rose-700 hover:bg-rose-600 hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 1-Tap Live Status Pills */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] uppercase tracking-[0.12em] text-[#5C4F47] mr-1">
                    Live Cue Status:
                  </span>
                  {LIVE_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={busy}
                      onClick={() => void handleQuickStatus(item.id, st)}
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${statusPillClasses(
                        st,
                        item.live_status === st
                      )}`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
