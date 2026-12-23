'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Building2,
  ClipboardCheck,
  Compass,
  Crown,
  FileSignature,
  Film,
  Handshake,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { MagneticButton } from '@/components/ui/MagneticButton';
import {
  AmbientFloralVideo,
  FLORAL_VIDEOS,
} from '@/components/ui/AmbientFloralVideo';

type PartnerShowcaseMode = 'venues' | 'vendors';

interface PartnerBenefitItem {
  index: string;
  title: string;
  description: string;
  venueFocus: string;
  vendorFocus: string;
  icon: React.ElementType;
}

const PARTNER_BENEFITS: PartnerBenefitItem[] = [
  {
    index: '01',
    title: 'Pre-Vetted High-Intent Families',
    description:
      'Connect directly with serious luxury wedding families actively planning ₹25L to ₹5Cr+ celebrations—no time-wasting cold inquiries.',
    venueFocus: 'Multi-day full buyouts & confirmed guest blocks',
    vendorFocus: 'Decision-ready hosts with defined production budgets',
    icon: Users,
  },
  {
    index: '02',
    title: 'Featured in Custom Client Proposals',
    description:
      'Get shortlisted directly inside our personalized Wedding Quiz blueprints, Budget Calculator recommendations, and private family consultations.',
    venueFocus: 'Matched by guest capacity, season & architectural style',
    vendorFocus: 'Paired into curated 14-category artisan dossiers',
    icon: Crown,
  },
  {
    index: '03',
    title: 'Editorial Photo & HD Video Showcase',
    description:
      'Present your venue or craft in its finest light with dedicated high-resolution galleries and 30-second HD highlight reels.',
    venueFocus: 'Lawn walkthroughs, palace courtyards & suite previews',
    vendorFocus: 'Signature mandaps, culinary counters & live showreels',
    icon: Film,
  },
  {
    index: '04',
    title: 'Verified Atelier Partner Badge',
    description:
      'Stand out with our official curation badge, giving discerning families immediate confidence in your quality and reliability.',
    venueFocus: 'Signals hospitality pedigree & audited event readiness',
    vendorFocus: 'Distinguishes master ateliers in competitive categories',
    icon: ShieldCheck,
  },
  {
    index: '05',
    title: 'Seamless War-Room Coordination',
    description:
      'Work alongside our structured planning and logistics team—clear briefs, confirmed timelines, and smooth on-ground execution.',
    venueFocus: 'Unified load-in schedules, hospitality desks & VIP flow',
    vendorFocus: 'Detailed technical riders, cue sheets & timely sign-offs',
    icon: ClipboardCheck,
  },
  {
    index: '06',
    title: 'Pan-India Destination Reach',
    description:
      'Expand beyond local word-of-mouth to destination wedding clients across Delhi NCR, Udaipur, Jaipur, Jim Corbett, Mussoorie, and 22+ premier locations.',
    venueFocus: 'Attracts travelling NRI & metro families year-round',
    vendorFocus: 'Opens destination commissions across North & West India',
    icon: Compass,
  },
];

const MODE_HIGHLIGHTS: Record<
  PartnerShowcaseMode,
  {
    eyebrow: string;
    stripTitle: string;
    stripMeta: string;
    ctaNote: string;
  }
> = {
  venues: {
    eyebrow: 'Curated Estates & Hospitality Properties',
    stripTitle: 'Palaces, Heritage Forts, Luxury Resorts & Farmhouses',
    stripMeta: '8 Venue Categories · 22+ Iconic Indian Destinations',
    ctaNote: 'Register your palace, estate, ballroom, or destination resort',
  },
  vendors: {
    eyebrow: 'Master Craftsmen & Production Houses',
    stripTitle:
      'Decorators, Caterers, Photographers, Entertainers & 14 Specialized Verticals',
    stripMeta: '14 Artisan Disciplines · Bespoke Destination Commissions',
    ctaNote: 'Register your decor house, culinary studio, or specialist craft',
  },
};

