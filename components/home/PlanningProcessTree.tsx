'use client';

import React, { useRef } from 'react';
import {
  motion,
  MotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowRight, Flower2 } from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { MagneticButton } from '@/components/ui/MagneticButton';

interface ProcessStage {
  number: string;
  title: string;
  description: string;
  deliverable: string;
  align: 'left' | 'right';
  thresholdStart: number;
  thresholdEnd: number;
}

const PROCESS_STAGES: ProcessStage[] = [
  {
    number: '01',
    title: 'Private Family Consultation',
    description:
      'Understanding family traditions, vision, guest list, and comfort.',
    deliverable: 'Bespoke Celebration Brief & Family Ritual Calendar',
    align: 'left',
    thresholdStart: 0.04,
    thresholdEnd: 0.22,
  },
  {
    number: '02',
    title: 'Venue Shortlisting & Vendor Shortlisting',
    description:
      'Curated matches from our verified palaces, resorts, and 14-category vendor network.',
    deliverable: 'Comparative Property Dossier & Master Artisan Matrix',
    align: 'right',
    thresholdStart: 0.22,
    thresholdEnd: 0.42,
  },
  {
    number: '03',
    title: 'Walkthrough',
    description:
      'On-site technical recce, spatial layouts, decor mockups, and hospitality flow.',
    deliverable: 'Scaled CAD Layouts, Lighting Plans & Culinary Tastings',
    align: 'left',
    thresholdStart: 0.42,
    thresholdEnd: 0.62,
  },
  {
    number: '04',
    title: 'Contract',
    description:
      'Transparent budgeting, vendor lock-ins, compliance, and milestone agreements.',
    deliverable: 'Zero-Hidden-Cost Ledger, NOCs & Master Run-of-Show',
    align: 'right',
    thresholdStart: 0.62,
    thresholdEnd: 0.80,
  },
  {
    number: '05',
    title: 'Possession',
    description:
      'Complete on-ground execution, 24/7 war-room coordination, and seamless handover.',
    deliverable: 'Dedicated Show Callers, Hospitality Desk & Family Concierge',
    align: 'left',
    thresholdStart: 0.78,
    thresholdEnd: 0.96,
  },
];

