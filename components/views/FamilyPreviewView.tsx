'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  Heart,
  Image as ImageIcon,
  Loader2,
  Lock,
  MapPin,
  Sparkles,
} from 'lucide-react';
import type {
  EventChecklistItem,
  EventDecorUpdate,
  EventProposal,
} from '@/lib/clientPortalTypes';

interface PublicFamilyEvent {
  id: string;
  couple_name: string;
  wedding_date: string;
  wedding_city: string | null;
  status: string;
}

interface FamilyPayload {
  ok?: boolean;
  readOnly?: boolean;
  event?: PublicFamilyEvent;
  checklist?: EventChecklistItem[];
  proposals?: EventProposal[];
  decorUpdates?: EventDecorUpdate[];
  error?: string;
}

type FamilyTab = 'checklist' | 'proposals' | 'decor';

const CORE_FUNCTIONS = ['All', 'Haldi', 'Mehendi', 'Sangeet', 'Wedding', 'Reception'];
const DECOR_FUNCTIONS = [
  'All',
  'General',
  'Haldi',
  'Mehendi',
  'Sangeet',
  'Wedding',
  'Reception',
];

function formatWeddingDate(dateStr?: string | null): string {
  if (!dateStr) return 'Date to be announced';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function computeCountdown(dateStr?: string | null): {
  label: string;
  sublabel: string;
} {
  if (!dateStr) {
    return { label: '—', sublabel: 'Date Pending' };
  }
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) {
    return { label: dateStr, sublabel: 'Celebration Date' };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays > 1) {
    return { label: `${diffDays} Days`, sublabel: 'Until Celebrations' };
  }
  if (diffDays === 1) {
    return { label: 'Tomorrow', sublabel: 'Final Countdown' };
  }
  if (diffDays === 0) {
    return { label: 'Today', sublabel: 'Celebration Day' };
  }
  return { label: 'Celebrated', sublabel: 'Happily Ever After' };
}

