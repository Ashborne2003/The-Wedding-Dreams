'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Building2,
  Calculator,
  CalendarDays,
  Check,
  FileDown,
  Flower2,
  Loader2,
  Lock,
  MapPin,
  Moon,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import { runSubmissionGuard } from '@/lib/submission-guard';
import { LOCATIONS, LocationName } from '@/lib/twd-types';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { exportBudgetProposalPDF } from '@/lib/pdf-proposal';
import {
  computeBudgetEstimate,
  DEFAULT_BUDGET_CONFIG,
  formatBudgetLakhsOrCrores,
  normalizeBudgetPricingConfig,
} from '@/lib/budgetPricingConfig';
import { generateUuid } from '@/lib/supabase-sync';
import {
  buildWhatsAppUrl,
  DEFAULT_CONCIERGE_WHATSAPP,
} from '@/lib/whatsapp-utils';

const VENDOR_NEED_OPTIONS = [
  'Decor',
  'Photography & Cinema',
  'Catering & Bar',
  'Entertainment & DJ',
  'Makeup & Styling',
  'Guest Hospitality',
] as const;

type VendorNeed = (typeof VENDOR_NEED_OPTIONS)[number];

function formatMaskedLakhsOrCrores(lakhs: number): string {
  if (lakhs >= 100) {
    const crStr = (lakhs / 100).toFixed(2);
    return `₹${crStr[0]}.## Cr`;
  }
  const lStr = Math.round(lakhs).toString();
  return `₹${lStr[0]}${'#'.repeat(Math.max(1, lStr.length - 1))} Lakhs`;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  return /^[6-9]\d{9}$/.test(digits);
}

