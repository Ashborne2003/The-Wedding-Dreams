'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Calculator,
  Check,
  Flower2,
  Loader2,
  MapPin,
  MessageCircle,
  Moon,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { generateUuid } from '@/lib/supabase-sync';
import {
  buildWhatsAppUrl,
  DEFAULT_CONCIERGE_WHATSAPP,
} from '@/lib/whatsapp-utils';

const FUNCTION_CONFIG = [
  {
    id: 'Mehendi',
    label: 'Mehendi',
    nightsWeight: 0.5,
    decorLakhs: 6,
    cateringPerGuestINR: 3200,
  },
  {
    id: 'Haldi',
    label: 'Haldi',
    nightsWeight: 0.5,
    decorLakhs: 4.5,
    cateringPerGuestINR: 2400,
  },
  {
    id: 'Sangeet',
    label: 'Sangeet',
    nightsWeight: 0.5,
    decorLakhs: 11.5,
    cateringPerGuestINR: 5600,
  },
  {
    id: 'Wedding Ceremony',
    label: 'Wedding Ceremony',
    nightsWeight: 1,
    decorLakhs: 16,
    cateringPerGuestINR: 5800,
  },
  {
    id: 'Reception',
    label: 'Reception',
    nightsWeight: 0.5,
    decorLakhs: 12,
    cateringPerGuestINR: 5200,
  },
] as const;

type FunctionName = (typeof FUNCTION_CONFIG)[number]['id'];

const DESTINATION_TIERS = [
  {
    id: 'heritage-palace',
    label: 'Heritage Palace (Udaipur / Jaipur)',
    locationName: 'Udaipur / Jaipur Rajasthan',
    multiplier: 1.35,
    baseNightLakhs: 16,
    stayPerGuestNightINR: 9500,
  },
  {
    id: 'beach-resort',
    label: 'Beach Resort (Goa)',
    locationName: 'Goa',
    multiplier: 1.2,
    baseNightLakhs: 13.5,
    stayPerGuestNightINR: 8200,
  },
  {
    id: 'metro-luxury',
    label: 'Metro Luxury (Delhi NCR / Mumbai)',
    locationName: 'Delhi NCR / Mumbai',
    multiplier: 1.0,
    baseNightLakhs: 11,
    stayPerGuestNightINR: 6200,
  },
] as const;

type DestinationTierId = (typeof DESTINATION_TIERS)[number]['id'];

interface BreakdownCategory {
  label: string;
  amountLakhs: number;
  sharePercent: number;
}

function formatLakhsOrCrores(lakhs: number): string {
  if (lakhs >= 100) {
    const cr = lakhs / 100;
    return `₹${cr.toFixed(cr % 1 === 0 ? 1 : 2)} Cr`;
  }
  return `₹${lakhs.toFixed(lakhs >= 10 ? 1 : 2)} L`;
}

function isValidPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

