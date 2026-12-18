'use client';

import React, { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { optimizeCloudinaryVideoUrl, optimizeLocalHeroPoster } from '@/lib/utils';
import { useIsMobileViewport } from '@/hooks/useResponsiveVideoSrc';
import {
  ArrowRight,
  Briefcase,
  Compass,
  Landmark,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';

const CAREERS_AMBIENT_VIDEO_URL = '';
const CAREERS_FALLBACK_POSTER = '/images/hero-grand-reception.jpg';

const CULTURE_PERKS = [
  {
    icon: Landmark,
    title: 'Iconic Heritage Venues',
    detail:
      'Produce flagship multi-day celebrations across Udaipur palaces, Jaipur forts, South Delhi estates, and Himalayan retreats.',
  },
  {
    icon: Sparkles,
    title: 'Creative Autonomy',
    detail:
      'Shape bespoke architectural scenography, floral couture, and guest hospitality rituals alongside master artisans.',
  },
  {
    icon: TrendingUp,
    title: 'Fast-Track Growth',
    detail:
      'Step rapidly into senior show-calling, design leadership, and destination production ownership across India’s peak seasons.',
  },
];

export function JoinWithUsSection() {
  const { data, navigateTo } = useTWDData();
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInView(sectionRef, { once: true, amount: 0.2 });
  const [videoFailed, setVideoFailed] = useState(false);
  const isMobile = useIsMobileViewport(768);
  const effectiveVideoUrl = optimizeCloudinaryVideoUrl(
    CAREERS_AMBIENT_VIDEO_URL,
    { isMobile, quality: 'good' }
  );

  const visible = Boolean(prefersReducedMotion) || inView;

  const activeJobs = useMemo(
    () => (data.jobOpenings || []).filter((job) => job.isActive),
    [data.jobOpenings]
  );

  const openCount = activeJobs.length;
  const openCountLabel =
    openCount === 1 ? '1 Open Position' : `${openCount} Open Positions`;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="join-with-us-heading"
      className="relative overflow-hidden border-t border-[#C59B27]/40 bg-[#1E1614] text-[#FFFDF9]"
    >
      {/* Looping Muted Luxury Behind-the-Scenes Background Video with Graceful Poster Fallback */}
      <div className="absolute inset-0 z-0">
        {effectiveVideoUrl && !videoFailed && !prefersReducedMotion ? (
          <video
            src={effectiveVideoUrl}
            poster={optimizeLocalHeroPoster(CAREERS_FALLBACK_POSTER)}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            onError={() => setVideoFailed(true)}
            aria-hidden="true"
            className="w-full h-full object-cover object-center md:scale-[1.02]"
          />
        ) : (
          <Image
            src={CAREERS_FALLBACK_POSTER}
            alt=""
            fill
            loading="lazy"
            sizes="100vw"
            aria-hidden="true"
            className="object-cover object-center scale-[1.02]"
          />
        )}

        {/* Warm Espresso & Champagne-Gold Editorial Scrim for 100% Text Readability */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#1E1614]/92 via-[#1E1614]/78 to-[#1E1614]/65"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#1E1614]/88 via-transparent to-[#1E1614]/55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(197,155,39,0.22),transparent_55%)]"
        />
      </div>

      {/* Subtle Antique Gold Hairline Inset Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 sm:inset-6 lg:inset-8 border border-[#C59B27]/25 z-10"
      />

      <div className="relative z-20 max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-16 py-20 sm:py-24 lg:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Editorial Pitch & CTA */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            animate={visible ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#E6C978]">
                CAREERS AT THE ATELIER
              </span>
              <span
                aria-hidden="true"
                className="w-6 h-px bg-[#C59B27]/60 hidden sm:inline-block"
              />
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-[#FFFDF9]/12 border border-[#C59B27]/55 backdrop-blur-sm text-[11px] font-medium text-[#F3DF99] tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C59B27]" />
                {openCount > 0 ? openCountLabel : 'Open Talent Network'}
              </span>
            </div>

            <h2
              id="join-with-us-heading"
              className="font-serif text-4xl sm:text-5xl lg:text-[3.35rem] leading-[1.08] font-normal tracking-tight text-[#FFFDF9]"
            >
              Join With Us —{' '}
              <span className="italic text-[#F3DF99]">
                Craft Timeless Celebrations
              </span>
            </h2>

            <p className="text-sm sm:text-base leading-relaxed text-[#F3EBE0]/90 max-w-xl">
              Behind every sunlit palace phera, candlelit courtyard sangeet, and
              flawless three-day celebration is an obsessive studio of planners,
              spatial designers, hospitality leaders, and visual storytellers.
              Bring your craft to India’s most admired luxury wedding atelier.
            </p>

            {/* Primary CTA + Quick Role Preview */}
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
              <button
                type="button"
                onClick={() => navigateTo('careers')}
                className="group inline-flex items-center justify-center gap-3 px-7 py-4 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] border border-[#C59B27]/65 text-xs sm:text-sm font-medium tracking-[0.08em] uppercase transition-all shadow-[0_14px_34px_-12px_rgba(0,0,0,0.55)] cursor-pointer rounded-xl"
              >
                <Briefcase className="w-4 h-4 text-[#F3DF99]" strokeWidth={1.7} />
                <span>Explore Open Positions</span>
                <ArrowRight className="w-4 h-4 text-[#F3DF99] transition-transform duration-300 group-hover:translate-x-1" />
              </button>

              <div className="inline-flex items-center gap-2 text-xs text-[#F3EBE0]/80">
                <Compass
                  className="w-4 h-4 text-[#C59B27] shrink-0"
                  strokeWidth={1.6}
                />
                <span>New Delhi Studio · Udaipur · Jaipur · Pan-India</span>
              </div>
            </div>
          </motion.div>

          {/* Right Animated Culture / Perk Highlights */}
          <div className="lg:col-span-6 space-y-4">
            <div className="grid grid-cols-1 gap-4">
              {CULTURE_PERKS.map((perk, idx) => {
                const Icon = perk.icon;
                return (
                  <motion.div
                    key={perk.title}
                    initial={
                      prefersReducedMotion ? false : { opacity: 0, x: 24 }
                    }
                    animate={visible ? { opacity: 1, x: 0 } : undefined}
                    transition={{
                      duration: 0.65,
                      delay: prefersReducedMotion ? 0 : 0.14 + idx * 0.12,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="group bg-[#FFFDF9]/95 text-[#1E1614] border border-[#C59B27]/45 p-5 sm:p-6 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.55)] hover:border-[#C59B27] transition-colors flex items-start gap-4"
                  >
                    <div className="w-11 h-11 shrink-0 border border-[#C59B27]/55 bg-[#FBF7F0] flex items-center justify-center text-[#9E1B24] group-hover:bg-[#9E1B24] group-hover:text-[#FFFDF9] transition-colors">
                      <Icon className="w-5 h-5" strokeWidth={1.6} />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <h3 className="font-serif text-xl sm:text-2xl text-[#1E1614] leading-snug">
                        {perk.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#5C4F47] leading-relaxed">
                        {perk.detail}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {activeJobs.length > 0 && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={visible ? { opacity: 1, y: 0 } : undefined}
                transition={{
                  duration: 0.6,
                  delay: prefersReducedMotion ? 0 : 0.5,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="bg-[#1E1614]/75 backdrop-blur-md border border-[#C59B27]/35 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <p className="text-xs text-[#F3EBE0]/85 truncate">
                  <span className="text-[#E6C978] font-medium">Now hiring:</span>{' '}
                  {activeJobs
                    .slice(0, 3)
                    .map((j) => j.title)
                    .join(' · ')}
                  {activeJobs.length > 3 ? ` +${activeJobs.length - 3} more` : ''}
                </p>
                <button
                  type="button"
                  onClick={() => navigateTo('careers')}
                  className="text-xs font-medium text-[#F3DF99] hover:text-[#FFFDF9] inline-flex items-center gap-1 cursor-pointer shrink-0 rounded-xl"
                >
                  <span>View All Roles</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
