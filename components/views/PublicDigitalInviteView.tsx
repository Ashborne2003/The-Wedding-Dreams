'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  Loader2,
  MapPin,
  Minus,
  Plane,
  Plus,
  Shirt,
  Sparkles,
  Ticket,
  Utensils,
} from 'lucide-react';
import type {
  AttendingStatus,
  DietaryPreference,
  WeddingFunctionItem,
} from '@/lib/clientPortalTypes';

interface PublicInviteRsvp {
  attending_status: AttendingStatus;
  confirmed_adults: number;
  confirmed_kids: number;
  dietary_preference: DietaryPreference;
  arrival_datetime: string | null;
  travel_details: string | null;
  pickup_needed: boolean;
  message_for_couple: string | null;
  submitted_at: string;
}

interface PublicInviteData {
  couple_name: string;
  wedding_date: string;
  wedding_city: string | null;
  invite_slug: string;
  guest_name: string;
  side: string;
  category: string;
  is_outstation: boolean;
  expected_headcount: number;
  invited_functions: string[];
  invite_status: string;
  wedding_functions: WeddingFunctionItem[];
  rsvp: PublicInviteRsvp | null;
}

const DIETARY_OPTIONS: DietaryPreference[] = [
  'Veg',
  'Non-Veg',
  'Jain',
  'Mixed',
];

function formatDateReadable(dateStr?: string | null): string {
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
  if (!dateStr) return { label: 'Soon', sublabel: 'Save the Date' };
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
    return { label: `${diffDays} Days`, sublabel: 'To Go' };
  }
  if (diffDays === 1) return { label: 'Tomorrow', sublabel: 'Countdown' };
  if (diffDays === 0) return { label: 'Today', sublabel: 'Celebration Day' };
  return { label: 'Celebrated', sublabel: 'With Love' };
}

