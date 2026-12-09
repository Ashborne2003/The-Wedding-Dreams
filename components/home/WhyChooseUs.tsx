'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Flower2 } from 'lucide-react';
import { LuxuryImage } from '@/components/ui/LuxuryImage';
import { FadeContent } from '@/components/FadeContent';

interface AtelierStandardCard {
  id: string;
  index: string;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  counterType: 'plus' | 'percent' | 'prefix' | 'times';
  targetPrimary: number;
  targetSecondary?: number;
  prefix?: string;
  suffix?: string;
}

const ATELIER_STANDARDS: AtelierStandardCard[] = [
  {
    id: 'years-experience',
    index: '01',
    title: 'Years of Experience',
    description:
      'Over a decade and a half of orchestrating grand heritage palaces and intimate luxury celebrations.',
    imageUrl: '/images/why-heritage-experience.jpg',
    imageAlt:
      'Sunlit Rajasthan heritage palace courtyard styled with marigold, blush roses, and antique brass urlis',
    counterType: 'plus',
    targetPrimary: 15,
    suffix: '+',
  },
  {
    id: 'direct-atelier-control',
    index: '02',
    title: 'Direct Atelier Control',
    description:
      'In-house architectural scenography, floral production, and logistics with zero third-party compromise.',
    imageUrl: '/images/why-atelier-control.jpg',
    imageAlt:
      'Master floral designers and set architects styling a bespoke ivory lotus mandap inside a sunlit glass pavilion',
    counterType: 'percent',
    targetPrimary: 100,
    suffix: '%',
  },
  {
    id: 'weddings-annually',
    index: '03',
    title: 'Weddings Annually',
    description:
      'Strictly capped every year so every family receives undivided creative direction and personal devotion.',
    imageUrl: '/images/why-intimate-devotion.jpg',
    imageAlt:
      'Intimate candlelit lakeside Indian wedding dining table with antique gold flatware and ivory silk linen',
    counterType: 'prefix',
    prefix: 'Max ',
    targetPrimary: 12,
  },
  {
    id: 'vip-diplomatic-protocol',
    index: '04',
    title: 'VIP Diplomatic Protocol',
    description:
      'Discreet hospitality, private concierge, and round-the-clock war-room management for high-profile guests.',
    imageUrl: '/images/why-vip-protocol.jpg',
    imageAlt:
      'Vintage luxury arrival fleet and uniformed palace hospitality concierges preparing traditional rose-petal welcomes',
    counterType: 'times',
    targetPrimary: 24,
    targetSecondary: 7,
  },
];

function AnimatedCounterValue({
  card,
  hasEntered,
  reducedMotion,
}: {
  card: AtelierStandardCard;
  hasEntered: boolean;
  reducedMotion: boolean | null;
}) {
  const [primaryVal, setPrimaryVal] = useState<number>(
    reducedMotion ? card.targetPrimary : 0
  );
  const [secondaryVal, setSecondaryVal] = useState<number>(
    reducedMotion ? (card.targetSecondary ?? 0) : 0
  );

  useEffect(() => {
    if (reducedMotion || !hasEntered) return;

    const durationMs = 1450;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease-out for calm luxury deceleration
      const eased = 1 - Math.pow(1 - progress, 3);

      setPrimaryVal(Math.round(eased * card.targetPrimary));
      if (typeof card.targetSecondary === 'number') {
        setSecondaryVal(Math.round(eased * card.targetSecondary));
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setPrimaryVal(card.targetPrimary);
        if (typeof card.targetSecondary === 'number') {
          setSecondaryVal(card.targetSecondary);
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [hasEntered, reducedMotion, card.targetPrimary, card.targetSecondary]);

  const displayPrimary = reducedMotion ? card.targetPrimary : primaryVal;
  const displaySecondary = reducedMotion
    ? (card.targetSecondary ?? 0)
    : secondaryVal;

  if (card.counterType === 'times') {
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
      {card.prefix && (
        <span className="text-[32px] xl:text-[36px] italic font-normal text-[#1E1614] mr-1">
          {card.prefix}
        </span>
      )}
      {displayPrimary}
      {card.suffix && (
        <span className="text-[#C59B27] font-normal ml-0.5">{card.suffix}</span>
      )}
    </span>
  );
}

export function WhyChooseUs() {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [hasEntered, setHasEntered] = useState(false);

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
      { threshold: 0.22 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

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
              <span className="italic text-[#9E1B24]">The Wedding Dreams?</span>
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
        <div
          data-gsap-stagger
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {ATELIER_STANDARDS.map((card, idx) => (
            <motion.article
              key={card.id}
              data-gsap-item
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
                    src={card.imageUrl}
                    alt={card.imageAlt}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1E1614]/35 via-transparent to-transparent" />
                  <span className="pointer-events-none absolute top-3 left-3 text-[11px] font-medium tracking-[0.14em] text-[#FFFDF9] tabular-nums drop-shadow-[0_1px_6px_rgba(30,22,20,0.55)]">
                    {card.index}
                  </span>
                </div>

                {/* Middle: Large Scroll-Triggered Counting Number */}
                <div className="px-2 pt-1 pb-4 border-b border-[#C59B27]/25">
                  <AnimatedCounterValue
                    card={card}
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