function StageBranchRow({
  stage,
  progress,
  reducedMotion,
}: {
  stage: ProcessStage;
  progress: MotionValue<number>;
  reducedMotion: boolean | null;
}) {
  const isLeft = stage.align === 'left';

  const branchLength = useTransform(
    progress,
    [stage.thresholdStart, stage.thresholdEnd],
    [0, 1]
  );
  const cardOpacity = useTransform(
    progress,
    [stage.thresholdStart, stage.thresholdEnd],
    [0.35, 1]
  );
  const cardY = useTransform(
    progress,
    [stage.thresholdStart, stage.thresholdEnd],
    [18, 0]
  );
  const budScale = useTransform(
    progress,
    [stage.thresholdStart + 0.04, stage.thresholdEnd],
    [0.45, 1]
  );

  const cardBody = (
    <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-6 sm:p-8 space-y-3 shadow-[0_14px_38px_-26px_rgba(30,22,20,0.22)] rounded-2xl">
      <div className="flex items-center justify-between gap-3">
        <span className="font-serif text-3xl sm:text-4xl text-[#C59B27] font-normal tabular-nums leading-none">
          {stage.number}.
        </span>
        <span className="text-[11px] tracking-[0.14em] text-[#9E1B24] uppercase font-medium">
          Stage {stage.number}
        </span>
      </div>
      <h3 className="font-serif text-2xl sm:text-[1.75rem] leading-snug font-medium text-[#1E1614]">
        {stage.title}
      </h3>
      <p className="text-sm text-[#5C4F47] leading-relaxed">
        {stage.description}
      </p>
      <p className="pt-2.5 border-t border-[#C59B27]/25 text-xs text-[#1E1614]/80">
        <span className="text-[#9E1B24] font-medium">Key Deliverable: </span>
        {stage.deliverable}
      </p>
    </div>
  );

  return (
    <div className="relative grid grid-cols-1 lg:grid-cols-12 items-center gap-y-4 lg:gap-0">
      {/* Desktop Left Slot */}
      <div className="hidden lg:block lg:col-span-5 pr-4">
        {isLeft &&
          (reducedMotion ? (
            cardBody
          ) : (
            <motion.div style={{ opacity: cardOpacity, y: cardY }}>
              {cardBody}
            </motion.div>
          ))}
      </div>

      {/* Center Botanical Node & Curved Gold Branch */}
      <div className="hidden lg:flex lg:col-span-2 items-center justify-center relative h-28">
        <svg
          viewBox="0 0 180 112"
          fill="none"
          aria-hidden="true"
          className="w-44 h-28 overflow-visible"
        >
          {/* Curved Golden Branch reaching outward toward card */}
          {isLeft ? (
            <motion.path
              d="M90 56 C 68 56, 56 36, 12 42"
              stroke="#C59B27"
              strokeWidth="1.6"
              strokeLinecap="round"
              style={reducedMotion ? undefined : { pathLength: branchLength }}
            />
          ) : (
            <motion.path
              d="M90 56 C 112 56, 124 36, 168 42"
              stroke="#C59B27"
              strokeWidth="1.6"
              strokeLinecap="round"
              style={reducedMotion ? undefined : { pathLength: branchLength }}
            />
          )}

          {/* Subtle botanical leaf curl */}
          <motion.path
            d={
              isLeft
                ? 'M56 44 C 48 28, 34 26, 26 32 C 36 38, 44 43, 56 44 Z'
                : 'M124 44 C 132 28, 146 26, 154 32 C 144 38, 136 43, 124 44 Z'
            }
            stroke="#C59B27"
            strokeWidth="1.2"
            fill="#D97B86"
            fillOpacity="0.28"
            style={
              reducedMotion
                ? { opacity: 1, scale: 1 }
                : {
                    opacity: branchLength,
                    scale: budScale,
                    transformOrigin: isLeft ? '56px 44px' : '124px 44px',
                  }
            }
          />

          {/* Lotus Blossom Node on Central Trunk */}
          <motion.g
            style={
              reducedMotion
                ? { scale: 1 }
                : { scale: budScale, transformOrigin: '90px 56px' }
            }
          >
            <circle
              cx="90"
              cy="56"
              r="11"
              fill="#F3EBE0"
              stroke="#C59B27"
              strokeWidth="1.5"
            />
            <path
              d="M90 48 C 93 52, 95 55, 90 62 C 85 55, 87 52, 90 48 Z"
              fill="#9E1B24"
            />
            <path
              d="M90 50 C 97 52, 98 58, 92 61"
              stroke="#C59B27"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
            <path
              d="M90 50 C 83 52, 82 58, 88 61"
              stroke="#C59B27"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </motion.g>
        </svg>
      </div>

      {/* Desktop Right Slot */}
      <div className="hidden lg:block lg:col-span-5 pl-4">
        {!isLeft &&
          (reducedMotion ? (
            cardBody
          ) : (
            <motion.div style={{ opacity: cardOpacity, y: cardY }}>
              {cardBody}
            </motion.div>
          ))}
      </div>

      {/* Mobile / Tablet Left-Aligned Spine Layout (< lg) */}
      <div className="lg:hidden relative pl-10">
        <div
          aria-hidden="true"
          className="absolute left-0 top-7 w-7 h-7 flex items-center justify-center"
        >
          <span className="w-4 h-4 rounded-full bg-[#F3EBE0] border border-[#C59B27] flex items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-[#9E1B24]" />
          </span>
        </div>
        {reducedMotion ? (
          cardBody
        ) : (
          <motion.div style={{ opacity: cardOpacity, y: cardY }}>
            {cardBody}
          </motion.div>
        )}
      </div>
    </div>
  );
}