function buildGoogleCalendarUrl(
  coupleName: string,
  fn: WeddingFunctionItem,
  fallbackDate?: string | null,
  fallbackCity?: string | null
): string {
  const datePart = (fn.date || fallbackDate || '').replace(/-/g, '');
  const startDate =
    datePart.length === 8 ? `${datePart}T110000` : '20261201T110000';
  const endDate =
    datePart.length === 8 ? `${datePart}T150000` : '20261201T150000';
  const title = `${coupleName} — ${fn.name}`;
  const location = [fn.venue_name, fallbackCity].filter(Boolean).join(', ');
  const details = [
    `Cordially invited to ${fn.name} celebrating ${coupleName}.`,
    fn.time ? `Time: ${fn.time}` : '',
    fn.dress_code ? `Dress Code: ${fn.dress_code}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${startDate}/${endDate}`,
    location,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function PublicDigitalInviteView({
  slug,
  token,
}: {
  slug: string;
  token: string;
}) {
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [invite, setInvite] = useState<PublicInviteData | null>(null);

  // RSVP form state
  const [attending, setAttending] = useState<AttendingStatus>('Yes');
  const [adults, setAdults] = useState(2);
  const [kids, setKids] = useState(0);
  const [dietary, setDietary] = useState<DietaryPreference>('Veg');
  const [arrivalDatetime, setArrivalDatetime] = useState('');
  const [travelDetails, setTravelDetails] = useState('');
  const [pickupNeeded, setPickupNeeded] = useState(false);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showPass, setShowPass] = useState(false);
  const [justSubmittedNotice, setJustSubmittedNotice] = useState<string | null>(
    null
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    void (async () => {
      try {
        const res = await fetch(
          `/api/invite/${encodeURIComponent(slug)}/${encodeURIComponent(token)}`,
          { cache: 'no-store' }
        );
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          invite?: PublicInviteData;
        };
        if (cancelled) return;
        if (!res.ok || !json.ok || !json.invite) {
          setNotFound(true);
          return;
        }
        const loaded = json.invite;
        setInvite(loaded);

        if (loaded.rsvp) {
          setAttending(loaded.rsvp.attending_status);
          setAdults(loaded.rsvp.confirmed_adults ?? 0);
          setKids(loaded.rsvp.confirmed_kids ?? 0);
          setDietary(loaded.rsvp.dietary_preference ?? 'Veg');
          setArrivalDatetime(loaded.rsvp.arrival_datetime ?? '');
          setTravelDetails(loaded.rsvp.travel_details ?? '');
          setPickupNeeded(Boolean(loaded.rsvp.pickup_needed));
          setMessage(loaded.rsvp.message_for_couple ?? '');
          if (loaded.rsvp.attending_status === 'Yes') {
            setShowPass(true);
          }
        } else {
          setAdults(Math.max(1, loaded.expected_headcount || 2));
        }
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, token]);

  // Build visible function cards: prefer configured wedding_functions, fallback cleanly to invited_functions
  const functionCards = useMemo(() => {
    if (!invite) return [];
    if (invite.wedding_functions && invite.wedding_functions.length > 0) {
      return invite.wedding_functions;
    }
    return (invite.invited_functions || []).map((name, idx) => ({
      id: `fallback-${idx}`,
      name,
      date: invite.wedding_date,
      time: '',
      venue_name: invite.wedding_city || '',
      maps_url: '',
      dress_code: '',
    }));
  }, [invite]);

  const handleSubmitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invite) return;
    setSubmitError(null);
    setJustSubmittedNotice(null);
    setSubmitting(true);

    try {
      const res = await fetch(
        `/api/invite/${encodeURIComponent(slug)}/${encodeURIComponent(token)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            attending_status: attending,
            confirmed_adults: attending === 'No' ? 0 : adults,
            confirmed_kids: attending === 'No' ? 0 : kids,
            dietary_preference: dietary,
            arrival_datetime:
              attending !== 'No' && invite.is_outstation
                ? arrivalDatetime.trim()
                : null,
            travel_details:
              attending !== 'No' && invite.is_outstation
                ? travelDetails.trim()
                : null,
            pickup_needed:
              attending !== 'No' && invite.is_outstation ? pickupNeeded : false,
            message_for_couple: message.trim() || null,
          }),
        }
      );

      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        rsvp?: PublicInviteRsvp;
        invite_status?: string;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.rsvp) {
        setSubmitError(json.error || 'Could not save your RSVP. Please retry.');
        return;
      }

      setInvite((prev) =>
        prev
          ? {
              ...prev,
              invite_status: json.invite_status ?? prev.invite_status,
              rsvp: json.rsvp!,
            }
          : prev
      );

      if (attending === 'Yes') {
        setShowPass(true);
      } else {
        setShowPass(false);
        setJustSubmittedNotice(
          attending === 'No'
            ? 'Thank you for letting us know. Your warm wishes are treasured!'
            : 'Thank you! Your tentative RSVP has been noted for the couple.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF7F0] flex flex-col items-center justify-center p-6 text-sm text-[#5C4F47] gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#7A1620]" />
        <span>Unfolding your royal invitation...</span>
      </div>
    );
  }

  if (notFound || !invite) {
    return (
      <div className="min-h-screen bg-[#FBF7F0] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/50 p-8 text-center space-y-5 shadow-xl">
          <div className="relative w-16 h-16 mx-auto">
            <img
              src="/images/elephant-logo.png"
              alt="The Wedding Dreams® Crest"
              className="w-16 h-16 object-contain"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none select-none absolute -top-0.5 -right-2 text-[10px] font-serif font-semibold leading-none text-[#C59B27]"
            >
              ®
            </span>
          </div>
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#7A1620] font-semibold">
              Royal Invitation
            </p>
            <h1 className="font-serif text-3xl text-[#1E1614]">
              Invitation Not Found
            </h1>
            <p className="text-sm text-[#5C4F47] leading-relaxed">
              This invitation link appears invalid or has been updated. Please reach out to the couple for your latest personal link.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#7A1620] text-[#FBF7F0] text-xs uppercase tracking-[0.16em] font-semibold"
          >
            The Wedding Dreams®
          </Link>
        </div>
      </div>
    );
  }

  const countdown = computeCountdown(invite.wedding_date);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF7F0] text-[#1E1614]">
      {/* ROYAL WELCOME HERO */}
      <header className="relative bg-gradient-to-b from-[#3A0A12] via-[#55111D] to-[#2C070D] text-[#FBF7F0] pt-10 pb-14 sm:pt-14 sm:pb-18 px-4 border-b-2 border-[#C59B27]/55 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_top,#C59B27_0%,transparent_60%)]"
        />

        <div className="relative max-w-3xl mx-auto text-center space-y-5">
          {/* Branded Crest */}
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto rounded-full bg-[#FBF7F0]/10 border border-[#E6C567]/50 p-2.5 flex items-center justify-center shadow-[0_0_40px_-10px_rgba(230,197,103,0.45)]">
            <img
              src="/images/elephant-logo.png"
              alt="The Wedding Dreams® Royal Crest"
              className="w-full h-full object-contain"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none select-none absolute top-0.5 -right-2 text-[11px] font-serif font-semibold leading-none text-[#E6C567]"
            >
              ®
            </span>
          </div>

          <p className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-[#FBF7F0]/10 border border-[#E6C567]/40 text-[10px] sm:text-[11px] uppercase tracking-[0.24em] text-[#E6C567] font-semibold">
            <Sparkles className="w-3 h-3" />
            <span>Personal Royal Invitation</span>
          </p>

          <div className="space-y-2">
            <p className="text-sm sm:text-base text-[#E6C567] font-medium tracking-wide">
              Warmest Greetings, {invite.guest_name}
            </p>
            <p className="text-xs sm:text-sm uppercase tracking-[0.2em] text-[#FBF7F0]/80">
              You are cordially invited to celebrate the wedding of
            </p>
            <h1 className="font-serif text-4xl sm:text-6xl font-normal tracking-tight text-[#FBF7F0] leading-[1.08]">
              {invite.couple_name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#FBF7F0]/90 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#E6C567]" />
              {formatDateReadable(invite.wedding_date)}
            </span>
            {invite.wedding_city && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#E6C567]" />
                {invite.wedding_city}
              </span>
            )}
          </div>

          {/* Live Countdown Pill */}
          <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-2xl bg-[#FBF7F0]/10 border border-[#E6C567]/45 backdrop-blur-sm">
            <span className="font-serif text-2xl sm:text-3xl text-[#E6C567] leading-none">
              {countdown.label}
            </span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-[#FBF7F0]/80 text-left">
              {countdown.sublabel}
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
        {/* PERSONALIZED FUNCTION ITINERARY */}
        <section className="space-y-6">
          <div className="text-center space-y-2">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#7A1620] font-semibold">
              Curated For Your Presence
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614]">
              Celebration Itinerary
            </h2>
            <p className="text-xs sm:text-sm text-[#5C4F47] max-w-md mx-auto">
              Ceremonies and festivities specially awaiting you with our warmest hospitality.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {functionCards.map((fn) => {
              const mapsHref = fn.maps_url
                ? fn.maps_url
                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    [fn.venue_name, invite.wedding_city]
                      .filter(Boolean)
                      .join(', ') || 'India'
                  )}`;
              const gcalHref = buildGoogleCalendarUrl(
                invite.couple_name,
                fn,
                invite.wedding_date,
                invite.wedding_city
              );

              return (
                <article
                  key={fn.id}
                  className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/45 p-5 sm:p-6 shadow-[0_16px_38px_-26px_rgba(30,22,20,0.24)] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                          Ceremony
                        </p>
                        <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                          {fn.name}
                        </h3>
                      </div>

                      {fn.dress_code && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F3EBE0] border border-[#C59B27]/45 text-[10px] font-semibold text-[#7A1620] shrink-0">
                          <Shirt className="w-3 h-3 text-[#C59B27]" />
                          <span>{fn.dress_code}</span>
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5 text-xs sm:text-sm text-[#5C4F47]">
                      <p className="inline-flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#C59B27] shrink-0" />
                        <span>
                          {formatDateReadable(fn.date || invite.wedding_date)}
                        </span>
                      </p>
                      {fn.time && (
                        <p className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-[#C59B27] shrink-0" />
                          <span>{fn.time}</span>
                        </p>
                      )}
                      {(fn.venue_name || invite.wedding_city) && (
                        <p className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-[#C59B27] shrink-0" />
                          <span>
                            {fn.venue_name || invite.wedding_city}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#C59B27]/20">
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-3 rounded-xl bg-[#F3EBE0] hover:bg-[#EADDCB] border border-[#C59B27]/45 text-[11px] font-semibold text-[#1E1614] inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#7A1620]" />
                      <span>Google Maps</span>
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </a>

                    <a
                      href={gcalHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-3 rounded-xl bg-[#FBF7F0] hover:bg-[#F3EBE0] border border-[#C59B27]/45 text-[11px] font-semibold text-[#1E1614] inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <CalendarPlus className="w-3.5 h-3.5 text-[#7A1620]" />
                      <span>Add to Calendar</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* INTERACTIVE RSVP OR DIGITAL VIP E-PASS CONFIRMATION */}
        <section className="max-w-2xl mx-auto">
          {showPass && invite.rsvp?.attending_status === 'Yes' ? (
            /* DIGITAL VIP E-PASS CONFIRMATION */
            <div className="rounded-2xl bg-gradient-to-br from-[#3A0A12] via-[#58121E] to-[#26060B] text-[#FBF7F0] border-2 border-[#C59B27]/70 p-6 sm:p-8 shadow-2xl space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-[#E6C567]/30 pb-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#E6C567] font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Digital Wedding Pass</span>
                  </span>
                  <h2 className="font-serif text-2xl sm:text-4xl text-[#FBF7F0] mt-1">
                    Your RSVP is Confirmed — Digital Wedding Pass
                  </h2>
                </div>
                <Ticket className="w-8 h-8 text-[#E6C567] shrink-0" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div className="p-4 rounded-xl bg-[#FBF7F0]/10 border border-[#E6C567]/30">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6C567]">
                    Honoured Guest
                  </p>
                  <p className="font-serif text-xl text-[#FBF7F0] mt-1">
                    {invite.guest_name}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#FBF7F0]/10 border border-[#E6C567]/30">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6C567]">
                    Confirmed Party
                  </p>
                  <p className="font-serif text-xl text-[#FBF7F0] mt-1">
                    {invite.rsvp.confirmed_adults} Adults +{' '}
                    {invite.rsvp.confirmed_kids} Kids
                  </p>
                  <p className="text-[11px] text-[#FBF7F0]/75 mt-0.5">
                    Dietary: {invite.rsvp.dietary_preference}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6C567]">
                  Invited Celebrations
                </p>
                <div className="flex flex-wrap gap-2">
                  {(invite.invited_functions || []).map((fn) => (
                    <span
                      key={fn}
                      className="px-3 py-1 rounded-full bg-[#FBF7F0]/15 border border-[#E6C567]/45 text-xs font-medium text-[#FBF7F0]"
                    >
                      {fn}
                    </span>
                  ))}
                </div>
              </div>

              {invite.rsvp.travel_details && (
                <div className="p-3.5 rounded-xl bg-black/25 border border-[#E6C567]/25 text-xs text-[#FBF7F0]/90">
                  <strong>Travel Note:</strong>{' '}
                  {invite.rsvp.arrival_datetime || 'Arrival TBD'} ·{' '}
                  {invite.rsvp.travel_details}
                  {invite.rsvp.pickup_needed
                    ? ' · Airport/Station Pickup Requested'
                    : ''}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E6C567]/25">
                <p className="text-[11px] text-[#FBF7F0]/75">
                  We eagerly await celebrating with you!
                </p>
                <button
                  type="button"
                  onClick={() => setShowPass(false)}
                  className="px-4 py-2 rounded-xl border border-[#E6C567]/50 bg-[#FBF7F0]/10 hover:bg-[#FBF7F0]/20 text-xs font-medium text-[#FBF7F0] cursor-pointer"
                >
                  Update RSVP Details
                </button>
              </div>
            </div>
          ) : (
            /* INTERACTIVE RSVP FORM */
            <form
              onSubmit={(e) => void handleSubmitRsvp(e)}
              className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/50 p-6 sm:p-8 shadow-[0_22px_55px_-28px_rgba(30,22,20,0.25)] space-y-6"
            >
              <div className="text-center space-y-1.5 border-b border-[#C59B27]/25 pb-5">
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#7A1620] font-semibold">
                  Kindly Respond
                </p>
                <h2 className="font-serif text-3xl text-[#1E1614]">
                  RSVP for {invite.couple_name}
                </h2>
                <p className="text-xs text-[#5C4F47]">
                  Please confirm your presence so our hospitality concierge can curate your stay and dining.
                </p>
              </div>

              {justSubmittedNotice && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 text-center">
                  {justSubmittedNotice}
                </div>
              )}

              {submitError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {submitError}
                </div>
              )}

              {/* Attending Selector */}
              <div className="space-y-2">
                <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5C4F47] font-semibold">
                  Will you grace us with your presence? *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      { value: 'Yes', label: 'Joyfully Accepts' },
                      { value: 'Maybe', label: 'Maybe' },
                      { value: 'No', label: 'Regretfully Declines' },
                    ] as { value: AttendingStatus; label: string }[]
                  ).map((opt) => {
                    const active = attending === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setAttending(opt.value)}
                        className={`h-11 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0] shadow-sm'
                            : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#1E1614] hover:bg-[#F3EBE0]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {attending !== 'No' && (
                <>
                  {/* Adults & Kids Counters */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-[#1E1614]">
                          Adults
                        </p>
                        <p className="text-[11px] text-[#5C4F47]">
                          12+ years
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setAdults((n) => Math.max(1, n - 1))}
                          className="w-8 h-8 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/45 flex items-center justify-center cursor-pointer"
                          aria-label="Decrease adults"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center font-semibold text-sm tabular-nums">
                          {adults}
                        </span>
                        <button
                          type="button"
                          onClick={() => setAdults((n) => Math.min(20, n + 1))}
                          className="w-8 h-8 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/45 flex items-center justify-center cursor-pointer"
                          aria-label="Increase adults"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-[#1E1614]">
                          Children
                        </p>
                        <p className="text-[11px] text-[#5C4F47]">
                          Under 12 years
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setKids((n) => Math.max(0, n - 1))}
                          className="w-8 h-8 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/45 flex items-center justify-center cursor-pointer"
                          aria-label="Decrease kids"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center font-semibold text-sm tabular-nums">
                          {kids}
                        </span>
                        <button
                          type="button"
                          onClick={() => setKids((n) => Math.min(15, n + 1))}
                          className="w-8 h-8 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/45 flex items-center justify-center cursor-pointer"
                          aria-label="Increase kids"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Dietary Preference */}
                  <div className="space-y-2">
                    <label className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#5C4F47] font-semibold">
                      <Utensils className="w-3.5 h-3.5 text-[#C59B27]" />
                      <span>Dietary Preference</span>
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {DIETARY_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setDietary(opt)}
                          className={`h-10 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                            dietary === opt
                              ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                              : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#1E1614]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Conditional Outstation Travel Section */}
                  {invite.is_outstation && (
                    <div className="p-4 sm:p-5 rounded-2xl bg-[#F3EBE0]/80 border border-[#C59B27]/45 space-y-3.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#7A1620]">
                        <Plane className="w-4 h-4 text-[#C59B27]" />
                        <span>Outstation Travel &amp; Hospitality</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block text-[11px] text-[#5C4F47] font-medium mb-1">
                            Arrival Date &amp; Time
                          </label>
                          <input
                            type="text"
                            value={arrivalDatetime}
                            onChange={(e) => setArrivalDatetime(e.target.value)}
                            placeholder="e.g. 14 Nov · 10:30 AM"
                            className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/40"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-[#5C4F47] font-medium mb-1">
                            Flight / Train Number
                          </label>
                          <input
                            type="text"
                            value={travelDetails}
                            onChange={(e) => setTravelDetails(e.target.value)}
                            placeholder="e.g. Indigo 6E-2045 / Shatabdi"
                            className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/40"
                          />
                        </div>
                      </div>

                      <label className="flex items-center gap-2.5 text-xs text-[#1E1614] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pickupNeeded}
                          onChange={(e) => setPickupNeeded(e.target.checked)}
                          className="accent-[#7A1620] w-4 h-4"
                        />
                        <span>
                          <strong>Airport / Railway Station Pickup Needed?</strong>{' '}
                          (Our chauffeur concierge will coordinate)
                        </span>
                      </label>
                    </div>
                  )}
                </>
              )}

              {/* Message for Couple */}
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5C4F47] font-semibold mb-1.5">
                  Blessings / Message for the Couple (Optional)
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share your warm wishes or any special note for the couple..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614] focus:outline-none focus:border-[#7A1620] resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs uppercase tracking-[0.18em] font-semibold transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2 shadow-md"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Heart className="w-4 h-4" />
                )}
                <span>Confirm RSVP</span>
              </button>
            </form>
          )}
        </section>
      </main>

      {/* Branded Footer */}
      <footer className="bg-[#FBF7F0] border-t border-[#C59B27]/35 py-8 text-center px-4">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5C4F47]">
          <p className="font-serif text-base text-[#1E1614]">
            The Wedding Dreams®
          </p>
          <p>Bespoke Digital Invitations &amp; Guest Hospitality</p>
          <Link href="/" className="text-[#7A1620] font-medium hover:underline">
            theweddingdreams.in
          </Link>
        </div>
      </footer>
    </div>
  );
}
