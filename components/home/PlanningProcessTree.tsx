'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import {
  DEFAULT_PROCESS_STAGES,
  DEFAULT_TIMELINE_LINE_STYLE,
} from '@/lib/twd-seed';
import {
  ProcessTimelineStageItem,
  TimelineLineStyle,
} from '@/lib/twd-types';
import { useMediaUrl } from '@/hooks/useMediaUrl';
import { LuxuryImage } from '@/components/ui/LuxuryImage';
import { MagneticButton } from '@/components/ui/MagneticButton';

interface ComputedProcessStage extends ProcessTimelineStageItem {
  align: 'left' | 'right';
  thresholdStart: number;
  thresholdEnd: number;
}

function StageCardVideo({ src, title }: { src: string; title: string }) {
  const { resolvedUrl } = useMediaUrl(src);
  const videoSrc = resolvedUrl || src;
  if (!videoSrc) return null;

  return (
    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#C59B27]/35 bg-[#1E1614] mb-5">
      <video
        src={videoSrc}
        aria-label={`${title} stage film`}
        muted
        loop
        playsInline
        autoPlay
        preload="metadata"
        className="w-full h-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1E1614]/25 via-transparent to-transparent" />
    </div>
  );
}

function DesktopStageConnector({
  lineStyle,
  isLeft,
  branchLength,
  budScale,
  reducedMotion,
}: {
  lineStyle: TimelineLineStyle;
  isLeft: boolean;
  branchLength: MotionValue<number>;
  budScale: MotionValue<number>;
  reducedMotion: boolean | null;
}) {
  if (lineStyle === 'minimal-gold') {
    return (
      <div className="relative flex items-center justify-center w-full h-28">
        {/* Horizontal gold tick */}
        <motion.div
          aria-hidden="true"
          className={`absolute top-1/2 -translate-y-1/2 h-[1.5px] bg-[#C59B27]/75 ${
            isLeft ? 'left-0 right-1/2 origin-right' : 'left-1/2 right-0 origin-left'
          }`}
          style={reducedMotion ? undefined : { scaleX: branchLength }}
        />
        {/* Crisp milestone dot */}
        <motion.span
          aria-hidden="true"
          style={reducedMotion ? undefined : { scale: budScale }}
          className="relative z-10 w-4 h-4 rounded-full bg-[#F3EBE0] border-2 border-[#C59B27] flex items-center justify-center shadow-sm"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#7A1620]" />
        </motion.span>
      </div>
    );
  }

  if (lineStyle === 'dotted-heritage') {
    return (
      <div className="relative flex items-center justify-center w-full h-28">
        <svg
          viewBox="0 0 180 40"
          fill="none"
          aria-hidden="true"
          className="w-44 h-10 overflow-visible"
        >
          <motion.line
            x1={isLeft ? 90 : 90}
            y1="20"
            x2={isLeft ? 8 : 172}
            y2="20"
            stroke="#C59B27"
            strokeWidth="1.5"
            strokeDasharray="3 5"
            style={reducedMotion ? undefined : { pathLength: branchLength }}
          />
          <motion.rect
            x="83"
            y="13"
            width="14"
            height="14"
            rx="1.5"
            fill="#F3EBE0"
            stroke="#C59B27"
            strokeWidth="1.6"
            transform="rotate(45 90 20)"
            style={
              reducedMotion
                ? undefined
                : { scale: budScale, transformOrigin: '90px 20px' }
            }
          />
          <motion.rect
            x="87"
            y="17"
            width="6"
            height="6"
            fill="#9E1B24"
            transform="rotate(45 90 20)"
            style={
              reducedMotion
                ? undefined
                : { scale: budScale, transformOrigin: '90px 20px' }
            }
          />
        </svg>
      </div>
    );
  }

  if (lineStyle === 'glowing-track') {
    return (
      <div className="relative flex items-center justify-center w-full h-28">
        <motion.div
          aria-hidden="true"
          className={`absolute top-1/2 -translate-y-1/2 h-[2px] ${
            isLeft
              ? 'left-0 right-1/2 origin-right bg-gradient-to-l from-[#9E1B24] to-[#C59B27]/80'
              : 'left-1/2 right-0 origin-left bg-gradient-to-r from-[#9E1B24] to-[#C59B27]/80'
          }`}
          style={reducedMotion ? undefined : { scaleX: branchLength }}
        />
        <motion.span
          aria-hidden="true"
          style={reducedMotion ? undefined : { scale: budScale }}
          className="relative z-10 w-5 h-5 rounded-full bg-gradient-to-br from-[#9E1B24] to-[#C59B27] p-[2px] shadow-[0_0_16px_rgba(197,155,39,0.65)]"
        >
          <span className="w-full h-full rounded-full bg-[#FFFDF9] flex items-center justify-center">
            <span className="w-2 h-2 rounded-full bg-[#7A1620]" />
          </span>
        </motion.span>
      </div>
    );
  }

  // Default: 'royal-thread' (ornate animated golden thread & lotus blossom)
  return (
    <svg
      viewBox="0 0 180 112"
      fill="none"
      aria-hidden="true"
      className="w-44 h-28 overflow-visible"
    >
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
  );
}