export function PlanningProcessTree() {
  const { startInquiry } = useTWDData();
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.72', 'end 0.78'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });

  return (
    <section
      aria-labelledby="planning-process-heading"
      className="relative bg-[#F3EBE0] text-[#1E1614] border-t border-[#C59B27]/35 py-24 lg:py-32 overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* Section Masthead */}
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-16 lg:mb-24">
          <div className="inline-flex items-center gap-2 text-xs tracking-[0.16em] text-[#9E1B24] font-medium">
            <Flower2 className="w-3.5 h-3.5 text-[#D97B86]" strokeWidth={1.6} />
            <span>The 5-Stage Heritage Blueprint</span>
          </div>
          <h2
            id="planning-process-heading"
            className="font-serif text-[clamp(2.35rem,4.2vw,3.75rem)] leading-[1.07] font-normal text-[#1E1614]"
          >
            How We Orchestrate{' '}
            <span className="italic text-[#9E1B24]">Your Celebration</span>
          </h2>
          <p className="text-sm sm:text-base text-[#5C4F47] leading-relaxed max-w-xl mx-auto">
            From your first private family conversation to the final midnight
            farewell, every stage grows with architectural clarity and zero
            friction.
          </p>
        </div>

        {/* Scroll-Growing Heritage Botanical Tree Container */}
        <div ref={containerRef} className="relative max-w-6xl mx-auto">
          {/* Desktop Center Trunk SVG */}
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-24"
          >
            <svg
              viewBox="0 0 96 1000"
              preserveAspectRatio="none"
              fill="none"
              className="w-full h-full"
            >
              {/* Faint guide stem */}
              <path
                d="M48 16 C 38 140, 58 260, 48 390 C 38 520, 58 660, 48 800 C 42 890, 52 940, 48 984"
                stroke="#C59B27"
                strokeOpacity="0.22"
                strokeWidth="1.5"
              />
              {/* Animated growing golden botanical vine */}
              <motion.path
                d="M48 16 C 38 140, 58 260, 48 390 C 38 520, 58 660, 48 800 C 42 890, 52 940, 48 984"
                stroke="#C59B27"
                strokeWidth="2.4"
                strokeLinecap="round"
                style={
                  prefersReducedMotion
                    ? undefined
                    : { pathLength: smoothProgress }
                }
              />
            </svg>
          </div>

          {/* Mobile Left Spine SVG */}
          <div
            aria-hidden="true"
            className="lg:hidden pointer-events-none absolute top-4 bottom-4 left-[13px] w-2"
          >
            <svg
              viewBox="0 0 8 1000"
              preserveAspectRatio="none"
              fill="none"
              className="w-full h-full"
            >
              <line
                x1="4"
                y1="0"
                x2="4"
                y2="1000"
                stroke="#C59B27"
                strokeOpacity="0.25"
                strokeWidth="1.5"
              />
              <motion.line
                x1="4"
                y1="0"
                x2="4"
                y2="1000"
                stroke="#C59B27"
                strokeWidth="2.2"
                style={
                  prefersReducedMotion
                    ? undefined
                    : { pathLength: smoothProgress }
                }
              />
            </svg>
          </div>

          {/* 5 Stages */}
          <div className="space-y-8 lg:space-y-12 relative z-10">
            {PROCESS_STAGES.map((stage) => (
              <StageBranchRow
                key={stage.number}
                stage={stage}
                progress={smoothProgress}
                reducedMotion={prefersReducedMotion}
              />
            ))}
          </div>
        </div>

        {/* Footer CTA */}
        <div className="mt-16 lg:mt-20 text-center">
          <MagneticButton
            type="button"
            onClick={() =>
              startInquiry({
                interestedIn: 'Stage 01: Private Family Consultation',
              })
            }
            className="group inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-sm font-medium tracking-[0.03em] transition-colors cursor-pointer rounded-xl"
          >
            <span>Begin Stage 01 · Book Family Consultation</span>
            <ArrowRight className="w-4 h-4 text-[#F3DF99] transition-transform duration-300 group-hover:translate-x-1" />
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
