'use client';

import React, { useMemo, useRef } from 'react';
import {
  motion,
  MotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { ArrowRight, Award, Flower2 } from 'lucide-react';
import { LuxuryImage } from '@/components/ui/LuxuryImage';
import { MagneticButton } from '@/components/ui/MagneticButton';
import {
  AmbientFloralVideo,
  FLORAL_VIDEOS,
} from '@/components/ui/AmbientFloralVideo';
import { FadeContent } from '@/components/FadeContent';
import { useTWDData } from '@/context/TWDDataContext';

function RevealWord({
  word,
  progress,
  range,
  reducedMotion,
}: {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
  reducedMotion: boolean | null;
}) {
  const opacity = useTransform(progress, range, [0.18, 1]);

  if (reducedMotion) {
    return (
      <span className="inline-block mr-[0.28em] text-[#1E1614]">{word}</span>
    );
  }

  return (
    <motion.span
      style={{ opacity }}
      className="inline-block mr-[0.28em] text-[#1E1614] will-change-[opacity]"
    >
      {word}
    </motion.span>
  );
}

export function AboutFounder() {
  const { data, startInquiry } = useTWDData();
  const founder = data.siteContent.founder;
  const teamMembers = useMemo(
    () => (data.siteContent.teamMembers || []).slice(0, 4),
    [data.siteContent.teamMembers]
  );

  const founderMember = useMemo(
    () => teamMembers.find((m) => m.isFounder) || teamMembers[0] || null,
    [teamMembers]
  );

  const coreTeamMembers = useMemo(
    () =>
      teamMembers
        .filter((m) => !founderMember || m.id !== founderMember.id)
        .slice(0, 3),
    [teamMembers, founderMember]
  );

  const displayFounderName = founderMember?.name || founder.name;
  const displayFounderRole = founderMember?.role || founder.role;
  const displayFounderPortrait =
    founderMember?.photoUrl || founder.portraitUrl;

  const storyColumnRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: storyColumnRef,
    offset: ['start 0.78', 'end 0.62'],
  });

  const { paragraphWordGroups, totalWords } = useMemo(() => {
    const groups = founder.bioParagraphs.reduce<
      { words: string[]; startOffset: number }[]
    >((acc, paragraph) => {
      const cleaned = paragraph.trim();
      if (!cleaned) return acc;
      const prev = acc[acc.length - 1];
      const startOffset = prev ? prev.startOffset + prev.words.length : 0;
      acc.push({ words: cleaned.split(/\s+/), startOffset });
      return acc;
    }, []);
    const total = Math.max(
      1,
      groups.reduce((sum, group) => sum + group.words.length, 0)
    );
    return { paragraphWordGroups: groups, totalWords: total };
  }, [founder.bioParagraphs]);

  return (
    <section
      aria-labelledby="founder-heading"
      className="relative overflow-x-clip bg-[#FBF7F0] text-[#1E1614] border-t border-[#C59B27]/35 pb-24 lg:pb-36"
    >
      {/* Ambient Bougainvillea Corner Cascades: Top-Left = flower-4, Top-Right = flower-2 */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0"
      >
        <AmbientFloralVideo
          src={FLORAL_VIDEOS.flower4}
          className="absolute top-0 left-0 w-24 sm:w-36 md:w-56 lg:w-64 opacity-90"
        />
        <AmbientFloralVideo
          src={FLORAL_VIDEOS.flower2}
          className="absolute top-0 right-0 w-24 sm:w-36 md:w-56 lg:w-64 opacity-90"
        />
      </div>

      <div className="relative z-20 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-24 md:pt-28 lg:pt-36">
        {/* Top Kicker */}
        <FadeContent
          effect="mist"
          duration={1.4}
          ease="power2.out"
          threshold={0.15}
          once={true}
          className="pb-12 lg:pb-16 border-b border-[#C59B27]/30 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs tracking-[0.16em] text-[#9E1B24] font-medium">
              <Flower2 className="w-3.5 h-3.5 text-[#D97B86]" strokeWidth={1.5} />
              <span>
                {founder.kicker.toLowerCase().includes('team')
                  ? founder.kicker
                  : 'About the Founder & Team'}
              </span>
            </div>
            <h2
              id="founder-heading"
              className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-normal text-[#1E1614]"
            >
              {founder.headlinePrimary}{' '}
              <span className="italic text-[#9E1B24]">
                {founder.headlineItalic}
              </span>
            </h2>
          </div>
          <p className="text-xs tracking-[0.1em] text-[#5C4F47]">
            {founder.regionsLabel}
          </p>
        </FadeContent>

        {/* Tall 2-Column Editorial Split: Sticky Founder Portrait Left + Scrolling Word-Reveal Right */}
        <div className="mt-14 lg:mt-20 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Pinned Sticky Founder Portrait & Partnership Credentials */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 self-start space-y-9">
            <div className="relative max-w-md mx-auto lg:mx-0 px-3 sm:px-0">
              {/* Thin Burnished Gold Offset Frame */}
              <div
                aria-hidden="true"
                className="absolute top-3 left-6 right-0 -bottom-3 sm:top-4 sm:left-4 sm:-right-4 sm:-bottom-4 border border-[#C59B27] pointer-events-none"
              />

              {/* Portrait Container */}
              <div
                data-gsap="scale-in"
                className="relative aspect-[3/4] w-full overflow-hidden border border-[#C59B27]/45 bg-[#F3EBE0]"
              >
                <LuxuryImage
                  src={displayFounderPortrait}
                  alt={`${displayFounderName} — ${displayFounderRole}`}
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover object-top"
                />
                <span className="absolute top-4 left-4 px-3 py-1 bg-[#FBF7F0]/92 border border-[#C59B27]/55 text-[10px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
                  Founder Spotlight
                </span>
              </div>
            </div>

            {/* Partnership Credentials Card */}
            <div className="max-w-md mx-auto lg:mx-0 bg-[#FFFDF9] border border-[#C59B27]/30 p-6 space-y-5 rounded-2xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-serif text-2xl text-[#1E1614] font-medium">
                    {displayFounderName}
                  </h3>
                  <p className="text-xs text-[#5C4F47] mt-0.5">
                    {displayFounderRole}
                  </p>
                </div>
                <Award
                  className="w-5 h-5 text-[#C59B27] shrink-0 mt-1"
                  strokeWidth={1.5}
                />
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#C59B27]/25">
                <div>
                  <p
                    data-gsap-counter={founder.statWeddings}
                    className="font-serif text-2xl sm:text-3xl text-[#1E1614] tabular-nums"
                  >
                    {founder.statWeddings}
                  </p>
                  <p className="text-[11px] text-[#5C4F47] mt-0.5 leading-snug">
                    Royal Weddings Produced
                  </p>
                </div>
                <div>
                  <p
                    data-gsap-counter={founder.statDestinations}
                    className="font-serif text-2xl sm:text-3xl text-[#1E1614] tabular-nums"
                  >
                    {founder.statDestinations}
                  </p>
                  <p className="text-[11px] text-[#5C4F47] mt-0.5 leading-snug">
                    Indian Destinations
                  </p>
                </div>
                <div>
                  <p
                    data-gsap-counter={founder.statYears}
                    className="font-serif text-2xl sm:text-3xl text-[#1E1614] tabular-nums"
                  >
                    {founder.statYears}
                  </p>
                  <p className="text-[11px] text-[#5C4F47] mt-0.5 leading-snug">
                    Studio Heritage
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#C59B27]/25 text-xs text-[#5C4F47] leading-relaxed">
                <span className="font-medium text-[#9E1B24]">
                  Preferred Hospitality Partner
                </span>{' '}
                — {founder.partnerNote}
              </div>
            </div>
          </div>

          {/* Right Column: Tall Editorial Narrative with Scroll-Triggered Word Reveal (0.18 -> 1.0) */}
          <div
            ref={storyColumnRef}
            className="lg:col-span-7 space-y-12 lg:pt-6 lg:pb-14"
          >
            <div className="space-y-12 lg:space-y-14">
              {paragraphWordGroups.map((group, pIdx) => (
                <p
                  key={pIdx}
                  className={`font-serif leading-[1.42] tracking-[-0.005em] ${
                    pIdx === 0
                      ? 'text-3xl sm:text-4xl lg:text-[44px] font-medium'
                      : 'text-2xl sm:text-[28px] lg:text-[33px] font-normal'
                  }`}
                >
                  {group.words.map((word, wIdx) => {
                    const globalWordIdx = group.startOffset + wIdx;
                    const start = globalWordIdx / totalWords;
                    const end = Math.min(1, start + 1.5 / totalWords);
                    return (
                      <RevealWord
                        key={`${pIdx}-${wIdx}`}
                        word={word}
                        progress={scrollYProgress}
                        range={[start, end]}
                        reducedMotion={prefersReducedMotion}
                      />
                    );
                  })}
                </p>
              ))}
            </div>

            {/* Founder Sign-off & Magnetic Studio Invitation */}
            <div className="pt-12 border-t border-[#C59B27]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <p className="font-serif italic text-3xl text-[#1E1614]">
                  {displayFounderName}
                </p>
                <p className="text-xs tracking-[0.12em] text-[#5C4F47] mt-1">
                  The Wedding Dreams® · A Complete Event Solution
                </p>
              </div>

              <MagneticButton
                type="button"
                onClick={() =>
                  startInquiry({
                    interestedIn: `Private Studio Consultation with ${displayFounderName}`,
                  })
                }
                className="group inline-flex items-center gap-3 px-6 py-3.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-sm font-medium tracking-wide transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap rounded-xl"
              >
                <span>Begin Your Wedding Conversation</span>
                <ArrowRight
                  className="w-4 h-4 text-[#F3DF99] transition-transform duration-300 group-hover:translate-x-1"
                  strokeWidth={1.8}
                />
              </MagneticButton>
            </div>
          </div>
        </div>

        {/* Core Studio Leadership Team Grid (Up to 3 Core Members + Founder = Max 4 Total) */}
        {coreTeamMembers.length > 0 && (
          <div className="mt-20 lg:mt-28 pt-14 lg:pt-18 border-t border-[#C59B27]/30 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-[0.16em] text-[#9E1B24] font-medium">
                  The Core Atelier Leadership
                </p>
                <h3 className="font-serif text-3xl sm:text-4xl font-normal text-[#1E1614]">
                  The Directors Behind{' '}
                  <span className="italic text-[#9E1B24]">
                    Every Royal Celebration
                  </span>
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-[#5C4F47] max-w-md leading-relaxed">
                Alongside {displayFounderName}, our senior directors lead
                spatial scenography, diplomatic hospitality, and venue
                production personally on site.
              </p>
            </div>

            <div
              className={`grid grid-cols-1 gap-7 ${
                coreTeamMembers.length === 1
                  ? 'md:grid-cols-1 max-w-md'
                  : coreTeamMembers.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-3'
              }`}
            >
              {coreTeamMembers.map((member, idx) => (
                <motion.article
                  key={member.id}
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, y: 20 }
                  }
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.6,
                    delay: idx * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="group bg-[#FFFDF9] border border-[#C59B27]/35 hover:border-[#9E1B24]/55 transition-colors flex flex-col overflow-hidden"
                >
                  <div className="relative aspect-[4/4.4] w-full overflow-hidden bg-[#F3EBE0] border-b border-[#C59B27]/25">
                    <LuxuryImage
                      src={member.photoUrl}
                      alt={`${member.name} — ${member.role}`}
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-6 space-y-2.5 flex-1 flex flex-col">
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#9E1B24] font-medium">
                      {member.role}
                    </p>
                    <h4 className="font-serif text-2xl font-medium text-[#1E1614]">
                      {member.name}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#5C4F47] leading-relaxed pt-1">
                      {member.description}
                    </p>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
