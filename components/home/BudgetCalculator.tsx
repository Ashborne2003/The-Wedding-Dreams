'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Calculator,
  Check,
  FileDown,
  Flower2,
  Send,
  Users,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { exportBudgetProposalPDF } from '@/lib/pdf-proposal';
import { ProposalLeadModal } from '@/components/ui/ProposalLeadModal';

const FUNCTION_OPTIONS = [
  'Roka / Engagement',
  'Haldi',
  'Mehendi',
  'Sangeet / Cocktail',
  'Wedding Day',
  'Reception',
] as const;

const DURATION_OPTIONS = ['1 Day', '2 Days', '3 Days', '4+ Days'] as const;

const CALCULATOR_THEMES = [
  'Royal Heritage',
  'Pastel Floral',
  'Modern Minimal',
  'Sufi Night',
  'Destination Luxury',
] as const;

type CalcTheme = (typeof CALCULATOR_THEMES)[number];
type DurationOption = (typeof DURATION_OPTIONS)[number];

interface BreakdownRow {
  label: string;
  sharePercent: number;
  amountLakhs: number;
  tone: 'crimson' | 'gold';
}

function formatLakhsOrCrores(lakhs: number): string {
  if (lakhs >= 100) {
    const cr = lakhs / 100;
    return `₹${cr.toFixed(cr % 1 === 0 ? 1 : 2)} Cr`;
  }
  return `₹${lakhs.toFixed(lakhs >= 10 ? 1 : 2)} L`;
}