const ONBOARDING_STEPS = [
  {
    num: '1',
    label: 'Submit Details & Media',
    icon: Award,
  },
  {
    num: '2',
    label: 'Digital Brand Consent',
    icon: FileSignature,
  },
  {
    num: '3',
    label: 'Verification & Live Listing',
    icon: ShieldCheck,
  },
];

export function BecomePartnerShowcase() {
  const { navigateTo } = useTWDData();
  const prefersReducedMotion = useReducedMotion();
  const [mode, setMode] = useState<PartnerShowcaseMode>('venues');
  const [cardsInView, setCardsInView] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const el = gridRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setCardsInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  const cardsVisible = Boolean(prefersReducedMotion) || cardsInView;

  const activeHighlight = MODE_HIGHLIGHTS[mode];

  return (
    <section
      id="become-a-partner"
      aria-labelledby="partner-showcase-heading"
      className="relative bg-[#FBF7F0] text-[#1E1614] border-t border-[#C59B27]/35 py-24 lg:py-32 overflow-x-clip"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0"
      >
        <AmbientFloralVideo
          src={FLORAL_VIDEOS.topLeft}
          className="absolute top-0 left-0 w-24 sm:w-36 md:w-52 lg:w-60 opacity-90"
        />
        <AmbientFloralVideo
          src={FLORAL_VIDEOS.topRight}
          className="absolute top-0 right-0 w-24 sm:w-36 md:w-52 lg:w-60 opacity-90"
        />
      </div>

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-12 lg:space-y-14">
        {/* 1. Editorial Section Header */}
        <header className="max-w-3xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center justify-center gap-2 text-xs tracking-[0.18em] text-[#9A7412] font-semibold uppercase">
            <Handshake className="w-3.5 h-3.5 text-[#C59B27]" strokeWidth={1.7} />
            <span>PARTNER WITH THE ATELIER</span>
          </div>

          <h2
            id="partner-showcase-heading"
            className="font-serif text-[clamp(2.35rem,4.2vw,3.75rem)] leading-[1.07] font-normal text-[#1E1614] text-balance"
          >
            Grow Your Brand With{' '}
            <span className="italic text-[#9E1B24]">
              The Wedding Dreams
              <sup className="text-[0.55em] align-super ml-0.5 text-[#C59B27] font-sans font-semibold not-italic">
                ®
              </sup>
            </span>
          </h2>

          <p className="text-sm sm:text-base text-[#5C4F47] leading-relaxed max-w-2xl mx-auto text-balance">
            An invitation for India&apos;s finest luxury venues and master
            wedding artisans to join our curated hospitality network across 22+
            iconic destinations—where bespoke celebrations meet discerning
            families.
          </p>
        </header>

        {/* 2. Interactive Partner Mode Switcher (Refined Pill Toggle + Animated Highlight Strip) */}
        <div className="space-y-6">
          <div className="flex justify-center">
            <div
              role="tablist"
              aria-label="Partner Partnership Mode"
              className="inline-flex items-center p-1.5 rounded-full bg-[#F3EBE0] border border-[#C59B27]/50 shadow-[0_10px_28px_-18px_rgba(30,22,20,0.22)]"
            >
              {(
                [
                  {
                    id: 'venues' as const,
                    label: 'For Venue Owners',
                    icon: Building2,
                  },
                  {
                    id: 'vendors' as const,
                    label: 'For Wedding Vendors',
                    icon: Sparkles,
                  },
                ] as const
              ).map((tab) => {
                const isActive = mode === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setMode(tab.id)}
                    className={`relative min-h-[44px] px-5 sm:px-7 py-2.5 rounded-full text-xs sm:text-sm font-medium tracking-[0.02em] inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27] ${
                      isActive
                        ? 'text-[#FFFDF9]'
                        : 'text-[#1E1614]/80 hover:text-[#9E1B24]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="partnerShowcaseModePill"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 34 }
                        }
                        className="absolute inset-0 rounded-full bg-[#9E1B24] border border-[#C59B27]/55 shadow-[0_8px_20px_-10px_rgba(158,27,36,0.65)]"
                      />
                    )}
                    <Icon
                      className={`relative z-10 w-4 h-4 shrink-0 transition-colors ${
                        isActive ? 'text-[#F3DF99]' : 'text-[#C59B27]'
                      }`}
                      strokeWidth={1.7}
                    />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Smoothly Transitioning Tailored Highlight Strip */}
          <div className="max-w-4xl mx-auto">
            <div className="bg-[#FFFDF9] border border-[#C59B27]/40 px-5 sm:px-8 py-4 sm:py-5 rounded-2xl">
              <AnimatePresence mode="wait">
                <motion.div
                  key={mode}
                  initial={
                    prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -8 }
                  }
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.25,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 text-center md:text-left"
                >
                  <div className="space-y-0.5">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#9A7412] font-semibold">
                      {activeHighlight.eyebrow}
                    </p>
                    <p className="font-serif text-xl sm:text-2xl text-[#1E1614] leading-snug">
                      {activeHighlight.stripTitle}
                    </p>
                  </div>
                  <p className="text-xs text-[#5C4F47] md:text-right shrink-0 tabular-nums">
                    {activeHighlight.stripMeta}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* 3. 6 Animated Interactive Benefit Cards */}
        <div
          ref={gridRef}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {PARTNER_BENEFITS.map((benefit, idx) => {
            const Icon = benefit.icon;
            const tailoredAngle =
              mode === 'venues' ? benefit.venueFocus : benefit.vendorFocus;

            return (
              <motion.article
                key={benefit.title}
                tabIndex={0}
                initial={
                  prefersReducedMotion
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: 24 }
                }
                animate={
                  cardsVisible
                    ? { opacity: 1, y: 0 }
                    : prefersReducedMotion
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: 24 }
                }
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.52,
                  delay: prefersReducedMotion ? 0 : idx * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="group relative bg-[#FFFDF9] border border-[#C59B27]/35 p-7 sm:p-8 flex flex-col justify-between gap-6 transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 focus-visible:-translate-y-1.5 hover:border-[#C59B27] focus-visible:border-[#C59B27] hover:shadow-[0_22px_46px_-22px_rgba(197,155,39,0.42)] focus-visible:shadow-[0_22px_46px_-22px_rgba(197,155,39,0.42)] focus-visible:outline-none"
              >
                {/* Sleek Antique Gold Architectural Corner Accent Line (Top-Right) */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 w-9 h-9 opacity-45 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200"
                >
                  <span className="absolute top-0 right-0 h-[2px] w-full bg-[#C59B27] origin-right scale-x-50 group-hover:scale-x-100 group-focus-visible:scale-x-100 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]" />
                  <span className="absolute top-0 right-0 w-[2px] h-full bg-[#C59B27] origin-top scale-y-50 group-hover:scale-y-100 group-focus-visible:scale-y-100 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]" />
                </span>

                {/* Subtle Bottom-Left Corner Accent Line on Hover/Focus */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-0 w-6 h-6 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200"
                >
                  <span className="absolute bottom-0 left-0 h-[1.5px] w-full bg-[#9E1B24]/70" />
                  <span className="absolute bottom-0 left-0 w-[1.5px] h-full bg-[#9E1B24]/70" />
                </span>

                <div className="space-y-5">
                  {/* Top Row: Refined Icon Frame + Editorial Number */}
                  <div className="flex items-center justify-between gap-4">
                    <div className="w-12 h-12 border border-[#C59B27]/45 bg-[#FBF7F0] group-hover:bg-[#F3EBE0] group-hover:border-[#C59B27] group-focus-visible:bg-[#F3EBE0] flex items-center justify-center transition-colors duration-200">
                      <Icon
                        className="w-5 h-5 text-[#C59B27] group-hover:text-[#9E1B24] group-focus-visible:text-[#9E1B24] transition-colors duration-200"
                        strokeWidth={1.6}
                      />
                    </div>
                    <span className="font-serif text-lg text-[#9A7412]/80 tabular-nums tracking-[0.06em]">
                      {benefit.index}
                    </span>
                  </div>

                  {/* Card Heading & Description */}
                  <div className="space-y-2.5">
                    <h3 className="font-serif text-2xl sm:text-[26px] leading-[1.2] font-medium text-[#1E1614] group-hover:text-[#9E1B24] group-focus-visible:text-[#9E1B24] transition-colors duration-200">
                      {benefit.title}
                    </h3>
                    <p className="text-sm text-[#5C4F47] leading-relaxed">
                      {benefit.description}
                    </p>
                  </div>
                </div>

                {/* Mode-Adapted Value Line (Clean Unboxed Editorial Footer) */}
                <div className="pt-4 border-t border-[#C59B27]/25 min-h-[2.75rem] flex items-center">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={`${benefit.index}-${mode}`}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, x: mode === 'venues' ? -6 : 6 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: mode === 'venues' ? 6 : -6 }
                      }
                      transition={{
                        duration: prefersReducedMotion ? 0 : 0.22,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="text-xs text-[#9A7412] font-medium leading-snug"
                    >
                      <span className="text-[#9E1B24] mr-1.5">
                        {mode === 'venues' ? 'Venues ·' : 'Vendors ·'}
                      </span>
                      <span className="text-[#5C4F47] font-normal">
                        {tailoredAngle}
                      </span>
                    </motion.p>
                  </AnimatePresence>
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* 4. Bottom Interactive Champagne & Gold CTA Banner */}
        <div className="bg-[#F3EBE0] border border-[#C59B27]/55 p-6 sm:p-8 lg:p-10 shadow-[0_20px_50px_-30px_rgba(30,22,20,0.2)] rounded-2xl">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-7">
            {/* Left: 3-Step Micro-Flow */}
            <div className="space-y-3.5">
              <p className="text-xs uppercase tracking-[0.16em] text-[#9A7412] font-semibold">
                Curated Onboarding Process · {activeHighlight.ctaNote}
              </p>

              <ol
                aria-label="Partner Onboarding Steps"
                className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-3 sm:gap-y-2.5 sm:gap-x-3 text-sm text-[#1E1614]"
              >
                {ONBOARDING_STEPS.map((step, idx) => {
                  const StepIcon = step.icon;
                  return (
                    <li
                      key={step.num}
                      className="inline-flex items-center gap-2.5"
                    >
                      <span className="inline-flex items-center gap-2">
                        <span className="w-6 h-6 border border-[#C59B27]/70 bg-[#FFFDF9] text-[#9E1B24] text-xs font-semibold tabular-nums flex items-center justify-center shrink-0">
                          {step.num}
                        </span>
                        <StepIcon
                          className="w-3.5 h-3.5 text-[#C59B27] shrink-0 hidden sm:inline"
                          strokeWidth={1.7}
                        />
                        <span className="font-medium text-[#1E1614] whitespace-nowrap">
                          {step.label}
                        </span>
                      </span>

                      {idx < ONBOARDING_STEPS.length - 1 && (
                        <ArrowRight
                          aria-hidden="true"
                          className="w-4 h-4 text-[#C59B27] shrink-0 hidden sm:inline ml-1"
                          strokeWidth={1.6}
                        />
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Right: Prominent Crimson/Gold CTA Button */}
            <div className="shrink-0">
              <MagneticButton
                type="button"
                onClick={() => navigateTo('partner')}
                className="group w-full sm:w-auto min-h-[52px] px-7 py-3.5 bg-[#9E1B24] hover:bg-[#82151D] border border-[#C59B27]/65 text-[#FFFDF9] text-sm font-medium tracking-[0.03em] inline-flex items-center justify-center gap-2.5 transition-colors duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer whitespace-nowrap shadow-[0_14px_30px_-14px_rgba(158,27,36,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27] rounded-xl"
              >
                <span>Become a Partner</span>
                <ArrowRight
                  className="w-4 h-4 text-[#F3DF99] transition-transform duration-200 group-hover:translate-x-1"
                  strokeWidth={1.9}
                />
              </MagneticButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
