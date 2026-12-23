'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Flower2 } from 'lucide-react';
import { LuxuryImage } from '@/components/ui/LuxuryImage';
import { FadeContent } from '@/components/FadeContent';
import { useTWDData } from '@/context/TWDDataContext';
import { DEFAULT_WHY_CHOOSE_CARDS } from '@/lib/twd-seed';
import { WhyChooseCardItem } from '@/lib/twd-types';

type ParsedStat =
  | {
      kind: 'times';
      targetPrimary: number;
      targetSecondary: number;
    }
  | {
      kind: 'single';
      targetPrimary: number;
      prefix?: string;
      suffix?: string;
    }
  | {
      kind: 'text';
      raw: string;
    };

function parseStatValue(rawStat: string): ParsedStat {
  const trimmed = rawStat.trim();
  const timesMatch = trimmed.match(/^(\d+)\s*[×xX]\s*(\d+)$/);
  if (timesMatch) {
    return {
      kind: 'times',
      targetPrimary: Number(timesMatch[1]),
      targetSecondary: Number(timesMatch[2]),
    };
  }

  const singleMatch = trimmed.match(/^([^\d]*?)(\d+)([^\d]*)$/);
  if (singleMatch) {
    return {
      kind: 'single',
      prefix: singleMatch[1] || undefined,
      targetPrimary: Number(singleMatch[2]),
      suffix: singleMatch[3] || undefined,
    };
  }

  return { kind: 'text', raw: trimmed || '—' };
}