export function BudgetCalculator() {
  const { data, addLead, showToast } = useTWDData();

  // Interactive Calculator Controls
  const [totalBudgetLakhs, setTotalBudgetLakhs] = useState<number>(85);
  const [selectedFunctions, setSelectedFunctions] = useState<string[]>([
    'Haldi',
    'Mehendi',
    'Sangeet / Cocktail',
    'Wedding Day',
  ]);
  const [duration, setDuration] = useState<DurationOption>('3 Days');
  const [theme, setTheme] = useState<CalcTheme>('Royal Heritage');
  const [guestCount, setGuestCount] = useState<number>(350);

  // Proposal Capture Form
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedSummary, setSubmittedSummary] = useState<string | null>(null);
  const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);

  const toggleFunction = (fnName: string) => {
    setSelectedFunctions((prev) => {
      if (prev.includes(fnName)) {
        if (prev.length === 1) return prev; // Keep at least one ceremony active
        return prev.filter((item) => item !== fnName);
      }
      return [...prev, fnName];
    });
  };

  const breakdown = useMemo<BreakdownRow[]>(() => {
    // Base royal Indian wedding weight distribution
    let venue = 30;
    let decor = 21;
    let catering = 20;
    let photo = 9;
    let entertainment = 8;
    let styling = 7;
    let logistics = 5;

    // Theme adjustments
    if (theme === 'Royal Heritage') {
      venue += 2;
      decor += 3;
      entertainment -= 1;
      styling -= 1;
    } else if (theme === 'Pastel Floral') {
      decor += 4;
      photo += 1;
      entertainment -= 2;
      venue -= 1;
    } else if (theme === 'Modern Minimal') {
      catering += 2;
      photo += 2;
      decor -= 2;
    } else if (theme === 'Sufi Night') {
      entertainment += 4;
      decor += 1;
      styling -= 1;
    } else if (theme === 'Destination Luxury') {
      venue += 5;
      logistics += 3;
      catering -= 2;
      styling -= 1;
    }

    // Duration adjustments
    if (duration === '3 Days') {
      venue += 2;
      logistics += 1;
    } else if (duration === '4+ Days') {
      venue += 4;
      logistics += 2;
      catering += 1;
    }

    // Guest count adjustments
    if (guestCount >= 600) {
      catering += 4;
      logistics += 1;
      photo -= 1;
    } else if (guestCount <= 150) {
      decor += 2;
      photo += 2;
      catering -= 3;
    }

    // Function count adjustments
    const hasSangeet = selectedFunctions.includes('Sangeet / Cocktail');
    const hasReception = selectedFunctions.includes('Reception');
    if (hasSangeet) entertainment += 2;
    if (hasReception) decor += 1.5;
    if (selectedFunctions.length >= 5) {
      decor += 1.5;
      logistics += 1.5;
    }

    const rawWeights = [
      { label: 'Venue & Accommodation', weight: venue, tone: 'crimson' as const },
      {
        label: 'Architectural Decor & Scenography',
        weight: decor,
        tone: 'gold' as const,
      },
      { label: 'Catering & Bar', weight: catering, tone: 'crimson' as const },
      { label: 'Photography & Media', weight: photo, tone: 'gold' as const },
      {
        label: 'Entertainment & Artists',
        weight: entertainment,
        tone: 'crimson' as const,
      },
      {
        label: 'Bridal/Groom & Invites',
        weight: styling,
        tone: 'gold' as const,
      },
      {
        label: 'Logistics/Backend Contingency',
        weight: logistics,
        tone: 'crimson' as const,
      },
    ];

    const sum = rawWeights.reduce((acc, item) => acc + item.weight, 0);

    return rawWeights.map((item) => {
      const sharePercent = Math.round((item.weight / sum) * 100);
      const amountLakhs = Number(
        ((totalBudgetLakhs * item.weight) / sum).toFixed(2)
      );
      return {
        label: item.label,
        sharePercent,
        amountLakhs,
        tone: item.tone,
      };
    });
  }, [totalBudgetLakhs, selectedFunctions, duration, theme, guestCount]);

  const perGuestEstimateINR = Math.round(
    (totalBudgetLakhs * 100000) / Math.max(1, guestCount)
  );

  const handleSaveEstimate = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!clientName.trim() || !clientPhone.trim() || !clientEmail.trim()) {
      setFormError(
        'Please enter your name, phone number, and email to receive your custom wedding proposal.'
      );
      return;
    }

    const breakdownLines = breakdown
      .map(
        (b) =>
          `${b.label}: ${formatLakhsOrCrores(b.amountLakhs)} (${b.sharePercent}%)`
      )
      .join(' | ');

    const guestBucket =
      guestCount < 100
        ? 'Under 100'
        : guestCount <= 300
        ? '100–300'
        : guestCount <= 700
        ? '300–700'
        : '700+';

    addLead({
      coupleName: clientName.trim(),
      email: clientEmail.trim(),
      phone: clientPhone.trim(),
      eventDate: `${duration} Celebration`,
      location: 'Delhi NCR',
      guestCount: `${guestCount} Guests (${guestBucket})`,
      theme,
      budgetRange: `${formatLakhsOrCrores(totalBudgetLakhs)} Estimated`,
      estimatedValueLakhs: totalBudgetLakhs,
      source: 'Budget Calculator',
      interestedIn: `Budget Calculator Proposal (${selectedFunctions.join(', ')})`,
      budgetBreakdown: breakdown.map((b) => ({
        label: b.label,
        sharePercent: b.sharePercent,
        amountLakhs: b.amountLakhs,
      })),
      message: `Functions: ${selectedFunctions.join(
        ', '
      )} · Duration: ${duration} · Theme: ${theme} · Guests: ${guestCount} · Breakdown — ${breakdownLines}`,
    });

    setSubmittedSummary(
      `${formatLakhsOrCrores(totalBudgetLakhs)} · ${duration} · ${theme}`
    );
    showToast(
      `Your ${formatLakhsOrCrores(totalBudgetLakhs)} wedding blueprint has been saved to our concierge CRM.`
    );
    setClientName('');
    setClientPhone('');
    setClientEmail('');
  };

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
              <span>Interactive Wedding Financial Blueprint</span>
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
              Model your multi-day Indian wedding allocation in real time across
              venues, architectural decor, gastronomy, photography, and live
              entertainment.
            </p>
          </div>
        </div>

        {/* Two-Column Interactive Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Interactive Inputs Panel */}
          <div className="lg:col-span-6 bg-[#FFFDF9] border border-[#C59B27]/35 p-6 sm:p-9 space-y-8 rounded-2xl">
            {/* 1. Total Estimated Budget */}
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-4">
                <label
                  htmlFor="calc-budget-slider"
                  className="text-xs font-medium tracking-[0.08em] text-[#5C4F47] uppercase"
                >
                  Total Estimated Budget
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-serif text-3xl text-[#9E1B24] font-medium tabular-nums">
                    {totalBudgetLakhs >= 500
                      ? '₹5.0 Cr+'
                      : formatLakhsOrCrores(totalBudgetLakhs)}
                  </span>
                </div>
              </div>

              <input
                id="calc-budget-slider"
                type="range"
                min={10}
                max={500}
                step={5}
                value={totalBudgetLakhs}
                onChange={(e) => setTotalBudgetLakhs(Number(e.target.value))}
                className="w-full accent-[#9E1B24] cursor-pointer"
              />

              <div className="flex items-center justify-between text-[11px] text-[#5C4F47] tabular-nums">
                <span>₹10 Lakhs</span>
                <span>₹1 Crore</span>
                <span>₹2.5 Crores</span>
                <span>₹5 Crores+</span>
              </div>

              <div className="pt-1 flex items-center gap-3">
                <label
                  htmlFor="calc-budget-number"
                  className="text-xs text-[#5C4F47]"
                >
                  Exact Amount (₹ Lakhs):
                </label>
                <input
                  id="calc-budget-number"
                  type="number"
                  min={10}
                  max={1000}
                  step={5}
                  value={totalBudgetLakhs}
                  onChange={(e) => {
                    const val = Math.max(
                      10,
                      Math.min(1000, Number(e.target.value) || 10)
                    );
                    setTotalBudgetLakhs(val);
                  }}
                  className="w-28 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-sm text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24] rounded-xl"
                />
              </div>
            </div>

            {/* 2. Wedding Function Types (Multi-Select) */}
            <div className="space-y-3 pt-6 border-t border-[#C59B27]/25">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium tracking-[0.08em] text-[#5C4F47] uppercase">
                  Wedding Functions Included
                </p>
                <span className="text-xs text-[#9E1B24] tabular-nums">
                  {selectedFunctions.length} selected
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {FUNCTION_OPTIONS.map((fn) => {
                  const active = selectedFunctions.includes(fn);
                  return (
                    <button
                      key={fn}
                      type="button"
                      onClick={() => toggleFunction(fn)}
                      aria-pressed={active}
                      className={`px-3 py-2.5 text-xs border text-left transition-colors cursor-pointer flex items-center justify-between gap-1.5 rounded-xl ${
                        active
                          ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9] font-medium'
                          : 'border-[#C59B27]/35 bg-[#FBF7F0] text-[#1E1614] hover:border-[#9E1B24]'
                      }`}
                    >
                      <span className="truncate">{fn}</span>
                      {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Duration */}
            <div className="space-y-3 pt-6 border-t border-[#C59B27]/25">
              <p className="text-xs font-medium tracking-[0.08em] text-[#5C4F47] uppercase">
                Celebration Duration
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {DURATION_OPTIONS.map((opt) => {
                  const active = duration === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setDuration(opt)}
                      aria-pressed={active}
                      className={`min-h-[44px] py-2.5 px-2 text-xs border text-center transition-colors cursor-pointer rounded-xl ${
                        active
                          ? 'border-[#C59B27] bg-[#F3EBE0] text-[#9E1B24] font-semibold'
                          : 'border-[#C59B27]/35 bg-[#FBF7F0] text-[#1E1614] hover:border-[#9E1B24]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Celebration Theme */}
            <div className="space-y-3 pt-6 border-t border-[#C59B27]/25">
              <p className="text-xs font-medium tracking-[0.08em] text-[#5C4F47] uppercase">
                Celebration Aesthetic Theme
              </p>
              <div className="flex flex-wrap gap-2">
                {CALCULATOR_THEMES.map((item) => {
                  const active = theme === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setTheme(item)}
                      aria-pressed={active}
                      className={`px-3.5 py-2 text-xs border transition-colors cursor-pointer rounded-xl ${
                        active
                          ? 'border-[#9E1B24] bg-[#9E1B24] text-[#FFFDF9] font-medium'
                          : 'border-[#C59B27]/35 bg-[#FBF7F0] text-[#1E1614] hover:border-[#9E1B24]'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Guest Count Slider */}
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
                  {guestCount >= 1500 ? '1,500+ Guests' : `${guestCount} Guests`}
                </span>
              </div>

              <input
                id="calc-guest-slider"
                type="range"
                min={50}
                max={1500}
                step={25}
                value={guestCount}
                onChange={(e) => setGuestCount(Number(e.target.value))}
                className="w-full accent-[#C59B27] cursor-pointer"
              />
              <div className="flex items-center justify-between text-[11px] text-[#5C4F47] tabular-nums">
                <span>50 Intimate</span>
                <span>350 Palace</span>
                <span>800 Grand</span>
                <span>1,500+ Royal</span>
              </div>
            </div>
          </div>

          {/* RIGHT: Live Output Panel + Proposal Capture */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-6 sm:p-9 space-y-6 rounded-2xl">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#C59B27]/30">
                <div>
                  <p className="text-xs tracking-[0.12em] text-[#9E1B24] uppercase font-medium flex items-center gap-1.5">
                    <Calculator className="w-3.5 h-3.5 text-[#C59B27]" />
                    <span>Recommended Category Allocation</span>
                  </p>
                  <p className="text-xs text-[#5C4F47] mt-1">
                    {duration} · {theme} · {selectedFunctions.length} Functions
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-[11px] text-[#5C4F47]">
                    Approx. Investment / Guest
                  </p>
                  <p className="font-serif text-2xl text-[#1E1614] font-medium">
                    ₹{perGuestEstimateINR.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              {/* Animated Category Progress Bars */}
              <div className="space-y-4">
                {breakdown.map((row) => (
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
                    <div className="h-2 w-full bg-[#F3EBE0] overflow-hidden">
                      <motion.div
                        initial={false}
                        animate={{ width: `${Math.min(100, row.sharePercent * 2.15)}%` }}
                        transition={{
                          duration: 0.45,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`h-full ${
                          row.tone === 'crimson'
                            ? 'bg-[#9E1B24]'
                            : 'bg-[#C59B27]'
                        }`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#C59B27]/25 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] text-[#5C4F47]">
                  Includes bespoke brand styling &amp; category breakdown
                </p>
                <button
                  type="button"
                  onClick={() => setIsProposalModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#C59B27]/65 bg-[#FBF7F0] hover:border-[#9E1B24] hover:text-[#9E1B24] text-xs font-medium text-[#1E1614] transition-colors cursor-pointer rounded-xl"
                >
                  <FileDown className="w-3.5 h-3.5 text-[#9E1B24]" />
                  <span>Download Proposal as PDF</span>
                </button>
              </div>
            </div>

            {/* Save Estimate & Request Custom Proposal Form */}
            <div className="bg-[#F3EBE0] border border-[#C59B27]/40 p-6 sm:p-8 space-y-5 rounded-2xl">
              <div className="space-y-1.5">
                <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                  Save Estimate &amp; Request Custom Proposal
                </h3>
                <p className="text-xs sm:text-sm text-[#5C4F47]">
                  Lock in this financial blueprint and receive a tailored
                  venue + vendor shortlist matched to your budget.
                </p>
              </div>

              {submittedSummary ? (
                <div className="bg-[#FFFDF9] border border-[#C59B27]/50 p-5 space-y-3 rounded-2xl">
                  <div className="flex items-center gap-2 text-[#9E1B24] font-medium text-sm">
                    <Check className="w-4 h-4" />
                    <span>Budget Blueprint Saved to Our Concierge Desk</span>
                  </div>
                  <p className="text-xs text-[#5C4F47] leading-relaxed">
                    Your estimate ({submittedSummary}) has been logged into our
                    CRM. Our lead wedding producer will reach out within 24
                    hours with matching venues and 14-category vendor pairings.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedSummary(null)}
                    className="text-xs font-medium text-[#9E1B24] hover:text-[#1E1614] underline underline-offset-4 cursor-pointer rounded-xl"
                  >
                    Create Another Estimate
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveEstimate} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Your Full Name *"
                      className="h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/35 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
                    />
                    <input
                      type="tel"
                      required
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="Phone / WhatsApp *"
                      className="h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/35 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] tabular-nums rounded-xl"
                    />
                    <input
                      type="email"
                      required
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="Email Address *"
                      className="h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/35 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
                    />
                  </div>

                  {formError && (
                    <p className="text-xs text-[#9E1B24] font-medium">
                      {formError}
                    </p>
                  )}

                  <MagneticButton
                    type="submit"
                    wrapperClassName="w-full flex"
                    className="w-full h-12 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-sm font-medium tracking-[0.03em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer rounded-xl"
                  >
                    <span>Save Estimate &amp; Request Custom Proposal</span>
                    <Send className="w-3.5 h-3.5 text-[#F3DF99]" />
                  </MagneticButton>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      <ProposalLeadModal
        isOpen={isProposalModalOpen}
        context={{
          proposalName: `Wedding Budget Proposal (${selectedFunctions.join(', ')})`,
          proposalType: 'Budget Proposal',
          defaultLocation: 'Delhi NCR / Destination',
          guestCount: `${guestCount} Guests`,
          theme,
          budgetRange: `₹${totalBudgetLakhs} Lakhs (${duration})`,
          estimatedValueLakhs: totalBudgetLakhs,
          budgetBreakdown: breakdown.map((b) => ({
            label: b.label,
            sharePercent: b.sharePercent,
            amountLakhs: b.amountLakhs,
          })),
        }}
        onClose={() => setIsProposalModalOpen(false)}
        onGeneratePdf={async () => {
          await exportBudgetProposalPDF({
            totalBudgetLakhs,
            perGuestINR: perGuestEstimateINR,
            guestCount,
            duration,
            theme,
            selectedFunctions,
            breakdown: breakdown.map((b) => ({
              label: b.label,
              sharePercent: b.sharePercent,
              amountLakhs: b.amountLakhs,
            })),
            brand: data.brand,
          });
        }}
        successToastMessage="Downloaded branded Wedding Budget Proposal PDF."
      />
    </section>
  );
}
