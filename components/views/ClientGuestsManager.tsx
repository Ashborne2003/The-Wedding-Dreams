'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  Loader2,
  MapPin,
  Pencil,
  Plane,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { normalizeWhatsAppPhone } from '@/lib/whatsapp-utils';
import type {
  EventGuestRecord,
  GuestCategory,
  GuestInviteStatus,
  GuestSide,
  GuestSummaryStats,
  WeddingFunctionItem,
} from '@/lib/clientPortalTypes';

interface ClientGuestsManagerProps {
  coupleName: string;
  weddingDate?: string | null;
  weddingCity?: string | null;
  getAccessToken: () => Promise<string | null>;
  onToast: (msg: string) => void;
}

const DEFAULT_FUNCTION_NAMES = [
  'Haldi',
  'Mehendi',
  'Sangeet',
  'Wedding',
  'Reception',
];

const SIDE_OPTIONS: GuestSide[] = ['Common', 'Bride Side', 'Groom Side'];
const CATEGORY_OPTIONS: GuestCategory[] = [
  'Family',
  'Close Family',
  'VIP',
  'Friends',
  'Office',
];
const STATUS_FILTER_OPTIONS: ('All' | GuestInviteStatus)[] = [
  'All',
  'Not Invited',
  'Invite Sent',
  'Opened',
  'RSVP Confirmed',
  'Declined',
];

function parseSimpleCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function statusBadgeStyle(status: string): string {
  switch (status) {
    case 'RSVP Confirmed':
      return 'bg-emerald-50 border-emerald-200 text-emerald-800';
    case 'Opened':
      return 'bg-amber-50 border-amber-200 text-amber-800';
    case 'Invite Sent':
      return 'bg-sky-50 border-sky-200 text-sky-800';
    case 'Declined':
      return 'bg-rose-50 border-rose-200 text-rose-800';
    default:
      return 'bg-[#F3EBE0] border-[#C59B27]/40 text-[#5C4F47]';
  }
}