export function FamilyPreviewView({ token }: { token: string }) {
  const [loading, setLoading] = useState(true);
  const [inactive, setInactive] = useState(false);
  const [data, setData] = useState<{
    event: PublicFamilyEvent | null;
    checklist: EventChecklistItem[];
    proposals: EventProposal[];
    decorUpdates: EventDecorUpdate[];
  }>({
    event: null,
    checklist: [],
    proposals: [],
    decorUpdates: [],
  });

  const [activeTab, setActiveTab] = useState<FamilyTab>('checklist');
  const [checklistFn, setChecklistFn] = useState<string>('All');
  const [decorFn, setDecorFn] = useState<string>('All');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setInactive(false);

    void (async () => {
      try {
        const res = await fetch(
          `/api/family/${encodeURIComponent(token)}`,
          { cache: 'no-store' }
        );
        const json = (await res.json().catch(() => ({}))) as FamilyPayload;
        if (cancelled) return;

        if (!res.ok || !json.ok || !json.event) {
          setInactive(true);
          return;
        }

        setData({
          event: json.event,
          checklist: Array.isArray(json.checklist) ? json.checklist : [],
          proposals: Array.isArray(json.proposals) ? json.proposals : [],
          decorUpdates: Array.isArray(json.decorUpdates)
            ? json.decorUpdates
            : [],
        });
      } catch {
        if (!cancelled) setInactive(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const countdown = computeCountdown(data.event?.wedding_date);

  const progress = useMemo(() => {
    const total = data.checklist.length;
    if (total === 0) return { completed: 0, total: 0, percent: 0 };
    const completed = data.checklist.filter(
      (item) => item.status === 'Completed'
    ).length;
    return {
      completed,
      total,
      percent: Math.round((completed / total) * 100),
    };
  }, [data.checklist]);

  const checklistFunctions = useMemo(() => {
    const set = new Set<string>(CORE_FUNCTIONS);
    for (const item of data.checklist) {
      if (item.function_name) set.add(item.function_name);
    }
    return Array.from(set);
  }, [data.checklist]);

  const filteredChecklist = useMemo(() => {
    if (checklistFn === 'All') return data.checklist;
    return data.checklist.filter(
      (c) => c.function_name.toLowerCase() === checklistFn.toLowerCase()
    );
  }, [data.checklist, checklistFn]);

  const decorFunctions = useMemo(() => {
    const set = new Set<string>(DECOR_FUNCTIONS);
    for (const item of data.decorUpdates) {
      if (item.function_name) set.add(item.function_name);
    }
    return Array.from(set);
  }, [data.decorUpdates]);

  const filteredDecor = useMemo(() => {
    if (decorFn === 'All') return data.decorUpdates;
    return data.decorUpdates.filter(
      (d) => d.function_name.toLowerCase() === decorFn.toLowerCase()
    );
  }, [data.decorUpdates, decorFn]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF7F0] text-[#1E1614]">
      {/* Branded Minimal Header */}
      <header className="bg-[#FFFDF9]/95 backdrop-blur-md border-b border-[#C59B27]/35">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          <Link href="/" className="relative inline-flex items-center pr-2.5 min-w-0">
            <img
              src="/images/logo-full-bg-rem.png"
              alt="The Wedding Dreams®"
              className="h-10 sm:h-12 w-auto object-contain"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none select-none absolute top-0 right-0 text-[10px] font-serif font-semibold leading-none text-[#C59B27]"
            >
              ®
            </span>
          </Link>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3EBE0] border border-[#C59B27]/45 text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#7A1620] font-semibold shrink-0">
            <Eye className="w-3.5 h-3.5 text-[#C59B27]" />
            <span>Read-Only Family View</span>
          </span>
        </div>
      </header>

      {loading ? (
        <main className="flex-1 flex flex-col items-center justify-center p-8 text-sm text-[#5C4F47] gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#7A1620]" />
          <span>Opening family wedding preview...</span>
        </main>
      ) : inactive || !data.event ? (
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="max-w-md w-full rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/45 shadow-[0_20px_50px_-28px_rgba(30,22,20,0.22)] p-8 text-center space-y-5">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F3EBE0] border border-[#C59B27]/40 flex items-center justify-center text-[#7A1620]">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                Family Preview
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                Link Unavailable
              </h1>
              <p className="text-sm text-[#5C4F47] leading-relaxed">
                This family preview link is currently inactive. Please ask the couple for an updated link.
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs uppercase tracking-[0.16em] font-semibold transition-colors"
            >
              <span>Visit The Wedding Dreams®</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </main>
      ) : (
        <main className="flex-1">
          {/* Top Royal Couple Banner */}
          <section className="relative bg-gradient-to-br from-[#3A0A12] via-[#55111D] to-[#26060A] text-[#FBF7F0] py-10 sm:py-14 border-b border-[#C59B27]/40 overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,#C59B27_0%,transparent_55%)]"
            />
            <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FBF7F0]/10 border border-[#E6C567]/40 text-[10px] uppercase tracking-[0.2em] text-[#E6C567] font-semibold mb-3">
                    <Sparkles className="w-3 h-3" />
                    <span>Read-Only Family Preview</span>
                  </span>
                  <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight text-[#FBF7F0]">
                    {data.event.couple_name}
                  </h1>
                  <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#FBF7F0]/85">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-[#E6C567]" />
                      {formatWeddingDate(data.event.wedding_date)}
                    </span>
                    {data.event.wedding_city && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#E6C567]" />
                        {data.event.wedding_city}
                      </span>
                    )}
                  </div>
                </div>

                {/* Live Wedding Countdown */}
                <div className="rounded-2xl bg-[#FBF7F0]/12 border border-[#E6C567]/45 px-6 py-4 text-center self-start md:self-auto shrink-0">
                  <p className="font-serif text-3xl sm:text-4xl text-[#E6C567] leading-none">
                    {countdown.label}
                  </p>
                  <p className="mt-1.5 text-[10px] uppercase tracking-[0.18em] text-[#FBF7F0]/80">
                    {countdown.sublabel}
                  </p>
                </div>
              </div>

              {/* Overall Planning Progress Bar */}
              <div className="max-w-2xl space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="uppercase tracking-[0.16em] text-[#FBF7F0]/80">
                    Overall Celebration Readiness
                  </span>
                  <span className="font-semibold text-[#E6C567] tabular-nums">
                    {progress.completed} / {progress.total} Milestones (
                    {progress.percent}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-black/30 overflow-hidden border border-[#E6C567]/25">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#C59B27] to-[#F3D77D] transition-all duration-500"
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 3 Clean Read-Only Tabs */}
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
            <nav
              aria-label="Family preview sections"
              className="flex flex-wrap sm:inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#F3EBE0] border border-[#C59B27]/35 shadow-sm w-full sm:w-auto"
            >
              {(
                [
                  {
                    id: 'checklist',
                    label: `Wedding Checklist (${data.checklist.length})`,
                    icon: ClipboardCheck,
                  },
                  {
                    id: 'proposals',
                    label: `Shortlisted Venues & Vendors (${data.proposals.length})`,
                    icon: Heart,
                  },
                  {
                    id: 'decor',
                    label: `Live Decor & Site Updates (${data.decorUpdates.length})`,
                    icon: ImageIcon,
                  },
                ] as {
                  id: FamilyTab;
                  label: string;
                  icon: React.ComponentType<{ className?: string }>;
                }[]
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium tracking-wide transition-all cursor-pointer ${
                      active
                        ? 'bg-[#7A1620] text-[#FBF7F0] shadow-sm'
                        : 'text-[#5C4F47] hover:text-[#1E1614] hover:bg-[#FBF7F0]/70'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* TAB 1: READ-ONLY WEDDING CHECKLIST */}
            {activeTab === 'checklist' && (
              <section className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-5 sm:p-7 space-y-5">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                      Ceremony Milestones
                    </p>
                    <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                      Wedding Checklist
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {checklistFunctions.map((fn) => (
                      <button
                        key={fn}
                        type="button"
                        onClick={() => setChecklistFn(fn)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                          checklistFn === fn
                            ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                            : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#5C4F47] hover:text-[#1E1614]'
                        }`}
                      >
                        {fn}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredChecklist.length === 0 ? (
                  <div className="p-8 text-center text-xs sm:text-sm text-[#5C4F47] bg-[#FBF7F0] rounded-xl border border-[#C59B27]/25">
                    No milestones listed under <strong>{checklistFn}</strong>{' '}
                    yet.
                  </div>
                ) : (
                  <div className="divide-y divide-[#C59B27]/20 border border-[#C59B27]/30 rounded-xl bg-[#FBF7F0]/50 overflow-hidden">
                    {filteredChecklist.map((item) => {
                      const isDone = item.status === 'Completed';
                      return (
                        <div
                          key={item.id}
                          className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.12em]">
                              <span className="px-2.5 py-0.5 rounded-full bg-[#F3EBE0] border border-[#C59B27]/45 text-[#7A1620] font-semibold">
                                {item.function_name}
                              </span>
                              {item.due_date && (
                                <span className="inline-flex items-center gap-1 text-[#5C4F47]">
                                  <Clock className="w-3 h-3 text-[#C59B27]" />
                                  {formatWeddingDate(item.due_date)}
                                </span>
                              )}
                            </div>

                            <p
                              className={`font-medium text-sm sm:text-base ${
                                isDone
                                  ? 'line-through text-[#5C4F47]'
                                  : 'text-[#1E1614]'
                              }`}
                            >
                              {item.title}
                            </p>
                            {item.description && (
                              <p className="text-xs text-[#5C4F47]">
                                {item.description}
                              </p>
                            )}
                          </div>

                          <span
                            className={`self-start sm:self-center shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold ${
                              isDone
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : item.status === 'In Progress'
                                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                                  : 'bg-[#FFFDF9] border-[#C59B27]/40 text-[#5C4F47]'
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            <span>{item.status}</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB 2: READ-ONLY SHORTLISTED VENUES & VENDORS */}
            {activeTab === 'proposals' && (
              <section className="space-y-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                    Curated Selections
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                    Shortlisted Venues &amp; Vendors
                  </h2>
                </div>

                {data.proposals.length === 0 ? (
                  <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/35 p-8 text-center text-sm text-[#5C4F47]">
                    No venue or vendor selections have been published yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {data.proposals.map((prop) => {
                      const statusBadgeClass =
                        prop.client_status === 'Approved'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : prop.client_status === 'Rejected'
                            ? 'bg-rose-50 border-rose-200 text-rose-800'
                            : prop.client_status === 'Changes Requested'
                              ? 'bg-amber-50 border-amber-200 text-amber-800'
                              : 'bg-[#F3EBE0] border-[#C59B27]/45 text-[#1E1614]';

                      return (
                        <article
                          key={prop.id}
                          className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/45 overflow-hidden shadow-[0_14px_34px_-24px_rgba(30,22,20,0.25)] flex flex-col"
                        >
                          <div className="relative aspect-[16/9] bg-[#F3EBE0]">
                            <img
                              src={
                                prop.image_url ||
                                '/images/hero-destination-palace.jpg'
                              }
                              alt={prop.title}
                              className="w-full h-full object-cover"
                            />
                            <span
                              className={`absolute top-3 right-3 px-3 py-1 rounded-full border text-[11px] font-semibold shadow-sm ${statusBadgeClass}`}
                            >
                              {prop.client_status}
                            </span>
                          </div>

                          <div className="p-5 sm:p-6 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] uppercase tracking-[0.16em] text-[#7A1620] font-semibold">
                                {prop.category}
                              </span>
                              {prop.price_estimate && (
                                <span className="text-xs font-semibold text-[#7A1620]">
                                  {prop.price_estimate}
                                </span>
                              )}
                            </div>

                            <h3 className="font-serif text-2xl text-[#1E1614]">
                              {prop.title}
                            </h3>

                            {prop.subtitle && (
                              <p className="text-xs text-[#5C4F47] inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-[#C59B27]" />
                                <span>{prop.subtitle}</span>
                              </p>
                            )}

                            {prop.planner_notes && (
                              <div className="p-3 rounded-xl bg-[#F3EBE0]/75 border border-[#C59B27]/30 text-xs text-[#1E1614] leading-relaxed">
                                <strong className="text-[#7A1620]">
                                  Atelier Note:
                                </strong>{' '}
                                {prop.planner_notes}
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB 3: READ-ONLY LIVE DECOR & SITE UPDATES */}
            {activeTab === 'decor' && (
              <section className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-5 sm:p-7 space-y-5">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                      Sneak Peeks &amp; Venue Prep
                    </p>
                    <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                      Live Decor &amp; Site Updates
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {decorFunctions.map((fn) => (
                      <button
                        key={fn}
                        type="button"
                        onClick={() => setDecorFn(fn)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                          decorFn === fn
                            ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                            : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#5C4F47] hover:text-[#1E1614]'
                        }`}
                      >
                        {fn}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredDecor.length === 0 ? (
                  <div className="p-8 text-center text-xs sm:text-sm text-[#5C4F47] bg-[#FBF7F0] rounded-xl border border-[#C59B27]/25">
                    No decor or site progress photos shared under{' '}
                    <strong>{decorFn}</strong> yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {filteredDecor.map((item) => (
                      <article
                        key={item.id}
                        className="rounded-2xl bg-[#FBF7F0]/65 border border-[#C59B27]/45 overflow-hidden shadow-[0_14px_34px_-24px_rgba(30,22,20,0.22)] flex flex-col"
                      >
                        <div className="relative aspect-[16/10] bg-[#F3EBE0]">
                          {item.media_type === 'video' ? (
                            <video
                              src={item.media_url}
                              controls
                              playsInline
                              className="w-full h-full object-cover bg-black"
                            />
                          ) : (
                            <img
                              src={item.media_url}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          )}
                          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#1E1614]/80 text-[#FBF7F0] text-[10px] uppercase tracking-[0.14em]">
                            {item.function_name}
                          </span>
                          {item.client_reaction && (
                            <span
                              className={`absolute top-3 right-3 px-3 py-1 rounded-full border text-[11px] font-semibold shadow-sm ${
                                item.client_reaction === 'Love It'
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : 'bg-amber-50 border-amber-200 text-amber-800'
                              }`}
                            >
                              {item.client_reaction}
                            </span>
                          )}
                        </div>

                        <div className="p-5 space-y-1.5">
                          <h3 className="font-serif text-2xl text-[#1E1614]">
                            {item.title}
                          </h3>
                          {item.caption && (
                            <p className="text-xs sm:text-sm text-[#5C4F47] leading-relaxed">
                              {item.caption}
                            </p>
                          )}
                          <p className="text-[11px] text-[#5C4F47]/80">
                            Shared by {item.uploaded_by_name || 'Studio Team'} ·{' '}
                            {new Date(item.created_at).toLocaleDateString(
                              'en-IN',
                              {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              }
                            )}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </main>
      )}

      {/* Branded Footer */}
      <footer className="bg-[#FBF7F0] border-t border-[#C59B27]/35 py-8 text-center px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5C4F47]">
          <p className="font-serif text-base text-[#1E1614]">
            The Wedding Dreams®
          </p>
          <p>
            Read-Only Family Preview · Crafted with Royal Heritage &amp; Bespoke Care
          </p>
          <Link
            href="/"
            className="text-[#7A1620] font-medium hover:underline"
          >
            theweddingdreams.in
          </Link>
        </div>
      </footer>
    </div>
  );
}
