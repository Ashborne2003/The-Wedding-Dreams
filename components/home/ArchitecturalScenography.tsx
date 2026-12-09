'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUpRight, Flower2, X } from 'lucide-react';
import { SmartMediaSlider } from '@/components/ui/SmartMediaSlider';
import { MediaDetailStage } from '@/components/ui/MediaDetailStage';
import {
  AmbientFloralVideo,
  FLORAL_VIDEOS,
} from '@/components/ui/AmbientFloralVideo';
import { FadeContent } from '@/components/FadeContent';
import { useTWDData } from '@/context/TWDDataContext';
import { ScenographyItem } from '@/lib/twd-types';

export function ArchitecturalScenography() {
  const { data, startInquiry } = useTWDData();
  const [selectedItem, setSelectedItem] = useState<ScenographyItem | null>(null);
  const scenographyItems = data.siteContent.scenographyItems;

  return (
    <section
      id="portfolio-scenography"
      aria-labelledby="scenography-heading"
      className="relative scroll-mt-24 overflow-hidden bg-[#F3EBE0] text-[#1E1614] border-t border-[#C59B27]/30 pb-24 lg:pb-32"
    >
      {/* Ambient Bougainvillea Corner Framing: Top-Left = flower-5, Top-Right = flower-1 */}
      <AmbientFloralVideo
        src={FLORAL_VIDEOS.flower5}
        className="absolute top-0 left-0 z-0 w-24 sm:w-36 md:w-56 lg:w-64 opacity-80"
      />
      <AmbientFloralVideo
        src={FLORAL_VIDEOS.flower1}
        className="absolute top-0 right-0 z-0 w-24 sm:w-36 md:w-56 lg:w-64 opacity-80"
      />

      <div className="relative z-20 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-24 md:pt-28 lg:pt-36">
        {/* Editorial Section Header */}
        <FadeContent
          effect="mist"
          duration={1.8}
          ease="power2.out"
          stagger={0.1}
          threshold={0.1}
          once={true}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-14 border-b border-[#C59B27]/30"
        >
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2.5 text-xs tracking-[0.16em] text-[#9E1B24] font-medium">
              <Flower2 className="w-3.5 h-3.5 text-[#D97B86]" strokeWidth={1.5} />
              <span>01. Signature Craft · Spatial Architecture</span>
            </div>
            <h2
              id="scenography-heading"
              className="font-serif text-[clamp(2.25rem,4vw,3.75rem)] leading-[1.08] font-normal text-[#1E1614] text-balance"
            >
              Architectural Decor &amp;{' '}
              <span className="italic text-[#9E1B24]">Signature Scenography</span>
            </h2>
          </div>
          <div className="lg:col-span-5 lg:pb-1">
            <p className="text-sm sm:text-base leading-relaxed text-[#5C4F47] max-w-lg lg:ml-auto">
              Every wedding environment is conceived as temporary heritage
              architecture—harmonizing proportion, botanical sculpture, and warm
              luminous light so your celebration feels timeless in person and on
              film.
            </p>
          </div>
        </FadeContent>

        {/* Distinct Asymmetric Editorial Bento Showcase */}
        <FadeContent
          effect="mist"
          duration={1.8}
          ease="power2.out"
          stagger={0.1}
          threshold={0.1}
          once={true}
          className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8"
        >
          {scenographyItems.map((item) => (
            <article
              key={item.id}
              className={`${item.spanClass} group relative bg-[#FFFDF9] border border-[#C59B27]/35 hover:border-[#9E1B24]/55 transition-colors duration-500 p-3 sm:p-4 rounded-2xl`}
            >
              {/* Subtle Gold & Blush Rose Corner Hairline Filigree */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 w-4 h-4 border-t border-l border-[#C59B27]/70"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 w-4 h-4 border-b border-r border-[#D97B86]/70"
              />

              <div className="w-full text-left block">
                {/* Visual Frame with Video-First Smart Media Slider */}
                <div
                  className={`relative w-full ${item.aspectClass} overflow-hidden bg-[#E9DFD1]`}
                >
                  <SmartMediaSlider
                    coverImage={item.imageUrl}
                    mediaGallery={item.mediaGallery}
                    title={item.title}
                    sizes="(max-width: 1024px) 100vw, 55vw"
                    dotsBottomClass="bottom-3.5"
                    onSurfaceClick={() => setSelectedItem(item)}
                  />

                  {/* Corner Inspect Affordance */}
                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    aria-label={`Inspect ${item.title}`}
                    className="absolute top-4 right-4 z-20 inline-flex items-center justify-center w-9 h-9 border border-[#FFFDF9]/65 bg-[#FFFDF9]/85 backdrop-blur-xs text-[#1E1614] group-hover:border-[#9E1B24] group-hover:bg-[#9E1B24] group-hover:text-[#FFFDF9] transition-all duration-300 cursor-pointer rounded-xl"
                  >
                    <ArrowUpRight className="w-4 h-4" strokeWidth={1.6} />
                  </button>
                </div>

                {/* Editorial Ivory Caption Plaque Beneath Image */}
                <button
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="w-full text-left pt-5 pb-2 px-2 space-y-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C59B27] rounded-xl"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="tracking-[0.12em] text-[#9E1B24] font-medium tabular-nums">
                      {item.index} · {item.discipline}
                    </span>
                    <span className="text-[#5C4F47]">{item.region}</span>
                  </div>

                  <h3 className="font-serif text-2xl sm:text-3xl font-normal text-[#1E1614] group-hover:text-[#9E1B24] transition-colors leading-tight">
                    {item.title}
                  </h3>

                  <p className="text-sm text-[#5C4F47] leading-relaxed max-w-xl line-clamp-2">
                    {item.summary}
                  </p>
                </button>
              </div>
            </article>
          ))}
        </FadeContent>
      </div>

      {/* Sunlit Ivory Scenography Dossier Modal */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedItem(null)}
            data-lenis-prevent
            className="fixed inset-0 z-50 bg-[#1E1614]/55 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto overscroll-contain"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl bg-[#FBF7F0] text-[#1E1614] border border-[#C59B27]/50 overflow-hidden my-auto"
            >
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close scenography dossier"
                className="absolute top-4 right-4 z-20 w-10 h-10 flex items-center justify-center bg-[#FFFDF9]/90 border border-[#C59B27]/45 text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24] transition-colors cursor-pointer rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-6 relative">
                  <MediaDetailStage
                    key={selectedItem.id}
                    coverImage={selectedItem.imageUrl}
                    title={selectedItem.title}
                    mediaGallery={selectedItem.mediaGallery}
                    aspectClass="aspect-[4/3] md:h-full md:min-h-[420px]"
                  />
                </div>
                <div className="md:col-span-6 p-7 sm:p-9 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <p className="text-xs tracking-[0.14em] text-[#9E1B24] font-medium">
                      {selectedItem.index} · {selectedItem.discipline}
                    </p>
                    <h3 className="font-serif text-3xl text-[#1E1614]">
                      {selectedItem.title}
                    </h3>
                    <p className="text-sm text-[#5C4F47] leading-relaxed">
                      {selectedItem.summary}
                    </p>
                    <div className="pt-3 border-t border-[#C59B27]/30">
                      <p className="text-xs tracking-[0.08em] text-[#9E1B24] font-medium mb-1.5">
                        Architectural Execution
                      </p>
                      <p className="text-sm text-[#5C4F47] leading-relaxed">
                        {selectedItem.engineeringNote}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#C59B27]/30">
                      <p className="text-xs tracking-[0.08em] text-[#9E1B24] font-medium mb-2">
                        Signature Material Palette
                      </p>
                      <p className="text-xs text-[#1E1614]/80 leading-relaxed">
                        {selectedItem.materials.join('  ·  ')}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#C59B27]/30 flex items-center justify-between gap-4">
                    <span className="text-xs text-[#5C4F47]">
                      {selectedItem.region}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const title = selectedItem.title;
                        const theme = selectedItem.themeSuggestion;
                        setSelectedItem(null);
                        startInquiry({
                          interestedIn: `Signature Scenography: ${title}`,
                          theme,
                        });
                      }}
                      className="px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide transition-colors cursor-pointer whitespace-nowrap rounded-xl"
                    >
                      Commission This Style
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