function MobileNodeMarker({ lineStyle }: { lineStyle: TimelineLineStyle }) {
  if (lineStyle === 'dotted-heritage') {
    return (
      <span className="w-3.5 h-3.5 rotate-45 bg-[#F3EBE0] border border-[#C59B27] flex items-center justify-center">
        <span className="w-1.5 h-1.5 bg-[#9E1B24]" />
      </span>
    );
  }
  if (lineStyle === 'glowing-track') {
    return (
      <span className="w-4 h-4 rounded-full bg-gradient-to-br from-[#9E1B24] to-[#C59B27] p-[2px] shadow-[0_0_10px_rgba(197,155,39,0.55)]">
        <span className="w-full h-full rounded-full bg-[#FFFDF9] flex items-center justify-center">
          <span className="w-1.5 h-1.5 rounded-full bg-[#7A1620]" />
        </span>
      </span>
    );
  }
  return (
    <span className="w-4 h-4 rounded-full bg-[#F3EBE0] border border-[#C59B27] flex items-center justify-center">
      <span className="w-1.5 h-1.5 rounded-full bg-[#9E1B24]" />
    </span>
  );
}

function CenterLineTrack({
  lineStyle,
  smoothProgress,
  reducedMotion,
}: {
  lineStyle: TimelineLineStyle;
  smoothProgress: MotionValue<number>;
  reducedMotion: boolean | null;
}) {
  return (
    <>
      {/* Desktop Center Trunk */}
      <div
        aria-hidden="true"
        className="hidden lg:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-24"
      >
        {lineStyle === 'royal-thread' && (
          <svg
            viewBox="0 0 96 1000"
            preserveAspectRatio="none"
            fill="none"
            className="w-full h-full"
          >
            <path
              d="M48 16 C 38 140, 58 260, 48 390 C 38 520, 58 660, 48 800 C 42 890, 52 940, 48 984"
              stroke="#C59B27"
              strokeOpacity="0.22"
              strokeWidth="1.5"
            />
            <motion.path
              d="M48 16 C 38 140, 58 260, 48 390 C 38 520, 58 660, 48 800 C 42 890, 52 940, 48 984"
              stroke="#C59B27"
              strokeWidth="2.4"
              strokeLinecap="round"
              style={reducedMotion ? undefined : { pathLength: smoothProgress }}
            />
          </svg>
        )}

        {lineStyle === 'minimal-gold' && (
          <div className="relative h-full w-full flex justify-center">
            <div className="w-[1.5px] h-full bg-[#C59B27]/22 rounded-full overflow-hidden">
              <motion.div
                className="w-full h-full bg-[#C59B27] origin-top"
                style={reducedMotion ? undefined : { scaleY: smoothProgress }}
              />
            </div>
          </div>
        )}

        {lineStyle === 'dotted-heritage' && (
          <svg
            viewBox="0 0 24 1000"
            preserveAspectRatio="none"
            fill="none"
            className="w-6 h-full mx-auto"
          >
            <line
              x1="12"
              y1="0"
              x2="12"
              y2="1000"
              stroke="#C59B27"
              strokeOpacity="0.28"
              strokeWidth="1.6"
              strokeDasharray="5 8"
            />
            <motion.line
              x1="12"
              y1="0"
              x2="12"
              y2="1000"
              stroke="#C59B27"
              strokeWidth="2.2"
              strokeDasharray="5 8"
              style={reducedMotion ? undefined : { pathLength: smoothProgress }}
            />
          </svg>
        )}

        {lineStyle === 'glowing-track' && (
          <div className="relative h-full w-full flex justify-center">
            <div className="w-[3px] h-full rounded-full bg-[#7A1620]/15 overflow-hidden shadow-[0_0_12px_rgba(197,155,39,0.2)]">
              <motion.div
                className="w-full h-full origin-top rounded-full bg-gradient-to-b from-[#7A1620] via-[#9E1B24] to-[#C59B27] shadow-[0_0_16px_rgba(197,155,39,0.55)]"
                style={reducedMotion ? undefined : { scaleY: smoothProgress }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Mobile Left Spine */}
      <div
        aria-hidden="true"
        className="lg:hidden pointer-events-none absolute top-4 bottom-4 left-[13px] w-2 flex justify-center"
      >
        {lineStyle === 'glowing-track' ? (
          <div className="w-[2.5px] h-full rounded-full bg-[#7A1620]/15 overflow-hidden">
            <motion.div
              className="w-full h-full origin-top rounded-full bg-gradient-to-b from-[#7A1620] via-[#9E1B24] to-[#C59B27]"
              style={reducedMotion ? undefined : { scaleY: smoothProgress }}
            />
          </div>
        ) : (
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
              strokeDasharray={lineStyle === 'dotted-heritage' ? '5 8' : undefined}
            />
            <motion.line
              x1="4"
              y1="0"
              x2="4"
              y2="1000"
              stroke="#C59B27"
              strokeWidth="2.2"
              strokeDasharray={lineStyle === 'dotted-heritage' ? '5 8' : undefined}
              style={reducedMotion ? undefined : { pathLength: smoothProgress }}
            />
          </svg>
        )}
      </div>
    </>
  );
}

function StageBranchRow({
  stage,
  lineStyle,
  progress,
  reducedMotion,
}: {
  stage: ComputedProcessStage;
  lineStyle: TimelineLineStyle;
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

  const trimmedUrl = stage.mediaUrl?.trim() || '';
  const numDisplay = stage.number.trim().replace(/\.$/, '');
  const badgeDisplay = stage.badge?.trim() || `Stage ${numDisplay}`;

  const cardBody = (
    <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-6 sm:p-8 shadow-[0_14px_38px_-26px_rgba(30,22,20,0.22)] rounded-2xl">
      {stage.mediaType === 'image' && trimmedUrl && (
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#C59B27]/35 bg-[#E9DFD1] mb-5">
          <LuxuryImage
            src={trimmedUrl}
            alt={stage.title}
            sizes="(max-width: 1024px) 100vw, 460px"
            className="object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1E1614]/20 via-transparent to-transparent" />
        </div>
      )}

      {stage.mediaType === 'video' && trimmedUrl && (
        <StageCardVideo src={trimmedUrl} title={stage.title} />
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="font-serif text-3xl sm:text-4xl text-[#C59B27] font-normal tabular-nums leading-none">
            {numDisplay}.
          </span>
          <span className="text-[11px] tracking-[0.14em] text-[#9E1B24] uppercase font-medium">
            {badgeDisplay}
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

      {/* Center Connector */}
      <div className="hidden lg:flex lg:col-span-2 items-center justify-center relative h-28">
        <DesktopStageConnector
          lineStyle={lineStyle}
          isLeft={isLeft}
          branchLength={branchLength}
          budScale={budScale}
          reducedMotion={reducedMotion}
        />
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
          <MobileNodeMarker lineStyle={lineStyle} />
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
  const { startInquiry, data } = useTWDData();
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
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

  const lineStyle: TimelineLineStyle =
    mounted && data.siteContent.timelineLineStyle
      ? data.siteContent.timelineLineStyle
      : DEFAULT_TIMELINE_LINE_STYLE;

  const stages: ComputedProcessStage[] = useMemo(() => {
    const raw =
      mounted &&
      Array.isArray(data.siteContent.processStages) &&
      data.siteContent.processStages.length > 0
        ? data.siteContent.processStages
        : DEFAULT_PROCESS_STAGES;

    const total = raw.length;
    return raw.map((item, idx) => {
      const span = 0.92 / Math.max(total, 1);
      const start = Math.max(0.02, 0.04 + idx * span);
      const end = Math.min(0.98, start + span * 0.95);
      return {
        ...item,
        align: idx % 2 === 0 ? 'left' : 'right',
        thresholdStart: start,
        thresholdEnd: Math.max(start + 0.06, end),
      };
    });
  }, [mounted, data.siteContent.processStages]);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.72', 'end 0.78'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });

  const firstStage = stages[0];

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
            <span>The {stages.length}-Stage Heritage Blueprint</span>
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

        {/* Scroll-Growing Dynamic Process Timeline Container */}
        <div ref={containerRef} className="relative max-w-6xl mx-auto">
          <CenterLineTrack
            lineStyle={lineStyle}
            smoothProgress={smoothProgress}
            reducedMotion={prefersReducedMotion}
          />

          <div className="space-y-8 lg:space-y-12 relative z-10">
            {stages.map((stage, idx) => (
              <StageBranchRow
                key={stage.id || `${stage.number}-${idx}`}
                stage={stage}
                lineStyle={lineStyle}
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
                interestedIn: firstStage
                  ? `Stage ${firstStage.number}: ${firstStage.title}`
                  : 'Stage 01: Private Family Consultation',
              })
            }
            className="group inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-sm font-medium tracking-[0.03em] transition-colors cursor-pointer rounded-xl"
          >
            <span>
              Begin Stage {firstStage?.number || '01'} · Book Family Consultation
            </span>
            <ArrowRight className="w-4 h-4 text-[#F3DF99] transition-transform duration-300 group-hover:translate-x-1" />
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