export function ClientGuestsManager({
  coupleName,
  weddingDate,
  weddingCity,
  getAccessToken,
  onToast,
}: ClientGuestsManagerProps) {
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [inviteSlug, setInviteSlug] = useState<string | null>(null);
  const [weddingFunctions, setWeddingFunctions] = useState<
    WeddingFunctionItem[]
  >([]);
  const [guests, setGuests] = useState<EventGuestRecord[]>([]);
  const [stats, setStats] = useState<GuestSummaryStats | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [sideFilter, setSideFilter] = useState<'All' | GuestSide>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | GuestInviteStatus>(
    'All'
  );

  // Itinerary / Functions Modal
  const [itineraryOpen, setItineraryOpen] = useState(false);
  const [draftSlug, setDraftSlug] = useState('');
  const [draftFunctions, setDraftFunctions] = useState<WeddingFunctionItem[]>(
    []
  );
  const [savingFunctions, setSavingFunctions] = useState(false);

  // Add / Edit Guest Modal
  const [guestModalOpen, setGuestModalOpen] = useState(false);
  const [editingGuestId, setEditingGuestId] = useState<string | null>(null);
  const [gName, setGName] = useState('');
  const [gPhone, setGPhone] = useState('');
  const [gSide, setGSide] = useState<GuestSide>('Common');
  const [gCategory, setGCategory] = useState<GuestCategory>('Family');
  const [gHeadcount, setGHeadcount] = useState(2);
  const [gOutstation, setGOutstation] = useState(false);
  const [gFunctions, setGFunctions] = useState<string[]>([
    'Wedding',
    'Reception',
  ]);
  const [savingGuest, setSavingGuest] = useState(false);

  // CSV Import
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const [importingCsv, setImportingCsv] = useState(false);

  // Clipboard UI feedback
  const [copiedGuestId, setCopiedGuestId] = useState<string | null>(null);

  const loadGuests = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch('/api/client/portal/guests', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        tableMissing?: boolean;
        invite_slug?: string | null;
        wedding_functions?: WeddingFunctionItem[];
        guests?: EventGuestRecord[];
        stats?: GuestSummaryStats;
      };
      if (res.ok && json.ok) {
        setTableMissing(Boolean(json.tableMissing));
        setInviteSlug(json.invite_slug ?? null);
        setDraftSlug(json.invite_slug ?? '');
        const fns = Array.isArray(json.wedding_functions)
          ? json.wedding_functions
          : [];
        setWeddingFunctions(fns);
        setGuests(Array.isArray(json.guests) ? json.guests : []);
        setStats(json.stats ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    void loadGuests();
  }, [loadGuests]);

  const availableFunctionNames = useMemo(() => {
    const set = new Set<string>(DEFAULT_FUNCTION_NAMES);
    for (const fn of weddingFunctions) {
      if (fn.name) set.add(fn.name);
    }
    return Array.from(set);
  }, [weddingFunctions]);

  const openItineraryModal = () => {
    setDraftSlug(inviteSlug ?? '');
    if (weddingFunctions.length > 0) {
      setDraftFunctions(weddingFunctions.map((f) => ({ ...f })));
    } else {
      setDraftFunctions(
        DEFAULT_FUNCTION_NAMES.map((name, idx) => ({
          id: `fn-${idx + 1}`,
          name,
          date: weddingDate ?? '',
          time: '',
          venue_name: weddingCity ?? '',
          maps_url: '',
          dress_code: '',
        }))
      );
    }
    setItineraryOpen(true);
  };

  const handleSaveItinerary = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFunctions(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        onToast('Please sign in again.');
        return;
      }
      const res = await fetch('/api/client/portal/guests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'update_functions',
          invite_slug: draftSlug.trim() || undefined,
          wedding_functions: draftFunctions,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        invite_slug?: string;
        wedding_functions?: WeddingFunctionItem[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        onToast(json.error || 'Could not save wedding itinerary.');
        return;
      }
      setInviteSlug(json.invite_slug ?? inviteSlug);
      setWeddingFunctions(json.wedding_functions ?? draftFunctions);
      setItineraryOpen(false);
      onToast('Wedding functions & itinerary saved!');
      void loadGuests();
    } finally {
      setSavingFunctions(false);
    }
  };

  const openAddGuestModal = () => {
    setEditingGuestId(null);
    setGName('');
    setGPhone('');
    setGSide('Common');
    setGCategory('Family');
    setGHeadcount(2);
    setGOutstation(false);
    setGFunctions(['Wedding', 'Reception']);
    setGuestModalOpen(true);
  };

  const openEditGuestModal = (guest: EventGuestRecord) => {
    setEditingGuestId(guest.id);
    setGName(guest.guest_name);
    setGPhone(guest.phone ?? '');
    setGSide((SIDE_OPTIONS.includes(guest.side as GuestSide) ? guest.side : 'Common') as GuestSide);
    setGCategory(
      (CATEGORY_OPTIONS.includes(guest.category as GuestCategory)
        ? guest.category
        : 'Family') as GuestCategory
    );
    setGHeadcount(guest.expected_headcount || 2);
    setGOutstation(Boolean(guest.is_outstation));
    setGFunctions(
      Array.isArray(guest.invited_functions) && guest.invited_functions.length > 0
        ? guest.invited_functions
        : ['Wedding', 'Reception']
    );
    setGuestModalOpen(true);
  };

  const handleSaveGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gName.trim()) {
      onToast('Guest or family name is required.');
      return;
    }
    if (gFunctions.length === 0) {
      onToast('Please select at least one invited function.');
      return;
    }

    setSavingGuest(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        onToast('Please sign in again.');
        return;
      }

      const payload = {
        id: editingGuestId ?? undefined,
        guest_name: gName.trim(),
        phone: gPhone.trim(),
        side: gSide,
        category: gCategory,
        expected_headcount: gHeadcount,
        is_outstation: gOutstation,
        invited_functions: gFunctions,
      };

      const res = await fetch('/api/client/portal/guests', {
        method: editingGuestId ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        onToast(json.error || 'Could not save guest.');
        return;
      }
      setGuestModalOpen(false);
      onToast(editingGuestId ? 'Guest updated.' : 'Guest added with unique invite link!');
      await loadGuests();
    } finally {
      setSavingGuest(false);
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportingCsv(true);
    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === 0) {
        onToast('CSV file is empty.');
        return;
      }

      const firstCols = parseSimpleCsvLine(lines[0]).map((c) =>
        c.toLowerCase()
      );
      const hasHeader =
        firstCols[0]?.includes('name') || firstCols[1]?.includes('phone');
      const dataLines = hasHeader ? lines.slice(1) : lines;

      const parsedGuests = dataLines
        .map((line) => {
          const [name, phone, side, category, headcount, outstation] =
            parseSimpleCsvLine(line);
          if (!name) return null;
          const outLower = (outstation ?? '').toLowerCase();
          return {
            guest_name: name,
            phone: phone || '',
            side: side || 'Common',
            category: category || 'Family',
            expected_headcount: Number(headcount) || 2,
            is_outstation:
              outLower === 'yes' || outLower === 'true' || outLower === '1',
            invited_functions: ['Wedding', 'Reception'],
          };
        })
        .filter((g): g is NonNullable<typeof g> => g !== null);

      if (parsedGuests.length === 0) {
        onToast('No valid guest rows found in CSV.');
        return;
      }

      const token = await getAccessToken();
      if (!token) {
        onToast('Please sign in again.');
        return;
      }

      const res = await fetch('/api/client/portal/guests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ guests: parsedGuests }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        guests?: EventGuestRecord[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        onToast(json.error || 'CSV import failed.');
        return;
      }

      onToast(`Imported ${json.guests?.length ?? parsedGuests.length} guests!`);
      await loadGuests();
    } finally {
      setImportingCsv(false);
    }
  };

  const handleDeleteGuest = async (guest: EventGuestRecord) => {
    const token = await getAccessToken();
    if (!token) return;
    const res = await fetch('/api/client/portal/guests', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ id: guest.id }),
    });
    if (res.ok) {
      onToast(`Removed ${guest.guest_name} from guest list.`);
      await loadGuests();
    } else {
      onToast('Could not remove guest.');
    }
  };

  const buildPersonalInviteUrl = (token: string) => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : '';
    const slug = inviteSlug || 'celebration';
    return `${origin}/invite/${encodeURIComponent(slug)}/${encodeURIComponent(token)}`;
  };

  const handleCopyInviteLink = async (guest: EventGuestRecord) => {
    const url = buildPersonalInviteUrl(guest.invite_token);
    if (typeof navigator === 'undefined') return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedGuestId(guest.id);
      onToast(`Copied personal invite link for ${guest.guest_name}.`);
      window.setTimeout(() => setCopiedGuestId(null), 2200);
    } catch {
      onToast('Could not copy link automatically.');
    }
  };

  const handleSendWhatsAppInvite = async (guest: EventGuestRecord) => {
    const inviteUrl = buildPersonalInviteUrl(guest.invite_token);
    const fnSummary = (guest.invited_functions || []).join(', ');
    const message = `Warmest Greetings ${guest.guest_name},\n\nYou are cordially invited to celebrate the wedding of ${coupleName}${weddingCity ? ` in ${weddingCity}` : ''}!${fnSummary ? `\nFunctions: ${fnSummary}` : ''}\n\nOpen your personalized digital invitation & RSVP here:\n${inviteUrl}`;

    const digits = normalizeWhatsAppPhone(guest.phone);
    const waUrl = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;

    if (typeof window !== 'undefined') {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }

    if (guest.invite_status === 'Not Invited') {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch('/api/client/portal/guests', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: guest.id,
          invite_status: 'Invite Sent',
        }),
      });
      if (res.ok) {
        setGuests((prev) =>
          prev.map((g) =>
            g.id === guest.id ? { ...g, invite_status: 'Invite Sent' } : g
          )
        );
      }
    }
  };

  const filteredGuests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return guests.filter((g) => {
      if (sideFilter !== 'All' && g.side !== sideFilter) return false;
      if (statusFilter !== 'All' && g.invite_status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        g.guest_name.toLowerCase().includes(q) ||
        (g.phone ?? '').toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q)
      );
    });
  }, [guests, searchQuery, sideFilter, statusFilter]);

  if (loading) {
    return (
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-10 text-center text-xs text-[#5C4F47] flex flex-col items-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#7A1620]" />
        <span>Loading Guest List &amp; Digital E-Invites...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {tableMissing && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          Guest List &amp; E-Invites tables are awaiting database migration (`supabase/client_portal_phase3.sql`).
        </div>
      )}

      {/* Top Headcount & Catering Dashboard */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#7A1620] font-semibold">
            Total Invited
          </p>
          <p className="font-serif text-3xl text-[#1E1614] mt-1">
            {stats?.totalGuests ?? 0}
          </p>
          <p className="text-[11px] text-[#5C4F47] mt-0.5">
            {stats?.totalExpectedHeadcount ?? 0} expected guests
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.18em] text-emerald-800 font-semibold">
            Confirmed Guests
          </p>
          <p className="font-serif text-3xl text-emerald-900 mt-1">
            {stats?.confirmedHeadcount ?? 0}
          </p>
          <p className="text-[11px] text-[#5C4F47] mt-0.5">
            {stats?.confirmedAdults ?? 0} Adults + {stats?.confirmedKids ?? 0}{' '}
            Kids
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.18em] text-amber-800 font-semibold">
            Pending / Maybe
          </p>
          <p className="font-serif text-3xl text-[#1E1614] mt-1">
            {(stats?.pendingFamilies ?? 0) + (stats?.maybeFamilies ?? 0)}
          </p>
          <p className="text-[11px] text-[#5C4F47] mt-0.5">
            Awaiting final RSVP
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.18em] text-rose-800 font-semibold">
            Declined
          </p>
          <p className="font-serif text-3xl text-[#1E1614] mt-1">
            {stats?.declinedFamilies ?? 0}
          </p>
          <p className="text-[11px] text-[#5C4F47] mt-0.5">
            Regretfully unable to attend
          </p>
        </div>
      </div>

      {/* Function-wise Confirmed Counts Strip */}
      {stats && Object.keys(stats.functionCounts).length > 0 && (
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/35 px-5 py-4 flex flex-wrap items-center gap-2.5">
          <span className="text-[11px] uppercase tracking-[0.16em] text-[#7A1620] font-semibold mr-1">
            Function-Wise Confirmed:
          </span>
          {Object.entries(stats.functionCounts).map(([fnName, count]) => (
            <span
              key={fnName}
              className="px-3 py-1 rounded-full bg-[#F3EBE0] border border-[#C59B27]/45 text-xs text-[#1E1614]"
            >
              {fnName}: <strong>{count}</strong>
            </span>
          ))}
        </div>
      )}

      {/* Action Header: Itinerary Setup, Add Guest, Import CSV */}
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
            Digital E-Invites &amp; RSVPs
          </p>
          <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614] mt-0.5">
            Guest List &amp; Personalized Invites
          </h3>
          <p className="text-xs text-[#5C4F47] mt-1">
            Each guest receives a tailored invite showing only their invited functions.
            {inviteSlug ? (
              <span className="ml-1 text-[#7A1620] font-medium">
                Invite Slug: /{inviteSlug}
              </span>
            ) : null}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openItineraryModal}
            className="h-10 px-4 rounded-xl bg-[#F3EBE0] hover:bg-[#EADDCB] border border-[#C59B27]/50 text-xs font-semibold text-[#1E1614] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-[#7A1620]" />
            <span>Configure Functions &amp; Itinerary</span>
          </button>

          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => void handleCsvUpload(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={importingCsv}
            onClick={() => csvInputRef.current?.click()}
            title="CSV Columns: Name,Phone,Side,Category,Headcount,Outstation"
            className="h-10 px-4 rounded-xl bg-[#FBF7F0] hover:bg-[#F3EBE0] border border-[#C59B27]/45 text-xs font-semibold text-[#1E1614] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {importingCsv ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7A1620]" />
            ) : (
              <Upload className="w-3.5 h-3.5 text-[#7A1620]" />
            )}
            <span>Import CSV</span>
          </button>

          <button
            type="button"
            onClick={openAddGuestModal}
            className="h-10 px-4 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Guest</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/35 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#5C4F47] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search guest or family name..."
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sideFilter}
            onChange={(e) =>
              setSideFilter(e.target.value as 'All' | GuestSide)
            }
            aria-label="Filter by wedding side"
            className="h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614]"
          >
            <option value="All">All Sides</option>
            {SIDE_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'All' | GuestInviteStatus)
            }
            aria-label="Filter by invite status"
            className="h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614]"
          >
            {STATUS_FILTER_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st === 'All' ? 'All Statuses' : st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Guest Cards / Checklist */}
      {filteredGuests.length === 0 ? (
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/35 p-10 text-center space-y-3">
          <Users className="w-8 h-8 text-[#C59B27] mx-auto" />
          <p className="font-serif text-2xl text-[#1E1614]">
            {guests.length === 0
              ? 'Begin Your Guest List'
              : 'No Guests Match Your Filters'}
          </p>
          <p className="text-xs text-[#5C4F47] max-w-md mx-auto">
            Add individual guests or import a CSV (`Name,Phone,Side,Category,Headcount,Outstation`) to auto-generate personalized WhatsApp E-Invites.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredGuests.map((guest) => {
            const rsvp = guest.rsvp;
            const isCopied = copiedGuestId === guest.id;
            return (
              <article
                key={guest.id}
                className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 shadow-[0_10px_28px_-24px_rgba(30,22,20,0.22)]"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-serif text-xl text-[#1E1614]">
                      {guest.guest_name}
                    </h4>
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[10px] font-semibold ${statusBadgeStyle(
                        guest.invite_status
                      )}`}
                    >
                      {guest.invite_status}
                    </span>
                    {guest.is_outstation && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-semibold">
                        <Plane className="w-3 h-3" />
                        Outstation
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#5C4F47]">
                    {guest.side} · {guest.category} · Est.{' '}
                    {guest.expected_headcount} guests
                    {guest.phone ? ` · ${guest.phone}` : ''}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {(guest.invited_functions || []).map((fn) => (
                      <span
                        key={fn}
                        className="px-2 py-0.5 rounded-md bg-[#F3EBE0] border border-[#C59B27]/35 text-[10px] font-medium text-[#7A1620]"
                      >
                        {fn}
                      </span>
                    ))}
                  </div>

                  {rsvp && (
                    <div className="mt-1.5 p-2.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/30 text-[11px] text-[#1E1614] space-y-0.5">
                      <p>
                        <strong>RSVP:</strong> {rsvp.attending_status}
                        {rsvp.attending_status !== 'No'
                          ? ` · ${rsvp.confirmed_adults} Adults + ${rsvp.confirmed_kids} Kids · ${rsvp.dietary_preference}`
                          : ''}
                      </p>
                      {rsvp.travel_details && (
                        <p className="text-[#5C4F47]">
                          Arrival: {rsvp.arrival_datetime || 'TBD'} ·{' '}
                          {rsvp.travel_details}
                          {rsvp.pickup_needed ? ' (Pickup Requested)' : ''}
                        </p>
                      )}
                      {rsvp.message_for_couple && (
                        <p className="italic text-[#5C4F47]">
                          &ldquo;{rsvp.message_for_couple}&rdquo;
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleSendWhatsAppInvite(guest)}
                    className="h-9 px-3.5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5" />
                    <span>Send on WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyInviteLink(guest)}
                    className="h-9 px-3 rounded-xl bg-[#F3EBE0] hover:bg-[#EADDCB] border border-[#C59B27]/45 text-xs font-medium text-[#1E1614] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#7A1620]" />
                    )}
                    <span>{isCopied ? 'Copied' : 'Copy Link'}</span>
                  </button>

                  <a
                    href={buildPersonalInviteUrl(guest.invite_token)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Preview invite card"
                    className="h-9 px-2.5 rounded-xl border border-[#C59B27]/40 bg-[#FBF7F0] hover:bg-[#F3EBE0] text-[#5C4F47] inline-flex items-center justify-center"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </a>

                  <button
                    type="button"
                    onClick={() => openEditGuestModal(guest)}
                    title="Edit guest"
                    className="h-9 px-2.5 rounded-xl border border-[#C59B27]/40 bg-[#FBF7F0] hover:bg-[#F3EBE0] text-[#1E1614] inline-flex items-center justify-center cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDeleteGuest(guest)}
                    title="Remove guest"
                    className="h-9 px-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 inline-flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* MODAL 1: ADD / EDIT GUEST */}
      {guestModalOpen && (
        <div
          onClick={() => setGuestModalOpen(false)}
          className="fixed inset-0 z-[90] bg-[#1E1614]/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={(e) => void handleSaveGuest(e)}
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/55 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#C59B27]/25">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                  Digital Invitation Guest
                </p>
                <h4 className="font-serif text-2xl text-[#1E1614]">
                  {editingGuestId ? 'Edit Guest Details' : 'Add New Guest / Family'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setGuestModalOpen(false)}
                className="p-1.5 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C4F47] font-medium mb-1">
                  Guest / Family Name *
                </label>
                <input
                  type="text"
                  required
                  value={gName}
                  onChange={(e) => setGName(e.target.value)}
                  placeholder="e.g. Mr. & Mrs. Sharma & Family"
                  className="w-full h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C4F47] font-medium mb-1">
                    WhatsApp Phone
                  </label>
                  <input
                    type="tel"
                    value={gPhone}
                    onChange={(e) => setGPhone(e.target.value)}
                    placeholder="e.g. 9871211995"
                    className="w-full h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C4F47] font-medium mb-1">
                    Expected Headcount
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={gHeadcount}
                    onChange={(e) => setGHeadcount(Number(e.target.value) || 1)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C4F47] font-medium mb-1">
                    Wedding Side
                  </label>
                  <select
                    value={gSide}
                    onChange={(e) => setGSide(e.target.value as GuestSide)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40"
                  >
                    {SIDE_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C4F47] font-medium mb-1">
                    Category
                  </label>
                  <select
                    value={gCategory}
                    onChange={(e) =>
                      setGCategory(e.target.value as GuestCategory)
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gOutstation}
                  onChange={(e) => setGOutstation(e.target.checked)}
                  className="accent-[#7A1620] w-4 h-4"
                />
                <span>
                  <strong>Outstation Guest</strong> (collect flight/train &amp;
                  airport pickup details in RSVP)
                </span>
              </label>

              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#5C4F47] font-medium mb-2">
                  Invited Functions *
                </p>
                <div className="flex flex-wrap gap-2">
                  {availableFunctionNames.map((fn) => {
                    const checked = gFunctions.includes(fn);
                    return (
                      <button
                        key={fn}
                        type="button"
                        onClick={() =>
                          setGFunctions((prev) =>
                            checked
                              ? prev.filter((item) => item !== fn)
                              : [...prev, fn]
                          )
                        }
                        className={`px-3 py-1.5 rounded-full border text-xs font-medium cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                            : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#5C4F47]'
                        }`}
                      >
                        {fn}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGuestModalOpen(false)}
                className="h-10 px-4 rounded-xl border border-[#C59B27]/40 text-xs font-medium text-[#5C4F47] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingGuest}
                className="h-10 px-5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {savingGuest && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{editingGuestId ? 'Save Changes' : 'Add Guest'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: CONFIGURE WEDDING FUNCTIONS & ITINERARY */}
      {itineraryOpen && (
        <div
          onClick={() => setItineraryOpen(false)}
          className="fixed inset-0 z-[90] bg-[#1E1614]/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={(e) => void handleSaveItinerary(e)}
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/55 p-6 space-y-5 shadow-2xl text-xs"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#C59B27]/25">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                  Digital Invite Schedule
                </p>
                <h4 className="font-serif text-2xl text-[#1E1614]">
                  Wedding Functions &amp; Itinerary
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setItineraryOpen(false)}
                className="p-1.5 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C4F47] font-medium mb-1">
                Custom Invite Link Slug (e.g. arjun-riya-2026)
              </label>
              <input
                type="text"
                value={draftSlug}
                onChange={(e) => setDraftSlug(e.target.value)}
                placeholder="arjun-riya-2026"
                className="w-full max-w-sm h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40"
              />
            </div>

            <div className="space-y-3">
              {draftFunctions.map((fn, idx) => (
                <div
                  key={fn.id}
                  className="p-4 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={fn.name}
                      onChange={(e) =>
                        setDraftFunctions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, name: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Function Name (e.g. Haldi)"
                      className="h-9 px-3 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40 font-semibold text-[#7A1620]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraftFunctions((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      className="text-rose-700 hover:underline text-[11px] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="date"
                      value={fn.date}
                      onChange={(e) =>
                        setDraftFunctions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, date: e.target.value } : item
                          )
                        )
                      }
                      className="h-9 px-3 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40"
                    />
                    <input
                      type="text"
                      value={fn.time}
                      onChange={(e) =>
                        setDraftFunctions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, time: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Time (e.g. 11:00 AM onwards)"
                      className="h-9 px-3 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40"
                    />
                    <input
                      type="text"
                      value={fn.dress_code}
                      onChange={(e) =>
                        setDraftFunctions((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, dress_code: e.target.value }
                              : item
                          )
                        )
                      }
                      placeholder="Dress Code (e.g. Marigold Yellow)"
                      className="h-9 px-3 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={fn.venue_name}
                      onChange={(e) =>
                        setDraftFunctions((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, venue_name: e.target.value }
                              : item
                          )
                        )
                      }
                      placeholder="Venue Name (e.g. Poolside Courtyard)"
                      className="h-9 px-3 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40"
                    />
                    <input
                      type="url"
                      value={fn.maps_url}
                      onChange={(e) =>
                        setDraftFunctions((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, maps_url: e.target.value }
                              : item
                          )
                        )
                      }
                      placeholder="Google Maps Link (https://maps.google.com/...)"
                      className="h-9 px-3 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40"
                    />
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  setDraftFunctions((prev) => [
                    ...prev,
                    {
                      id: `fn-${Date.now()}`,
                      name: '',
                      date: weddingDate ?? '',
                      time: '',
                      venue_name: '',
                      maps_url: '',
                      dress_code: '',
                    },
                  ])
                }
                className="px-3.5 py-2 rounded-xl border border-[#C59B27]/45 bg-[#F3EBE0] text-xs font-medium text-[#1E1614] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Custom Function</span>
              </button>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setItineraryOpen(false)}
                className="h-10 px-4 rounded-xl border border-[#C59B27]/40 text-xs font-medium text-[#5C4F47] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingFunctions}
                className="h-10 px-5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {savingFunctions && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>Save Itinerary</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
