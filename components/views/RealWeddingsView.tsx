'use client';

import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Check, Flower2, X } from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { RealWedding } from '@/lib/twd-types';
import { SmartMediaSlider } from '@/components/ui/SmartMediaSlider';
import { MediaDetailStage } from '@/components/ui/MediaDetailStage';
import { RealWeddingSpreadSkeletonList } from '@/components/ui/LuxurySkeletons';
import { useLuxuryScrollAnimations } from '@/lib/gsap-animations';
import {
  AmbientFloralVideo,
  FLORAL_VIDEOS,
} from '@/components/ui/AmbientFloralVideo';
import { FadeContent } from '@/components/FadeContent';

export function RealWeddingsView() {
  const {
    data,
    cloudStatus,
    startInquiry,
    focusedEntity,
    clearFocusedEntity,
  } = useTWDData();
  const isFetchingDirectory = cloudStatus.connectionState === 'syncing';
  const [activeStory, setActiveStory] = useState<RealWedding | null>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  useLuxuryScrollAnimations(viewRef, [isFetchingDirectory]);

  const currentStory = useMemo(() => {
    if (activeStory) return activeStory;
    if (focusedEntity?.type === 'real-wedding') {
      return (
        data.realWeddings.find((rw) => rw.id === focusedEntity.id) ?? null
      );
    }
    return null;
  }, [activeStory, focusedEntity, data.realWeddings]);

  const openStory = (story: RealWedding) => {
    setActiveStory(story);
  };

  const closeStory = () => {
    setActiveStory(null);
    if (focusedEntity?.type === 'real-wedding') {
      clearFocusedEntity();
    }
  };

  return (
    <div ref={viewRef} className="min-h-screen bg-[#FBF7F0] text-[#1E1614]">
      {/* Sunlit Champagne Editorial Masthead */}
      <section className="relative overflow-x-clip bg-[#F3EBE0] text-[#1E1614] pt-32 pb-14 border-b border-[#C59B27]/30">
        <div
          data-gsap="reveal"
          className="relative z-20 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center gap-2 text-xs tracking-[0.16em] text-[#9E1B24] font-medium">
                <Flower2 className="w-3.5 h-3.5 text-[#D97B86]" />
                <span>Editorial Monographs · Selected Celebrations</span>
              </div>
              <h1 className="font-serif text-[clamp(2.5rem,4.5vw,4.25rem)] leading-[1.06] font-normal text-[#1E1614]">
                Real{' '}
                <span className="italic text-[#9E1B24]">Indian Weddings</span>
              </h1>
            </div>
            <div className="lg:col-span-4">
              <p className="text-sm text-[#5C4F47] leading-relaxed">
                Intimate portraits of multi-day palace buyouts, luminous
                ballrooms, and twilight garden celebrations produced end-to-end
                by The Wedding Dreams®.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Alternating Editorial Story Spreads (Ivory #FBF7F0 section) */}
      <section className="relative overflow-x-clip bg-[#FBF7F0]">
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 top-0 overflow-x-clip z-0"
        >
          <AmbientFloralVideo
            src={FLORAL_VIDEOS.topLeft}
            className="absolute top-0 left-0 w-24 sm:w-36 lg:w-52 opacity-90"
          />
          <AmbientFloralVideo
            src={FLORAL_VIDEOS.topRight}
            className="absolute top-0 right-0 w-24 sm:w-36 lg:w-52 opacity-90"
          />
        </div>

        <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-16 lg:py-24 space-y-20 lg:space-y-28">
        {isFetchingDirectory ? (
          <RealWeddingSpreadSkeletonList count={3} />
        ) : (
          data.realWeddings
            .filter((rw) => rw.isPublished !== false)
            .map((wedding, idx) => {
          const isReversed = idx % 2 === 1;
          return (
            <FadeContent
              key={wedding.id}
              effect="mist"
              duration={1.8}
              ease="power2.out"
              threshold={0.1}
              once={true}
            >
              <article className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center pb-20 border-b border-[#C59B27]/30 last:border-b-0 last:pb-0 rounded-2xl">
              <div
                className={`lg:col-span-7 ${isReversed ? 'lg:order-2' : ''}`}
              >
                <div
                  data-gsap="scale-in"
                  className="group relative block w-full aspect-[16/10] overflow-hidden border border-[#C59B27]/40 bg-[#F3EBE0] p-2.5 rounded-2xl"
                >
                  <div className="relative w-full h-full overflow-hidden rounded-xl">
                    <SmartMediaSlider
                      coverImage={wedding.coverImage}
                      mediaGallery={wedding.mediaGallery}
                      legacyGalleryImages={wedding.galleryImages}
                      title={`${wedding.couple} — ${wedding.title}`}
                      sizes="(max-width: 1024px) 100vw, 60vw"
                      imageClassName="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                      showBottomScrim={false}
                      dotsBottomClass="bottom-3.5"
                      onSurfaceClick={() => openStory(wedding)}
                    />
                  </div>
                </div>
              </div>

              <div
                className={`lg:col-span-5 space-y-5 ${
                  isReversed ? 'lg:order-1' : ''
                }`}
              >
                <p className="text-xs tracking-[0.14em] text-[#9E1B24] font-medium tabular-nums">
                  0{idx + 1} · {wedding.location} · {wedding.guestCount}
                </p>

                <h2 className="font-serif text-4xl sm:text-[42px] leading-[1.1] font-normal text-[#1E1614]">
                  {wedding.couple}
                </h2>

                <p className="font-serif italic text-xl text-[#5C4F47]">
                  “{wedding.title}”
                </p>

                <p className="text-sm leading-relaxed text-[#5C4F47]">
                  {wedding.summary}
                </p>

                <div className="pt-3 border-t border-[#C59B27]/25 space-y-1.5 text-xs text-[#5C4F47]">
                  <p>
                    <strong className="text-[#1E1614] font-medium">
                      Venue:
                    </strong>{' '}
                    {wedding.venueName}
                  </p>
                  <p>
                    <strong className="text-[#1E1614] font-medium">
                      Aesthetic:
                    </strong>{' '}
                    {wedding.theme} · {wedding.season}
                  </p>
                </div>

                <div className="pt-3 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => openStory(wedding)}
                    className="group inline-flex items-center gap-2.5 px-6 py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide transition-colors cursor-pointer rounded-xl"
                  >
                    <span>Read Full Monograph</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#F3DF99] transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
              </article>
            </FadeContent>
          );
        })
        )}
        </div>
      </section>

      {/* Full Monograph Lightbox Modal */}
      <AnimatePresence>
        {currentStory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeStory}
            data-lenis-prevent
            className="fixed inset-0 z-50 bg-[#1E1614]/55 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto overscroll-contain"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent
              className="relative w-full max-w-5xl bg-[#FBF7F0] text-[#1E1614] border border-[#C59B27]/50 overflow-hidden my-auto max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl"
            >
              <button
                type="button"
                onClick={closeStory}
                aria-label="Close wedding monograph"
                className="absolute top-4 right-4 z-20 w-10 h-10 flex items-center justify-center bg-[#FFFDF9]/90 border border-[#C59B27]/45 text-[#1E1614] hover:text-[#9E1B24] cursor-pointer rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>

              <MediaDetailStage
                key={currentStory.id}
                coverImage={currentStory.coverImage}
                title={currentStory.couple}
                mediaGallery={currentStory.mediaGallery}
                legacyGalleryImages={currentStory.galleryImages}
                aspectClass="aspect-[16/9]"
              />

              <div className="p-7 sm:p-10 space-y-6">
                <div className="space-y-2 pb-5 border-b border-[#C59B27]/30">
                  <p className="text-xs tracking-[0.14em] text-[#9E1B24] font-medium">
                    {currentStory.location} · {currentStory.venueName} ·{' '}
                    {currentStory.guestCount} · {currentStory.investmentTier}
                  </p>
                  <h2 className="font-serif text-4xl text-[#1E1614]">
                    {currentStory.couple} —{' '}
                    <span className="italic">{currentStory.title}</span>
                  </h2>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-7 space-y-4 text-sm sm:text-base leading-relaxed text-[#5C4F47]">
                    {currentStory.story.map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                  </div>

                  <div className="lg:col-span-5 space-y-5 border-t lg:border-t-0 lg:border-l border-[#C59B27]/30 pt-5 lg:pt-0 lg:pl-7">
                    <p className="text-xs tracking-[0.12em] text-[#9E1B24] font-medium">
                      Production Highlights
                    </p>
                    <ul className="space-y-3 text-sm text-[#1E1614]/85">
                      {currentStory.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2.5">
                          <Check className="w-4 h-4 text-[#9E1B24] shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-4">
                      <button
                        type="button"
                        onClick={() => {
                          const s = currentStory;
                          closeStory();
                          startInquiry({
                            interestedIn: `Inspired by ${s.couple} (${s.venueName})`,
                            location: s.location,
                            theme: s.theme,
                          });
                        }}
                        className="w-full py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide cursor-pointer rounded-xl"
                      >
                        Plan a Celebration Inspired by This Story
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