function AnimatedCounterValue({
  stat,
  hasEntered,
  reducedMotion,
}: {
  stat: string;
  hasEntered: boolean;
  reducedMotion: boolean | null;
}) {
  const parsed = useMemo(() => parseStatValue(stat), [stat]);
  const targetPrimary = parsed.kind === 'text' ? 0 : parsed.targetPrimary;
  const targetSecondary = parsed.kind === 'times' ? parsed.targetSecondary : 0;

  const [primaryVal, setPrimaryVal] = useState<number>(
    reducedMotion ? targetPrimary : 0
  );
  const [secondaryVal, setSecondaryVal] = useState<number>(
    reducedMotion ? targetSecondary : 0
  );

  useEffect(() => {
    if (parsed.kind === 'text' || reducedMotion || !hasEntered) return;

    const durationMs = 1450;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease-out for calm luxury deceleration
      const eased = 1 - Math.pow(1 - progress, 3);

      setPrimaryVal(Math.round(eased * targetPrimary));
      if (parsed.kind === 'times') {
        setSecondaryVal(Math.round(eased * targetSecondary));
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setPrimaryVal(targetPrimary);
        if (parsed.kind === 'times') {
          setSecondaryVal(targetSecondary);
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [hasEntered, reducedMotion, parsed.kind, targetPrimary, targetSecondary]);

  if (parsed.kind === 'text') {
    return (
      <span className="font-serif text-[40px] xl:text-[48px] font-medium leading-none tracking-[-0.02em] text-[#9E1B24]">
        {parsed.raw}
      </span>
    );
  }

  const displayPrimary = reducedMotion ? targetPrimary : primaryVal;
  const displaySecondary = reducedMotion ? targetSecondary : secondaryVal;

  if (parsed.kind === 'times') {
    return (
      <span className="font-serif text-[46px] xl:text-[54px] font-medium leading-none tracking-[-0.02em] text-[#9E1B24] tabular-nums">
        {displayPrimary}
        <span className="text-[#C59B27] mx-0.5 font-normal">×</span>
        {displaySecondary}
      </span>
    );
  }

  return (
    <span className="font-serif text-[46px] xl:text-[54px] font-medium leading-none tracking-[-0.02em] text-[#9E1B24] tabular-nums">
      {parsed.prefix && (
        <span className="text-[32px] xl:text-[36px] italic font-normal text-[#1E1614] mr-0.5">
          {parsed.prefix}
        </span>
      )}
      {displayPrimary}
      {parsed.suffix && (
        <span className="text-[#C59B27] font-normal ml-0.5">
          {parsed.suffix}
        </span>
      )}
    </span>
  );
}

export function WhyChooseUs() {
  const { data } = useTWDData();
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [hasEntered, setHasEntered] = useState(false);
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

  useEffect(() => {
    if (prefersReducedMotion) return;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  const cards: WhyChooseCardItem[] = useMemo(() => {
    const source =
      mounted &&
      Array.isArray(data.siteContent.whyChooseCards) &&
      data.siteContent.whyChooseCards.length > 0
        ? data.siteContent.whyChooseCards
        : DEFAULT_WHY_CHOOSE_CARDS;
    return source.slice(0, 4);
  }, [mounted, data.siteContent.whyChooseCards]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="why-choose-heading"
      className="relative bg-[#F3EBE0] text-[#1E1614] border-t border-[#C59B27]/35 py-24 lg:py-32"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-14">
        {/* Editorial Section Header */}
        <FadeContent
          effect="mist"
          duration={1.8}
          ease="power2.out"
          stagger={0.1}
          threshold={0.1}
          once={true}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pb-10 border-b border-[#C59B27]/30"
        >
          <div className="lg:col-span-8 space-y-3">
            <div className="flex items-center gap-2 text-xs tracking-[0.18em] text-[#9A7412] font-semibold uppercase">
              <Flower2
                className="w-3.5 h-3.5 text-[#C59B27]"
                strokeWidth={1.6}
              />
              <span>The Atelier Standard</span>
            </div>
            <h2
              id="why-choose-heading"
              className="font-serif text-[clamp(2.35rem,4vw,3.65rem)] leading-[1.08] font-normal text-[#1E1614] text-balance"
            >
              Why Choose{' '}
              <span className="italic text-[#9E1B24]">
                The Wedding Dreams
                <sup className="text-[0.55em] align-super ml-0.5 text-[#C59B27] font-sans font-semibold not-italic">
                  ®
                </sup>
                ?
              </span>
            </h2>
          </div>

          <div className="lg:col-span-4">
            <p className="text-sm text-[#5C4F47] leading-relaxed">
              Four non-negotiable pillars of craftsmanship, discretion, and
              single-studio accountability that define every celebration we
              undertake.
            </p>
          </div>
        </FadeContent>

        {/* Responsive 4-Column Editorial Counter Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {cards.map((card, idx) => (
            <motion.article
              key={card.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.65,
                delay: idx * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="group bg-[#FFFDF9] border border-[#C59B27]/35 hover:border-[#9E1B24]/55 transition-colors duration-400 flex flex-col justify-between p-4"
            >
              <div className="space-y-6">
                {/* Top: 4:3 Luxury Photograph with 1px Gold Framing & Subtle Hover Zoom */}
                <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#C59B27]/40 bg-[#E9DFD1]">
                  <LuxuryImage
                    src={card.imageUrl || DEFAULT_WHY_CHOOSE_CARDS[idx]?.imageUrl || '/images/why-heritage-experience.jpg'}
                    alt={card.imageAlt || card.title}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1E1614]/35 via-transparent to-transparent" />
                  <span className="pointer-events-none absolute top-3 left-3 text-[11px] font-medium tracking-[0.14em] text-[#FFFDF9] tabular-nums drop-shadow-[0_1px_6px_rgba(30,22,20,0.55)]">
                    {card.index || String(idx + 1).padStart(2, '0')}
                  </span>
                </div>

                {/* Middle: Large Scroll-Triggered Counting Number */}
                <div className="px-2 pt-1 pb-4 border-b border-[#C59B27]/25">
                  <AnimatedCounterValue
                    stat={card.stat}
                    hasEntered={hasEntered}
                    reducedMotion={prefersReducedMotion}
                  />
                </div>
              </div>

              {/* Bottom: Card Title + Crisp 2-Line Luxury Description */}
              <div className="px-2 pt-5 pb-2 space-y-2">
                <h3 className="font-serif text-2xl font-medium text-[#1E1614] group-hover:text-[#9E1B24] transition-colors leading-snug">
                  {card.title}
                </h3>
                <p className="text-xs sm:text-[13px] text-[#5C4F47] leading-relaxed">
                  {card.description}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