export function BudgetCalculator() {
  const { data, addLeadAsync, showToast } = useTWDData();

  const [selectedFunctions, setSelectedFunctions] = useState<FunctionName[]>([
    'Mehendi',
    'Haldi',
    'Sangeet',
    'Wedding Ceremony',
  ]);
  const [destinationTierId, setDestinationTierId] =
    useState<DestinationTierId>('heritage-palace');
  const [guestCount, setGuestCount] = useState<number>(300);

  // Lead Gate Form
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [unlockedSummary, setUnlockedSummary] = useState<{
    name: string;
    totalFormatted: string;
    tierLabel: string;
    guestsLabel: string;
    functionsLabel: string;
    nights: number;
    whatsappUrl: string;
  } | null>(null);

  const activeTier = useMemo(
    () =>
      DESTINATION_TIERS.find((t) => t.id === destinationTierId) ??
      DESTINATION_TIERS[0],
    [destinationTierId]
  );

  const toggleFunction = (fnId: FunctionName) => {
    setSelectedFunctions((prev) => {
      if (prev.includes(fnId)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== fnId);
      }
      return [...prev, fnId];
    });
  };

  const estimate = useMemo(() => {
    const activeConfigs = FUNCTION_CONFIG.filter((fn) =>
      selectedFunctions.includes(fn.id)
    );

    const rawNights = activeConfigs.reduce(
      (sum, fn) => sum + fn.nightsWeight,
      0
    );
    const venueNights = Math.max(1, Math.ceil(rawNights));

    // Scale decor modestly with guest count (baseline 250 guests)
    const guestScale = Math.max(0.75, Math.min(1.85, 0.65 + guestCount / 750));

    // 1. Venue & Stay
    const venueStayLakhs =
      (venueNights * activeTier.baseNightLakhs +
        (guestCount * venueNights * activeTier.stayPerGuestNightINR) / 100000) *
      activeTier.multiplier;

    // 2. Floral & Mandap Decor
    const decorLakhs =
      activeConfigs.reduce((sum, fn) => sum + fn.decorLakhs, 0) *
      activeTier.multiplier *
      guestScale;

    // 3. Culinary & Bar
    const cateringLakhs =
      (activeConfigs.reduce(
        (sum, fn) => sum + fn.cateringPerGuestINR * guestCount,
        0
      ) /
        100000) *
      activeTier.multiplier;

    // 4. Cinema & Photography
    const cinemaLakhs =
      (4.5 + activeConfigs.length * 1.45) * activeTier.multiplier;

    // 5. Entertainment
    const hasSangeet = selectedFunctions.includes('Sangeet');
    const hasReception = selectedFunctions.includes('Reception');
    const entertainmentLakhs =
      (3.0 +
        (hasSangeet ? 6.5 : 0) +
        (hasReception ? 3.5 : 0) +
        activeConfigs.length * 0.75) *
      activeTier.multiplier;

    // 6. Hospitality & Logistics
    const hospitalityLakhs =
      (2.5 + (guestCount * 750 * venueNights) / 100000) *
      activeTier.multiplier;

    const rawCategories = [
      { label: 'Venue & Stay', amountLakhs: venueStayLakhs },
      { label: 'Floral & Mandap Decor', amountLakhs: decorLakhs },
      { label: 'Culinary & Bar', amountLakhs: cateringLakhs },
      { label: 'Cinema & Photography', amountLakhs: cinemaLakhs },
      { label: 'Entertainment', amountLakhs: entertainmentLakhs },
      { label: 'Hospitality & Logistics', amountLakhs: hospitalityLakhs },
    ];

    const subtotalLakhs = rawCategories.reduce(
      (sum, c) => sum + c.amountLakhs,
      0
    );
    const contingencyLakhs = subtotalLakhs * 0.1;
    const totalLakhs = subtotalLakhs + contingencyLakhs;

    const categories: BreakdownCategory[] = rawCategories.map((c) => ({
      label: c.label,
      amountLakhs: Number(c.amountLakhs.toFixed(2)),
      sharePercent: Math.round((c.amountLakhs / totalLakhs) * 100),
    }));

    const contingencySharePercent = Math.round(
      (contingencyLakhs / totalLakhs) * 100
    );

    const perGuestINR = Math.round(
      (totalLakhs * 100000) / Math.max(1, guestCount)
    );

    return {
      venueNights,
      categories,
      subtotalLakhs: Number(subtotalLakhs.toFixed(2)),
      contingencyLakhs: Number(contingencyLakhs.toFixed(2)),
      contingencySharePercent,
      totalLakhs: Number(totalLakhs.toFixed(2)),
      perGuestINR,
    };
  }, [selectedFunctions, activeTier, guestCount]);

  const handleUnlockEstimate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isValidPhone(trimmedPhone)) {
      setFormError('Please enter a valid phone / WhatsApp number (at least 8 digits).');
      return;
    }

    setIsSubmitting(true);
    try {
      const totalFormatted = formatLakhsOrCrores(estimate.totalLakhs);
      const guestsLabel =
        guestCount >= 1000 ? '1,000+ Guests' : `${guestCount} Guests`;
      const functionsLabel = selectedFunctions.join(', ');
      const noteText = `Budget Calculator Lead — Tier: ${activeTier.label} | Guests: ${guestsLabel} | Functions (${estimate.venueNights} nights): ${functionsLabel} | Estimated Total: ${totalFormatted} (incl. 10% contingency)`;

      const breakdownPayload = [
        ...estimate.categories.map((c) => ({
          label: c.label,
          sharePercent: c.sharePercent,
          amountLakhs: c.amountLakhs,
        })),
        {
          label: 'Contingency Buffer (10%)',
          sharePercent: estimate.contingencySharePercent,
          amountLakhs: estimate.contingencyLakhs,
        },
      ];

      const result = await addLeadAsync({
        coupleName: trimmedName,
        email: '',
        phone: trimmedPhone,
        eventDate: `${estimate.venueNights} Night${estimate.venueNights > 1 ? 's' : ''} · ${selectedFunctions.length} Events`,
        location: activeTier.locationName,
        guestCount: guestsLabel,
        theme:
          activeTier.id === 'heritage-palace'
            ? 'Royal Heritage'
            : activeTier.id === 'beach-resort'
            ? 'Destination Beach/Hills'
            : 'Modern Minimal',
        budgetRange: `${totalFormatted} Estimated`,
        estimatedValueLakhs: estimate.totalLakhs,
        source: 'Budget Calculator',
        interestedIn: `Budget Calculator Lead: ${activeTier.label}`,
        budgetBreakdown: breakdownPayload,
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
        `Namaste The Wedding Dreams Concierge,\n\n` +
        `I just generated my wedding budget estimate on your website:\n` +
        `• Name: ${trimmedName}\n` +
        `• Destination Tier: ${activeTier.label}\n` +
        `• Guest Count: ${guestsLabel}\n` +
        `• Functions (${estimate.venueNights} nights): ${functionsLabel}\n` +
        `• Estimated Total (incl. 10% contingency): ${totalFormatted}\n\n` +
        `Please share curated venue & vendor recommendations for this blueprint.`;

      const whatsappUrl = buildWhatsAppUrl(
        data.brand.whatsappNumber || DEFAULT_CONCIERGE_WHATSAPP,
        whatsappMessage
      );

      setUnlockedSummary({
        name: trimmedName,
        totalFormatted,
        tierLabel: activeTier.label,
        guestsLabel,
        functionsLabel,
        nights: estimate.venueNights,
        whatsappUrl,
      });

      showToast(
        `Detailed ${totalFormatted} wedding estimate unlocked & saved to our concierge desk.`
      );
      setFullName('');
      setPhone('');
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
      className="bg-[#FBF7F0] text-[#1E1614] border-t border-[#C59B27]/35 py-24 lg:py-32"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-12">
        {/* Masthead */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex items-center gap-2 text-xs tracking-[0.16em] text-[#9E1B24] font-medium">
              <Flower2 className="w-3.5 h-3.5 text-[#D97B86]" strokeWidth={1.6} />
              <span>Interactive Destination Wedding Estimator</span>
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
              Select your ceremonies, destination tier, and guest count to model
              a realistic Indian destination wedding budget in real time.
            </p>
          </div>
        </div>

        {/* Two-Column Interactive Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Interactive Inputs Panel */}
          <div className="lg:col-span-5 bg-[#FFFDF9] border border-[#C59B27]/35 p-6 sm:p-8 space-y-7 rounded-2xl">
            {/* 1. Destination Tier Selector */}
            <div className="space-y-2.5">
              <label
                htmlFor="calc-destination-tier"
                className="text-xs font-medium tracking-[0.08em] text-[#5C4F47] uppercase inline-flex items-center gap-1.5"
              >
                <MapPin className="w-3.5 h-3.5 text-[#C59B27]" />
                <span>Destination Tier</span>
              </label>
              <CustomSelect
                id="calc-destination-tier"
                aria-label="Select Destination Tier"
                value={destinationTierId}
                onValueChange={(value) =>
                  setDestinationTierId(value as DestinationTierId)
                }
                className="h-12 border-[#C59B27]/40"
              >
                {DESTINATION_TIERS.map((tier) => (
                  <option key={tier.id} value={tier.id}>
                    {tier.label}
                  </option>
                ))}
              </CustomSelect>
              <p className="text-[11px] text-[#5C4F47]">
                Applies destination hospitality, venue buyout, and production
                cost multipliers ({activeTier.multiplier.toFixed(2)}x).
              </p>
            </div>

            {/* 2. Function / Event Toggles */}
            <div className="space-y-3 pt-6 border-t border-[#C59B27]/25">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium tracking-[0.08em] text-[#5C4F47] uppercase">
                  Functions &amp; Events
                </p>
                <span className="inline-flex items-center gap-1 text-xs text-[#9E1B24] font-medium tabular-nums">
                  <Moon className="w-3.5 h-3.5 text-[#C59B27]" />
                  {estimate.venueNights} Night
                  {estimate.venueNights > 1 ? 's' : ''} ·{' '}
                  {selectedFunctions.length} Events
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {FUNCTION_CONFIG.map((fn) => {
                  const active = selectedFunctions.includes(fn.id);
                  return (
                    <button
                      key={fn.id}
                      type="button"
                      onClick={() => toggleFunction(fn.id)}
                      aria-pressed={active}
                      className={`px-3.5 py-2.5 text-xs border transition-colors cursor-pointer inline-flex items-center gap-2 rounded-xl ${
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

            {/* 3. Guest Count Slider */}
            <div className="space-y-3 pt-6 border-t border-[#C59B27]/25">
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

            {/* Live Summary Highlight */}
            <div className="bg-[#F3EBE0] border border-[#C59B27]/40 p-5 rounded-2xl flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#9E1B24] font-medium">
                  Estimated Total Budget
                </p>
                <p className="text-[11px] text-[#5C4F47] mt-0.5">
                  Includes 10% contingency buffer
                </p>
              </div>
              <p className="font-serif text-3xl sm:text-4xl text-[#9E1B24] font-medium tabular-nums">
                {formatLakhsOrCrores(estimate.totalLakhs)}
              </p>
            </div>
          </div>

          {/* RIGHT: Visual Category Breakdown + Lead-Gated Full Estimate */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-6 sm:p-8 space-y-6 rounded-2xl">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#C59B27]/30">
                <div>
                  <p className="text-xs tracking-[0.12em] text-[#9E1B24] uppercase font-medium flex items-center gap-1.5">
                    <Calculator className="w-3.5 h-3.5 text-[#C59B27]" />
                    <span>Live Category Breakdown</span>
                  </p>
                  <p className="text-xs text-[#5C4F47] mt-1">
                    {activeTier.label} · {estimate.venueNights} Night
                    {estimate.venueNights > 1 ? 's' : ''} · {guestsDisplay}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-[11px] text-[#5C4F47]">
                    Approx. Investment / Guest
                  </p>
                  <p className="font-serif text-2xl text-[#1E1614] font-medium">
                    ₹{estimate.perGuestINR.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              {/* Category Progress Bars */}
              <div className="space-y-4">
                {estimate.categories.map((row) => (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3 text-xs sm:text-sm">
                      <span className="font-medium text-[#1E1614]">
                        {row.label}
                      </span>
                      <span className="tabular-nums text-[#5C4F47] shrink-0">
                        <strong className="text-[#1E1614] font-semibold">
                          {formatLakhsOrCrores(row.amountLakhs)}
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
                      <span>Contingency Buffer (Automatic 10%)</span>
                    </span>
                    <span className="tabular-nums text-[#5C4F47] shrink-0">
                      <strong className="text-[#9E1B24] font-semibold">
                        {formatLakhsOrCrores(estimate.contingencyLakhs)}
                      </strong>{' '}
                      ({estimate.contingencySharePercent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#F3EBE0] rounded-full overflow-hidden">
                    <motion.div
                      initial={false}
                      animate={{ width: '20%' }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full bg-[#9E1B24]/80 rounded-full"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Lead-Gated Full Estimate & WhatsApp CTA */}
            <div className="bg-[#F3EBE0] border border-[#C59B27]/45 p-6 sm:p-8 space-y-5 rounded-2xl">
              <div className="space-y-1.5">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Personalized Concierge Blueprint</span>
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                  Unlock Detailed Estimate &amp; Send to WhatsApp
                </h3>
                <p className="text-xs sm:text-sm text-[#5C4F47]">
                  Enter your name and phone number to save this estimate and
                  receive curated venue &amp; vendor pairings on WhatsApp.
                </p>
              </div>

              {unlockedSummary ? (
                <div className="bg-[#FFFDF9] border border-[#C59B27]/55 p-5 sm:p-6 space-y-4 rounded-2xl">
                  <div className="flex items-center gap-2 text-[#9E1B24] font-medium text-sm">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      Detailed Estimate Unlocked for {unlockedSummary.name}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#5C4F47] bg-[#FBF7F0] border border-[#C59B27]/30 p-4 rounded-xl">
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-[#9E1B24]">
                        Destination Tier
                      </span>
                      <span className="font-medium text-[#1E1614]">
                        {unlockedSummary.tierLabel}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-[#9E1B24]">
                        Estimated Total
                      </span>
                      <span className="font-serif text-lg font-medium text-[#1E1614]">
                        {unlockedSummary.totalFormatted}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-[#9E1B24]">
                        Scale &amp; Stay
                      </span>
                      <span className="font-medium text-[#1E1614]">
                        {unlockedSummary.guestsLabel} · {unlockedSummary.nights}{' '}
                        Night{unlockedSummary.nights > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-[#9E1B24]">
                        Selected Events
                      </span>
                      <span className="font-medium text-[#1E1614]">
                        {unlockedSummary.functionsLabel}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a
                      href={unlockedSummary.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium transition-colors rounded-xl"
                    >
                      <MessageCircle className="w-4 h-4 text-[#F3DF99]" />
                      <span>Send to WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setUnlockedSummary(null)}
                      className="px-4 py-2.5 border border-[#C59B27]/45 bg-[#FBF7F0] hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] transition-colors cursor-pointer rounded-xl"
                    >
                      Recalculate Estimate
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleUnlockEstimate}
                  noValidate
                  className="space-y-3.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                      placeholder="Phone / WhatsApp Number *"
                      aria-label="Phone Number"
                      className="h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] tabular-nums rounded-xl disabled:opacity-60"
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
                    className="w-full h-12 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-sm font-medium tracking-[0.03em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-70 rounded-xl"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#F3DF99]" />
                        <span>Unlocking Detailed Estimate...</span>
                      </>
                    ) : (
                      <>
                        <span>Unlock Detailed Estimate &amp; Send to WhatsApp</span>
                        <MessageCircle className="w-4 h-4 text-[#F3DF99]" />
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