export function BudgetCalculator() {
  const { data, addLeadAsync, showToast } = useTWDData();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setMounted(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const budgetConfig = useMemo(
    () =>
      mounted && data.siteContent.budgetPricingConfig
        ? normalizeBudgetPricingConfig(data.siteContent.budgetPricingConfig)
        : DEFAULT_BUDGET_CONFIG,
    [mounted, data.siteContent.budgetPricingConfig]
  );

  // Smart Calculator Inputs
  const [selectedFunctions, setSelectedFunctions] = useState<string[]>([
    'Mehendi',
    'Haldi',
    'Sangeet',
    'Wedding Ceremony',
  ]);
  const [destination, setDestination] =
    useState<LocationName>('Udaipur Rajasthan');
  const [venueTypeId, setVenueTypeId] = useState<string>('Heritage Palace');
  const [decorTierId, setDecorTierId] = useState<string>('Royal');
  const [nights, setNights] = useState<number>(2);
  const [weddingSeason, setWeddingSeason] = useState<string>(
    'Oct – Dec (Peak Winter)'
  );
  const [guestCount, setGuestCount] = useState<number>(300);
  const [vendorsNeeded, setVendorsNeeded] = useState<VendorNeed[]>([
    'Decor',
    'Photography & Cinema',
    'Catering & Bar',
    'Entertainment & DJ',
    'Guest Hospitality',
  ]);

  // Lead Gate Form
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [unlockedMeta, setUnlockedMeta] = useState<{
    name: string;
    phone: string;
    email: string;
    whatsappUrl: string;
  } | null>(null);

  const activeVenueType = useMemo(
    () =>
      budgetConfig.venueTypes.find((v) => v.id === venueTypeId) ??
      budgetConfig.venueTypes[0],
    [budgetConfig.venueTypes, venueTypeId]
  );

  const activeDecorTier = useMemo(
    () =>
      budgetConfig.decorTiers.find((d) => d.id === decorTierId) ??
      budgetConfig.decorTiers[1] ??
      budgetConfig.decorTiers[0],
    [budgetConfig.decorTiers, decorTierId]
  );

  const toggleFunction = (fnId: string) => {
    setSelectedFunctions((prev) => {
      if (prev.includes(fnId)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== fnId);
      }
      return [...prev, fnId];
    });
  };

  const toggleVendorNeed = (vendor: VendorNeed) => {
    setVendorsNeeded((prev) => {
      if (prev.includes(vendor)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== vendor);
      }
      return [...prev, vendor];
    });
  };

  const estimate = useMemo(
    () =>
      computeBudgetEstimate(budgetConfig, {
        destination,
        venueTypeId: activeVenueType.id,
        decorTierId: activeDecorTier.id,
        seasonId: weddingSeason,
        nights,
        guestCount,
        selectedFunctions,
        vendorsNeeded,
      }),
    [
      budgetConfig,
      destination,
      activeVenueType.id,
      activeDecorTier.id,
      weddingSeason,
      nights,
      guestCount,
      selectedFunctions,
      vendorsNeeded,
    ]
  );

  const destinationOptions = useMemo(
    () =>
      budgetConfig.destinations.length > 0
        ? budgetConfig.destinations
        : LOCATIONS.map((loc) => ({ id: loc, label: loc })),
    [budgetConfig.destinations]
  );

  const buildPdfPayload = (client?: {
    name: string;
    phone: string;
    email: string;
  }) => ({
    totalBudgetLakhs: estimate.totalLakhs,
    guestCount,
    duration: `${nights} Night${nights > 1 ? 's' : ''}`,
    theme: activeDecorTier.label,
    destination,
    venueType: activeVenueType.label,
    decorTier: activeDecorTier.label,
    nights,
    weddingSeason,
    vendorsNeeded: [...vendorsNeeded],
    clientName: client?.name,
    clientPhone: client?.phone,
    clientEmail: client?.email,
    selectedFunctions: [...selectedFunctions],
    breakdown: [
      ...estimate.categories.map((c) => ({
        label: c.label,
        sharePercent: c.sharePercent,
        amountLakhs: c.amountLakhs,
      })),
      {
        label: `Contingency Buffer (${estimate.contingencyPercent}%)`,
        sharePercent: estimate.contingencySharePercent,
        amountLakhs: estimate.contingencyLakhs,
      },
    ],
    brand: data.brand,
  });

  const handleUnlockEstimate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isValidPhone(trimmedPhone)) {
      setFormError('Please enter a valid 10-digit mobile number');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const guard = await runSubmissionGuard('budget-calculator', turnstileToken);
      if (!guard.ok) {
        setFormError(guard.error || 'Submission blocked. Please try again.');
        setIsSubmitting(false);
        return;
      }
      const totalFormatted = formatBudgetLakhsOrCrores(estimate.totalLakhs);
      const guestsLabel =
        guestCount >= 1000 ? '1,000+ Guests' : `${guestCount} Guests`;
      const functionsLabel = selectedFunctions.join(', ');
      const vendorsLabel = vendorsNeeded.join(', ');

      const noteText = `Wedding Blueprint PDF Lead — Destination: ${destination} | Season: ${weddingSeason} | Venue Type: ${activeVenueType.label} | Decor Tier: ${activeDecorTier.label} | Nights: ${nights} | Guests: ${guestsLabel} | Functions: ${functionsLabel} | Vendors: ${vendorsLabel} | Total Tentative Budget: ${totalFormatted} (incl. ${estimate.contingencyPercent}% contingency)`;

      const result = await addLeadAsync({
        coupleName: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        eventDate: `${weddingSeason} · ${nights} Night${nights > 1 ? 's' : ''} · ${selectedFunctions.length} Events`,
        location: destination,
        guestCount: guestsLabel,
        theme:
          activeDecorTier.id === 'Ultra-Luxury'
            ? 'Royal Heritage'
            : activeDecorTier.id === 'Royal'
              ? 'Pastel Floral'
              : 'Modern Minimal',
        budgetRange: `${totalFormatted} Tentative`,
        estimatedValueLakhs: estimate.totalLakhs,
        source: 'Budget Calculator',
        interestedIn: `Wedding Blueprint PDF: ${destination} (${activeVenueType.label})`,
        budgetBreakdown: [
          ...estimate.categories.map((c) => ({
            label: c.label,
            sharePercent: c.sharePercent,
            amountLakhs: c.amountLakhs,
          })),
          {
            label: `Contingency Buffer (${estimate.contingencyPercent}%)`,
            sharePercent: estimate.contingencySharePercent,
            amountLakhs: estimate.contingencyLakhs,
          },
        ],
        message: noteText,
        notes: [
          {
            id: generateUuid(),
            text: noteText,
            createdAt: new Date().toISOString(),
          },
        ],
      });

      if (!result.ok) {
        setFormError(
          result.error ||
            'Unable to save your estimate right now. Please try again.'
        );
        return;
      }

      const whatsappMessage =
        `Namaste The Wedding Dreams® Concierge,\n\n` +
        `I just unlocked my wedding budget estimate:\n` +
        `• Name: ${trimmedName}\n` +
        `• Destination: ${destination}\n` +
        `• Venue Type: ${activeVenueType.label} (${nights} Nights)\n` +
        `• Decor Tier: ${activeDecorTier.label}\n` +
        `• Guest Count: ${guestsLabel}\n` +
        `• Functions: ${functionsLabel}\n` +
        `• Vendors Needed: ${vendorsLabel}\n` +
        `• Total Tentative Budget (incl. ${estimate.contingencyPercent}% contingency): ${totalFormatted}\n\n` +
        `Please share curated venue & artisan options for this blueprint.`;

      const whatsappUrl = buildWhatsAppUrl(
        data.brand.whatsappNumber || DEFAULT_CONCIERGE_WHATSAPP,
        whatsappMessage
      );

      setIsUnlocked(true);
      setUnlockedMeta({
        name: trimmedName,
        phone: trimmedPhone,
        email: trimmedEmail,
        whatsappUrl,
      });

      await exportBudgetProposalPDF(
        buildPdfPayload({
          name: trimmedName,
          phone: trimmedPhone,
          email: trimmedEmail,
        })
      );

      showToast(
        `Exact ${totalFormatted} wedding budget unlocked & branded PDF downloaded.`
      );
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const guestsDisplay =
    guestCount >= 1000 ? '1,000+ Guests' : `${guestCount} Guests`;

  return (
    <section
      id="budget-calculator"
      aria-labelledby="budget-calculator-heading"
      className="scroll-mt-24 bg-[#FBF7F0] text-[#1E1614] border-t border-[#C59B27]/35 py-24 lg:py-32"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-12">
        {/* Masthead */}
        <div
          data-gsap="reveal"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end"
        >
          <div className="lg:col-span-8 space-y-3">
            <div className="flex items-center gap-2 text-xs tracking-[0.16em] text-[#9E1B24] font-medium">
              <Flower2 className="w-3.5 h-3.5 text-[#D97B86]" strokeWidth={1.6} />
              <span>22 Destinations · Interactive Wedding Budget Estimator</span>
            </div>
            <h2
              id="budget-calculator-heading"
              className="font-serif text-[clamp(2.35rem,4vw,3.65rem)] leading-[1.07] font-normal text-[#1E1614]"
            >
              Wedding Planner{' '}
              <span className="italic text-[#9E1B24]">Budget Calculator</span>
            </h2>
          </div>
          <div className="lg:col-span-4">
            <p className="text-sm text-[#5C4F47] leading-relaxed">
              Configure your destination, venue style, ceremonies, decor tier,
              and specialist vendors to calculate your Total Tentative Budget.
            </p>
          </div>
        </div>

        {/* Two-Column Interactive Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Smart Inputs Panel */}
          <div className="lg:col-span-6 bg-[#FFFDF9] border border-[#C59B27]/35 p-6 sm:p-8 space-y-6 rounded-2xl">
            {/* Destination (All 22 Locations) + Venue Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label
                  htmlFor="calc-destination"
                  className="text-xs font-medium tracking-[0.08em] text-[#5C4F47] uppercase inline-flex items-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Destination ({destinationOptions.length} Cities)</span>
                </label>
                <CustomSelect
                  id="calc-destination"
                  aria-label="Select Wedding Destination"
                  value={destination}
                  onValueChange={(val) => setDestination(val as LocationName)}
                  className="h-11 border-[#C59B27]/40"
                >
                  {destinationOptions.map((loc) => (
                    <option key={loc.id} value={loc.label}>
                      {loc.label}
                    </option>
                  ))}
                </CustomSelect>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="calc-venue-type"
                  className="text-xs font-medium tracking-[0.08em] text-[#5C4F47] uppercase inline-flex items-center gap-1.5"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Venue Type</span>
                </label>
                <CustomSelect
                  id="calc-venue-type"
                  aria-label="Select Venue Type"
                  value={activeVenueType.id}
                  onValueChange={(val) => setVenueTypeId(val)}
                  className="h-11 border-[#C59B27]/40"
                >
                  {budgetConfig.venueTypes.map((vt) => (
                    <option key={vt.id} value={vt.id}>
                      {vt.label}
                    </option>
                  ))}
                </CustomSelect>
              </div>
            </div>

            {/* Target Wedding Season / Month */}
            <div className="space-y-2">
              <label
                htmlFor="calc-season"
                className="text-xs font-medium tracking-[0.08em] text-[#5C4F47] uppercase inline-flex items-center gap-1.5"
              >
                <CalendarDays className="w-3.5 h-3.5 text-[#C59B27]" />
                <span>Target Wedding Season / Month</span>
              </label>
              <CustomSelect
                id="calc-season"
                aria-label="Target Wedding Season / Month"
                value={weddingSeason}
                onValueChange={(val) => setWeddingSeason(val)}
                className="h-11 border-[#C59B27]/40"
              >
                {budgetConfig.seasons.map((season) => (
                  <option key={season.id} value={season.label}>
                    {season.label}
                  </option>
                ))}
              </CustomSelect>
            </div>

            {/* Decor Tier & Accommodation Nights */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-[#C59B27]/25">
              <div className="space-y-2">
                <p className="text-xs font-medium tracking-[0.08em] text-[#5C4F47] uppercase">
                  Decor Tier
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {budgetConfig.decorTiers.map((tier) => {
                    const active = activeDecorTier.id === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setDecorTierId(tier.id)}
                        aria-pressed={active}
                        className={`py-2.5 px-2 text-xs border text-center transition-colors cursor-pointer rounded-xl ${
                          active
                            ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9] font-medium'
                            : 'border-[#C59B27]/35 bg-[#FBF7F0] text-[#1E1614] hover:border-[#9E1B24]'
                        }`}
                      >
                        {tier.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="calc-nights"
                  className="text-xs font-medium tracking-[0.08em] text-[#5C4F47] uppercase inline-flex items-center gap-1.5"
                >
                  <Moon className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Accommodation Nights</span>
                </label>
                <CustomSelect
                  id="calc-nights"
                  aria-label="Accommodation Nights"
                  value={String(nights)}
                  onValueChange={(val) => setNights(Number(val))}
                  className="h-11 border-[#C59B27]/40"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={String(n)}>
                      {n} Night{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </CustomSelect>
              </div>
            </div>

            {/* Functions / Events Toggles */}
            <div className="space-y-2.5 pt-5 border-t border-[#C59B27]/25">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium tracking-[0.08em] text-[#5C4F47] uppercase">
                  Functions &amp; Ceremonies
                </p>
                <span className="text-xs text-[#9E1B24] font-medium tabular-nums">
                  {selectedFunctions.length} selected
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {budgetConfig.functions.map((fn) => {
                  const active = selectedFunctions.includes(fn.id);
                  return (
                    <button
                      key={fn.id}
                      type="button"
                      onClick={() => toggleFunction(fn.id)}
                      aria-pressed={active}
                      className={`px-3 py-2 text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 rounded-xl ${
                        active
                          ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9] font-medium'
                          : 'border-[#C59B27]/40 bg-[#FBF7F0] text-[#1E1614] hover:border-[#9E1B24]'
                      }`}
                    >
                      <span>{fn.label}</span>
                      {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vendors Needed Multi-Select */}
            <div className="space-y-2.5 pt-5 border-t border-[#C59B27]/25">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium tracking-[0.08em] text-[#5C4F47] uppercase">
                  Vendors Needed
                </p>
                <span className="text-xs text-[#5C4F47] tabular-nums">
                  {vendorsNeeded.length} disciplines
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {VENDOR_NEED_OPTIONS.map((vnd) => {
                  const active = vendorsNeeded.includes(vnd);
                  return (
                    <button
                      key={vnd}
                      type="button"
                      onClick={() => toggleVendorNeed(vnd)}
                      aria-pressed={active}
                      className={`px-3 py-2 text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 rounded-xl ${
                        active
                          ? 'border-[#C59B27] bg-[#F3EBE0] text-[#9E1B24] font-medium'
                          : 'border-[#C59B27]/35 bg-[#FBF7F0] text-[#5C4F47] hover:border-[#9E1B24]'
                      }`}
                    >
                      <span>{vnd}</span>
                      {active && <Check className="w-3 h-3 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Guest Count Slider */}
            <div className="space-y-2.5 pt-5 border-t border-[#C59B27]/25">
              <div className="flex items-baseline justify-between gap-4">
                <label
                  htmlFor="calc-guest-slider"
                  className="text-xs font-medium tracking-[0.08em] text-[#5C4F47] uppercase inline-flex items-center gap-1.5"
                >
                  <Users className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Expected Guest Count</span>
                </label>
                <span className="font-serif text-2xl text-[#1E1614] font-medium tabular-nums">
                  {guestsDisplay}
                </span>
              </div>

              <input
                id="calc-guest-slider"
                type="range"
                min={50}
                max={1000}
                step={10}
                value={guestCount}
                onChange={(e) => setGuestCount(Number(e.target.value))}
                className="w-full accent-[#C59B27] cursor-pointer"
              />
              <div className="flex items-center justify-between text-[11px] text-[#5C4F47] tabular-nums">
                <span>50 Intimate</span>
                <span>300 Palace</span>
                <span>600 Grand</span>
                <span>1,000+ Royal</span>
              </div>
            </div>
          </div>

          {/* RIGHT: Masked / Unlocked Breakdown + Lead Capture */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-6 sm:p-8 space-y-6 rounded-2xl">
              {/* Total Tentative Budget Banner (Masked until unlocked) */}
              <div className="bg-[#F3EBE0] border border-[#C59B27]/45 p-5 rounded-2xl flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium flex items-center gap-1.5">
                    {!isUnlocked && <Lock className="w-3 h-3 text-[#C59B27]" />}
                    <span>Total Tentative Budget</span>
                  </p>
                  <p className="text-xs text-[#5C4F47] mt-1">
                    {destination} · {activeVenueType.label} · {nights} Night
                    {nights > 1 ? 's' : ''}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-serif text-3xl sm:text-4xl text-[#9E1B24] font-medium">
                    {isUnlocked
                      ? formatBudgetLakhsOrCrores(estimate.totalLakhs)
                      : formatMaskedLakhsOrCrores(estimate.totalLakhs)}
                  </p>
                  <p className="text-[11px] text-[#5C4F47]">
                    {isUnlocked
                      ? `Includes ${estimate.contingencyPercent}% contingency buffer`
                      : 'Unlock below to reveal exact figure'}
                  </p>
                </div>
              </div>

              {/* Category Breakdown (Softly blurred until unlocked) */}
              <div className="relative">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#C59B27]/25 mb-4">
                  <p className="text-xs tracking-[0.12em] text-[#9E1B24] uppercase font-medium flex items-center gap-1.5">
                    <Calculator className="w-3.5 h-3.5 text-[#C59B27]" />
                    <span>Category-Wise Allocation</span>
                  </p>
                  <span className="text-[11px] text-[#5C4F47]">
                    {activeDecorTier.label} Decor · {guestsDisplay}
                  </span>
                </div>

                <div
                  className={`space-y-4 transition-all duration-500 ${
                    isUnlocked ? '' : 'blur-[5px] select-none pointer-events-none'
                  }`}
                >
                  {estimate.categories.map((row) => (
                    <div key={row.label} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-3 text-xs sm:text-sm">
                        <span className="font-medium text-[#1E1614]">
                          {row.label}
                        </span>
                        <span className="tabular-nums text-[#5C4F47] shrink-0">
                          <strong className="text-[#1E1614] font-semibold">
                            {formatBudgetLakhsOrCrores(row.amountLakhs)}
                          </strong>{' '}
                          ({row.sharePercent}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full bg-[#F3EBE0] rounded-full overflow-hidden">
                        <motion.div
                          initial={false}
                          animate={{
                            width: `${Math.min(100, Math.max(4, row.sharePercent * 2.1))}%`,
                          }}
                          transition={{
                            duration: 0.4,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="h-full bg-[#C59B27] rounded-full"
                        />
                      </div>
                    </div>
                  ))}

                  {/* Automatic 10% Contingency Buffer */}
                  <div className="pt-3 border-t border-[#C59B27]/25 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3 text-xs sm:text-sm">
                      <span className="font-medium text-[#9E1B24] inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#C59B27]" />
                        <span>Contingency Buffer ({estimate.contingencyPercent}%)</span>
                      </span>
                      <span className="tabular-nums text-[#5C4F47] shrink-0">
                        <strong className="text-[#9E1B24] font-semibold">
                          {formatBudgetLakhsOrCrores(estimate.contingencyLakhs)}
                        </strong>{' '}
                        ({estimate.contingencySharePercent}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#F3EBE0] rounded-full overflow-hidden">
                      <div className="h-full w-1/5 bg-[#9E1B24]/80 rounded-full" />
                    </div>
                  </div>
                </div>

                {!isUnlocked && (
                  <div className="absolute inset-x-0 bottom-4 top-12 flex items-center justify-center">
                    <div className="bg-[#FFFDF9]/95 border border-[#C59B27]/60 px-5 py-3.5 rounded-2xl shadow-sm text-center max-w-xs space-y-1">
                      <Lock className="w-4 h-4 text-[#9E1B24] mx-auto" />
                      <p className="font-serif text-lg text-[#1E1614]">
                        Exact Breakdown Locked
                      </p>
                      <p className="text-[11px] text-[#5C4F47]">
                        Enter your details below to reveal every line item &amp;
                        download your branded PDF.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Recommended Planning Timeline */}
            <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-6 space-y-4 rounded-2xl">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium inline-flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Recommended Planning Timeline</span>
                </p>
                <span className="text-[11px] text-[#5C4F47]">{weddingSeason}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    phase: '6+ Months Out',
                    desc: `Lock ${destination} ${activeVenueType.label} dates & guest room blocks.`,
                  },
                  {
                    phase: '3 Months Out',
                    desc: `Finalize ${activeDecorTier.label} scenography, cinema & culinary menus.`,
                  },
                  {
                    phase: '1 Month Out',
                    desc: 'Confirm RSVPs, transfers, sound/lighting & artist hospitality.',
                  },
                  {
                    phase: 'Wedding Week',
                    desc: 'On-site atelier production, welcome hampers & phera execution.',
                  },
                ].map((milestone) => (
                  <div
                    key={milestone.phase}
                    className="rounded-xl border border-[#C59B27]/30 bg-[#FBF7F0] p-3 space-y-1"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#9E1B24]">
                      {milestone.phase}
                    </p>
                    <p className="text-xs text-[#5C4F47] leading-relaxed">
                      {milestone.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Lead Capture → Unlock + Branded PDF Auto-Download */}
            <div className="bg-[#F3EBE0] border border-[#C59B27]/45 p-6 sm:p-8 space-y-5 rounded-2xl">
              <div className="space-y-1.5">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Unlock Exact Numbers &amp; Branded PDF</span>
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                  {isUnlocked
                    ? 'Your Budget Blueprint is Unlocked'
                    : 'Reveal Exact Budget & Download PDF'}
                </h3>
                <p className="text-xs sm:text-sm text-[#5C4F47]">
                  {isUnlocked
                    ? 'Your branded Wedding Budget PDF has been downloaded. Share it on WhatsApp or adjust any inputs above to re-download.'
                    : 'Submit your details to unmask the exact Total Tentative Budget and auto-download your personalized PDF dossier.'}
                </p>
              </div>

              {isUnlocked && unlockedMeta ? (
                <div className="bg-[#FFFDF9] border border-[#C59B27]/55 p-5 space-y-4 rounded-2xl">
                  <div className="flex items-center gap-2 text-[#9E1B24] font-medium text-sm">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      Unlocked for {unlockedMeta.name} ·{' '}
                      {formatBudgetLakhsOrCrores(estimate.totalLakhs)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        void exportBudgetProposalPDF(
                          buildPdfPayload({
                            name: unlockedMeta.name,
                            phone: unlockedMeta.phone,
                            email: unlockedMeta.email,
                          })
                        )
                      }
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium transition-colors cursor-pointer rounded-xl"
                    >
                      <FileDown className="w-3.5 h-3.5 text-[#F3DF99]" />
                      <span>Download Branded PDF Again</span>
                    </button>
                    <a
                      href={unlockedMeta.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#C59B27]/55 bg-[#FBF7F0] hover:border-[#9E1B24] text-[#1E1614] text-xs font-medium transition-colors rounded-xl"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
                      <span>Send to WhatsApp</span>
                    </a>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleUnlockEstimate}
                  noValidate
                  className="space-y-3.5"
                >
                  <TurnstileWidget onToken={setTurnstileToken} />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="Full Name *"
                      aria-label="Full Name"
                      className="h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl disabled:opacity-60"
                    />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="Phone Number *"
                      aria-label="Phone Number"
                      className="h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] tabular-nums rounded-xl disabled:opacity-60"
                    />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="Email Address *"
                      aria-label="Email Address"
                      className="h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl disabled:opacity-60"
                    />
                  </div>

                  {formError && (
                    <p
                      role="alert"
                      className="text-xs text-[#9E1B24] font-medium"
                    >
                      {formError}
                    </p>
                  )}

                  <MagneticButton
                    type="submit"
                    disabled={isSubmitting}
                    wrapperClassName="w-full flex"
                    className="w-full min-h-12 px-4 sm:px-5 py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs sm:text-sm font-medium tracking-[0.03em] leading-snug inline-flex items-center justify-center gap-2 text-center transition-colors cursor-pointer disabled:opacity-70 rounded-xl"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 shrink-0 animate-spin text-[#F3DF99]" />
                        <span>Unlocking &amp; Generating PDF...</span>
                      </>
                    ) : (
                      <>
                        <FileDown className="w-4 h-4 shrink-0 text-[#F3DF99]" />
                        <span>Download Custom Wedding Blueprint (PDF)</span>
                      </>
                    )}
                  </MagneticButton>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
