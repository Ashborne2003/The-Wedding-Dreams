'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Flower2,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Youtube,
} from 'lucide-react';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { useTWDData } from '@/context/TWDDataContext';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import { runSubmissionGuard } from '@/lib/submission-guard';
import {
  DEFAULT_CONCIERGE_WHATSAPP,
  normalizeWhatsAppPhone,
} from '@/lib/whatsapp-utils';
import {
  CELEBRATION_THEMES,
  GUEST_COUNT_OPTIONS,
  LOCATIONS,
} from '@/lib/twd-types';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { CustomSelect } from '@/components/ui/CustomSelect';

const BUDGET_TIERS = [
  '₹25L – ₹50L',
  '₹50L – ₹75L',
  '₹75L – ₹1.5 Cr',
  '₹1.5 Cr – ₹3 Cr',
  '₹3 Cr+',
];

export function ContactView() {
  const {
    data,
    addLead,
    showToast,
    inquiryPrefill,
    clearInquiryPrefill,
    navigateTo,
  } = useTWDData();

  const primaryPhone = data.brand.primaryPhone?.trim() || '+91 98712 11995';
  const secondaryPhone = data.brand.secondaryPhone?.trim() || '+91 98104 69958';
  const conciergeEmail =
    data.brand.conciergeEmail?.trim() || 'theweddingdreams2004@gmail.com';
  const whatsappDigits =
    normalizeWhatsAppPhone(data.brand.whatsappNumber) ||
    DEFAULT_CONCIERGE_WHATSAPP;

  const [coupleName, setCoupleName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [blockedDateRanges, setBlockedDateRanges] = useState<
    { entry_date: string; end_date: string | null; entry_type: string }[]
  >([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/admin/availability?scope=public', {
          cache: 'no-store',
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          blockedRanges?: {
            entry_date: string;
            end_date: string | null;
            entry_type: string;
          }[];
        };
        if (!cancelled && res.ok && json.ok && Array.isArray(json.blockedRanges)) {
          setBlockedDateRanges(json.blockedRanges);
        }
      } catch {
        // Silent non-blocking enhancement
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const isSelectedDateReserved = useMemo(() => {
    if (!eventDate) return false;
    return blockedDateRanges.some((r) => {
      const end = r.end_date || r.entry_date;
      return eventDate >= r.entry_date && eventDate <= end;
    });
  }, [blockedDateRanges, eventDate]);
  const [location, setLocation] = useState(
    inquiryPrefill?.location || 'Udaipur Rajasthan'
  );
  const [guestCount, setGuestCount] = useState(
    inquiryPrefill?.guestCount || '300–700'
  );
  const [theme, setTheme] = useState(inquiryPrefill?.theme || 'Royal Heritage');
  const [budgetRange, setBudgetRange] = useState('₹75L – ₹1.5 Cr');
  const [interestedIn, setInterestedIn] = useState(
    inquiryPrefill?.interestedIn || 'Complete Wedding Planning'
  );
  const [message, setMessage] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedLeadId, setSubmittedLeadId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (coupleName.trim().length < 2) {
      nextErrors.coupleName = 'Please enter the couple or family name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please provide a valid email address.';
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      nextErrors.phone = 'Please enter a valid 10-digit mobile number';
    }
    if (!eventDate) {
      nextErrors.eventDate = 'Please choose an approximate celebration date.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !validate()) return;

    setIsSubmitting(true);
    const guard = await runSubmissionGuard('contact-form', turnstileToken);
    if (!guard.ok) {
      setIsSubmitting(false);
      setErrors((prev) => ({
        ...prev,
        rateLimit: guard.error || 'Submission blocked. Please try again.',
      }));
      return;
    }

    const saved = addLead({
      coupleName: coupleName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      eventDate,
      location,
      guestCount,
      theme,
      budgetRange,
      source: 'Contact',
      interestedIn: interestedIn.trim() || 'Complete Wedding Planning',
      message:
        message.trim() ||
        'Requesting a private consultation for upcoming wedding celebrations.',
    });

    setIsSubmitting(false);
    setSubmittedLeadId(saved.id);
    showToast(
      `Thank you, ${coupleName.trim()}. Your wedding inquiry for ${location} is now live in our CRM.`
    );
    clearInquiryPrefill();
  };

  const handleResetForm = () => {
    setCoupleName('');
    setEmail('');
    setPhone('');
    setEventDate('');
    setMessage('');
    setInterestedIn('Complete Wedding Planning');
    setSubmittedLeadId(null);
    setErrors({});
  };

  return (
    <div className="min-h-screen bg-[#FBF7F0] text-[#1E1614] pt-24">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#C59B27]/35 overflow-hidden bg-[#FFFDF9]">
          {/* Left Column: Soft Champagne Silk Concierge Dossier */}
          <div className="lg:col-span-5 bg-[#F3EBE0] text-[#1E1614] p-8 sm:p-12 flex flex-col justify-between space-y-12 border-b lg:border-b-0 lg:border-r border-[#C59B27]/30 rounded-2xl">
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-xs tracking-[0.16em] text-[#9E1B24] font-medium">
                <Flower2 className="w-3.5 h-3.5 text-[#D97B86]" />
                <span>Private Consultation · By Appointment</span>
              </div>
              <h1 className="font-serif text-4xl sm:text-5xl leading-[1.08] font-normal text-[#1E1614]">
                Begin Your{' '}
                <span className="italic text-[#9E1B24]">Wedding Dream</span>
              </h1>
              <p className="text-sm leading-relaxed text-[#5C4F47]">
                Share your destination vision, preferred dates, and celebration
                scale. Our senior wedding architects respond within 24 hours
                with a bespoke venue shortlist and production roadmap.
              </p>
            </div>

            <div className="space-y-6 border-t border-[#C59B27]/30 pt-8 text-sm">
              <div className="flex items-start gap-3.5">
                <MapPin className="w-4 h-4 text-[#C59B27] shrink-0 mt-1" />
                <div>
                  <p className="font-medium text-[#1E1614]">
                    The Wedding Dreams® — New Delhi Office
                  </p>
                  <p className="text-[#5C4F47] text-xs mt-0.5 leading-relaxed">
                    1/202/35, Sadar Bazar Road, Near Gurudwara, Delhi Cantt, New
                    Delhi – 110010
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Phone className="w-4 h-4 text-[#C59B27] shrink-0 mt-1" />
                <div className="tabular-nums space-y-0.5">
                  <p className="font-medium text-[#1E1614]">
                    <a
                      href={`tel:${primaryPhone.replace(/[^\d+]/g, '')}`}
                      className="py-1.5 inline-block hover:text-[#9E1B24] transition-colors"
                    >
                      {primaryPhone}
                    </a>{' '}
                    <span className="text-xs font-normal text-[#5C4F47]">
                      (Primary / WhatsApp)
                    </span>
                  </p>
                  {secondaryPhone && (
                    <p className="font-medium text-[#1E1614]">
                      <a
                        href={`tel:${secondaryPhone.replace(/[^\d+]/g, '')}`}
                        className="py-1.5 inline-block hover:text-[#9E1B24] transition-colors"
                      >
                        {secondaryPhone}
                      </a>
                    </p>
                  )}
                  <p className="text-[#5C4F47] text-xs pt-0.5">
                    10:00 AM – 6:00 PM (Mon – Sun)
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Mail className="w-4 h-4 text-[#C59B27] shrink-0 mt-1" />
                <div>
                  <p className="font-medium text-[#1E1614]">
                    <a
                      href={`mailto:${conciergeEmail}`}
                      className="hover:text-[#9E1B24] transition-colors break-all"
                    >
                      {conciergeEmail}
                    </a>
                  </p>
                  <p className="text-[#5C4F47] text-xs mt-0.5">
                    Delhi NCR · Udaipur · Dehradun · Nainital
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#C59B27]/50 bg-[#FFFDF9] hover:border-[#9E1B24] hover:text-[#9E1B24] text-xs font-medium text-[#1E1614] transition-colors rounded-xl"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
                  <span>WhatsApp Concierge</span>
                </a>
                <a
                  href="https://www.instagram.com/theweddingdreams"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="The Wedding Dreams® on Instagram"
                  className="w-9 h-9 border border-[#C59B27]/45 bg-[#FFFDF9] hover:border-[#9E1B24] hover:text-[#9E1B24] text-[#1E1614] inline-flex items-center justify-center transition-colors rounded-xl"
                >
                  <Instagram className="w-4 h-4" strokeWidth={1.6} />
                </a>
                <a
                  href="https://www.youtube.com/@theweddingdreams"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="The Wedding Dreams® on YouTube"
                  className="w-9 h-9 border border-[#C59B27]/45 bg-[#FFFDF9] hover:border-[#9E1B24] hover:text-[#9E1B24] text-[#1E1614] inline-flex items-center justify-center transition-colors rounded-xl"
                >
                  <Youtube className="w-4 h-4" strokeWidth={1.6} />
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Validated Consultation Form */}
          <div className="lg:col-span-7 bg-[#FFFDF9] p-8 sm:p-12">
            {submittedLeadId ? (
              <div className="h-full flex flex-col justify-center py-10 space-y-6 max-w-lg">
                <CheckCircle2
                  className="w-10 h-10 text-[#9E1B24]"
                  strokeWidth={1.5}
                />
                <h2 className="font-serif text-4xl text-[#1E1614]">
                  Your inquiry has been received
                </h2>
                <p className="text-sm text-[#5C4F47] leading-relaxed">
                  Thank you, <strong className="text-[#1E1614]">{coupleName}</strong>.
                  Your celebration brief for{' '}
                  <strong className="text-[#1E1614]">{location}</strong> has been
                  logged into our private studio CRM. Our lead concierge will
                  reach out shortly.
                </p>
                <div className="p-4 border border-[#C59B27]/40 bg-[#FBF7F0] text-xs space-y-1.5 text-[#5C4F47] tabular-nums rounded-2xl">
                  <p>
                    <strong className="text-[#1E1614]">Reference:</strong>{' '}
                    {submittedLeadId}
                  </p>
                  <p>
                    <strong className="text-[#1E1614]">Focus:</strong>{' '}
                    {interestedIn}
                  </p>
                  <p>
                    <strong className="text-[#1E1614]">Target Date:</strong>{' '}
                    {eventDate} · {guestCount} Guests · {theme}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigateTo('venues')}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide transition-colors cursor-pointer rounded-xl"
                  >
                    <span>Explore Curated Venues</span>
                    <ArrowRight className="w-4 h-4 text-[#F3DF99]" />
                  </button>
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-5 py-3 border border-[#C59B27]/45 text-xs text-[#1E1614] hover:border-[#9E1B24] cursor-pointer rounded-xl"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <div className="border-b border-[#C59B27]/30 pb-4">
                  <h2 className="font-serif text-3xl text-[#1E1614]">
                    Plan Your Wedding
                  </h2>
                  <p className="text-xs text-[#5C4F47] mt-1">
                    Submissions sync immediately to The Wedding Dreams® Studio CRM.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="couple-name"
                      className="block text-xs font-medium text-[#1E1614] mb-1.5"
                    >
                      Couple / Family Name *
                    </label>
                    <input
                      id="couple-name"
                      type="text"
                      value={coupleName}
                      onChange={(e) => setCoupleName(e.target.value)}
                      placeholder="e.g., Mira & Arjun Singhania"
                      className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                    />
                    {errors.coupleName && (
                      <p className="text-xs text-[#9E1B24] mt-1">
                        {errors.coupleName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium text-[#1E1614] mb-1.5"
                    >
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                    />
                    {errors.email && (
                      <p className="text-xs text-[#9E1B24] mt-1">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-medium text-[#1E1614] mb-1.5"
                    >
                      Phone / WhatsApp *
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98712 XXXXX"
                      className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24] rounded-xl"
                    />
                    {errors.phone && (
                      <p className="text-xs text-[#9E1B24] mt-1">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="event-date"
                      className="block text-xs font-medium text-[#1E1614] mb-1.5"
                    >
                      Preferred Wedding Date *
                    </label>
                    <input
                      id="event-date"
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24] rounded-xl"
                    />
                    {errors.eventDate && (
                      <p className="text-xs text-[#9E1B24] mt-1">
                        {errors.eventDate}
                      </p>
                    )}
                    {!errors.eventDate && isSelectedDateReserved && (
                      <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-1.5 leading-snug">
                        This date is currently reserved — our concierge can
                        check waitlist or nearby dates.
                      </p>
                    )}
                  </div>

                  <div className="relative">
                    <label
                      htmlFor="contact-location"
                      className="block text-xs font-medium text-[#1E1614] mb-1.5"
                    >
                      Preferred Destination
                    </label>
                    <CustomSelect
                      id="contact-location"
                      value={location}
                      onValueChange={setLocation}
                      className="h-11 border-[#C59B27]/35"
                    >
                      {LOCATIONS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </CustomSelect>
                  </div>

                  <div className="relative">
                    <label
                      htmlFor="contact-guests"
                      className="block text-xs font-medium text-[#1E1614] mb-1.5"
                    >
                      Estimated Guest Count
                    </label>
                    <CustomSelect
                      id="contact-guests"
                      value={guestCount}
                      onValueChange={setGuestCount}
                      className="h-11 border-[#C59B27]/35"
                    >
                      {GUEST_COUNT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt} Guests
                        </option>
                      ))}
                    </CustomSelect>
                  </div>

                  <div className="relative">
                    <label
                      htmlFor="contact-theme"
                      className="block text-xs font-medium text-[#1E1614] mb-1.5"
                    >
                      Celebration Aesthetic
                    </label>
                    <CustomSelect
                      id="contact-theme"
                      value={theme}
                      onValueChange={setTheme}
                      className="h-11 border-[#C59B27]/35"
                    >
                      {CELEBRATION_THEMES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </CustomSelect>
                  </div>

                  <div className="relative">
                    <label
                      htmlFor="contact-budget"
                      className="block text-xs font-medium text-[#1E1614] mb-1.5"
                    >
                      Estimated Production Budget
                    </label>
                    <CustomSelect
                      id="contact-budget"
                      value={budgetRange}
                      onValueChange={setBudgetRange}
                      className="h-11 border-[#C59B27]/35"
                    >
                      {BUDGET_TIERS.map((tier) => (
                        <option key={tier} value={tier}>
                          {tier}
                        </option>
                      ))}
                    </CustomSelect>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="interested-in"
                    className="block text-xs font-medium text-[#1E1614] mb-1.5"
                  >
                    Specific Venue, Artisan, or Service Interest
                  </label>
                  <input
                    id="interested-in"
                    type="text"
                    value={interestedIn}
                    onChange={(e) => setInterestedIn(e.target.value)}
                    className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-[#1E1614] mb-1.5"
                  >
                    Tell Us About Your Vision
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share the number of functions (Mehendi, Sangeet, Pheras, Reception), hospitality needs, or design inspirations..."
                    className="w-full p-3.5 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] resize-y rounded-xl"
                  />
                </div>

                {errors.rateLimit && (
                  <div
                    role="alert"
                    className="p-3.5 bg-[#FFFDF9] border border-[#9E1B24]/55 text-xs text-[#9E1B24] font-medium rounded-xl"
                  >
                    {errors.rateLimit}
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                  <TurnstileWidget onToken={setTurnstileToken} />
                  <span className="text-xs text-[#5C4F47]">
                    100% confidential private studio inquiry.
                  </span>
                  <MagneticButton
                    type="submit"
                    disabled={isSubmitting}
                    className="group inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#9E1B24] hover:bg-[#82151D] disabled:opacity-60 text-[#FFFDF9] text-sm font-medium tracking-wide transition-colors cursor-pointer rounded-xl"
                  >
                    <span>
                      {isSubmitting ? 'Submitting...' : 'Submit Private Inquiry'}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#F3DF99] transition-transform group-hover:translate-x-1" />
                  </MagneticButton>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
