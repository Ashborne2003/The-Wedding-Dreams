'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUpRight,
  BookHeart,
  Building2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  buildPrioritizedMediaSlides,
  isVideoMediaUrl,
} from '@/lib/media-priority';

interface SearchResultItem {
  id: string;
  type: 'venue' | 'vendor' | 'real-wedding';
  title: string;
  subtitle: string;
  thumbnailUrl: string;
}

interface GlobalPredictiveSearchProps {
  tone?: 'light' | 'hero';
  variant?: 'header' | 'drawer';
  onNavigateComplete?: () => void;
}

function ResultThumb({
  url,
  alt,
  type,
}: {
  url: string;
  alt: string;
  type: SearchResultItem['type'];
}) {
  const [failed, setFailed] = useState(false);

  if (!url || failed) {
    return (
      <div className="w-11 h-11 shrink-0 bg-[#F3EBE0] border border-[#C59B27]/35 flex items-center justify-center text-[#9E1B24]">
        {type === 'venue' ? (
          <Building2 className="w-4 h-4" />
        ) : type === 'vendor' ? (
          <Sparkles className="w-4 h-4" />
        ) : (
          <BookHeart className="w-4 h-4" />
        )}
      </div>
    );
  }

  return (
    <div className="w-11 h-11 shrink-0 bg-[#F3EBE0] border border-[#C59B27]/35 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

function pickResultThumbnail(
  primaryImage: string | undefined,
  slides: ReturnType<typeof buildPrioritizedMediaSlides>
): string {
  if (primaryImage && !isVideoMediaUrl(primaryImage)) {
    return primaryImage;
  }
  const imageSlide = slides.find((s) => s.type === 'image');
  if (imageSlide?.url) return imageSlide.url;
  const posterSlide = slides.find(
    (s) => s.posterUrl && !isVideoMediaUrl(s.posterUrl)
  );
  return posterSlide?.posterUrl || '';
}

export function GlobalPredictiveSearch({
  tone = 'light',
  variant = 'header',
  onNavigateComplete,
}: GlobalPredictiveSearchProps) {
  const { data, openEntityDetail, applyShortlistAndNavigate } = useTWDData();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmedQuery = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!trimmedQuery) {
      return {
        venues: [] as SearchResultItem[],
        vendors: [] as SearchResultItem[],
        realWeddings: [] as SearchResultItem[],
      };
    }

    const venueMatches: SearchResultItem[] = [];
    for (const v of data.venues) {
      const hay = `${v.name} ${v.location} ${v.category}`.toLowerCase();
      if (hay.includes(trimmedQuery)) {
        const slides = buildPrioritizedMediaSlides({
          coverImage: v.imageUrl,
          mediaGallery: v.mediaGallery,
        });
        venueMatches.push({
          id: v.id,
          type: 'venue',
          title: v.name,
          subtitle: `${v.location} · ${v.category}`,
          thumbnailUrl: pickResultThumbnail(v.imageUrl, slides),
        });
      }
      if (venueMatches.length >= 4) break;
    }

    const vendorMatches: SearchResultItem[] = [];
    for (const vd of data.vendors) {
      const hay =
        `${vd.name} ${vd.location} ${vd.category} ${vd.subCategories.join(' ')}`.toLowerCase();
      if (hay.includes(trimmedQuery)) {
        const slides = buildPrioritizedMediaSlides({
          coverImage: vd.imageUrl,
          mediaGallery: vd.mediaGallery,
        });
        vendorMatches.push({
          id: vd.id,
          type: 'vendor',
          title: vd.name,
          subtitle: `${vd.location} · ${vd.category}`,
          thumbnailUrl: pickResultThumbnail(vd.imageUrl, slides),
        });
      }
      if (vendorMatches.length >= 4) break;
    }

    const weddingMatches: SearchResultItem[] = [];
    for (const rw of data.realWeddings) {
      const hay =
        `${rw.couple} ${rw.title} ${rw.location} ${rw.venueName} ${rw.theme}`.toLowerCase();
      if (hay.includes(trimmedQuery)) {
        const slides = buildPrioritizedMediaSlides({
          coverImage: rw.coverImage,
          mediaGallery: rw.mediaGallery,
          legacyGalleryImages: rw.galleryImages,
        });
        weddingMatches.push({
          id: rw.id,
          type: 'real-wedding',
          title: `${rw.couple} — ${rw.title}`,
          subtitle: `${rw.location} · ${rw.theme}`,
          thumbnailUrl: pickResultThumbnail(rw.coverImage, slides),
        });
      }
      if (weddingMatches.length >= 4) break;
    }

    return {
      venues: venueMatches,
      vendors: vendorMatches,
      realWeddings: weddingMatches,
    };
  }, [trimmedQuery, data.venues, data.vendors, data.realWeddings]);

  const totalMatches =
    results.venues.length +
    results.vendors.length +
    results.realWeddings.length;

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        inputRef.current?.blur();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelectItem = (item: SearchResultItem) => {
    setOpen(false);
    setQuery('');
    openEntityDetail(item.type, item.id);
    onNavigateComplete?.();
  };

  const handleViewAllDirectory = (target: 'venues' | 'vendors') => {
    const q = query.trim();
    setOpen(false);
    setQuery('');
    applyShortlistAndNavigate({ searchQuery: q }, target);
    onNavigateComplete?.();
  };

  const isHero = tone === 'hero' && variant === 'header';

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`relative flex items-center transition-colors duration-300 ${
          variant === 'drawer'
            ? 'w-full h-11 bg-[#FFFDF9] border border-[#C59B27]/50 focus-within:border-[#9E1B24]'
            : isHero
              ? 'w-32 lg:w-36 xl:w-40 2xl:w-48 shrink h-9 bg-[#1E1614]/30 backdrop-blur-xs border border-[#FFFDF9]/45 focus-within:border-[#F3DF99]'
              : 'w-32 lg:w-36 xl:w-40 2xl:w-48 shrink h-9 bg-[#FFFDF9]/90 border border-[#C59B27]/45 focus-within:border-[#9E1B24]'
        }`}
      >
        <Search
          className={`w-3.5 h-3.5 shrink-0 ml-3 pointer-events-none ${
            isHero ? 'text-[#F3DF99]' : 'text-[#C59B27]'
          }`}
          strokeWidth={1.8}
        />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-controls="global-predictive-results"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Search venues, vendors..."
          aria-label="Global predictive search across venues, vendors, and real weddings"
          aria-expanded={open && trimmedQuery.length > 0}
          className={`w-full h-full bg-transparent px-2.5 text-xs focus:outline-none rounded-xl ${
            isHero
              ? 'text-[#FFFDF9] placeholder:text-[#FFFDF9]/75'
              : 'text-[#1E1614] placeholder:text-[#5C4F47]/65'
          }`}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search query"
            className={`mr-2 p-0.5 cursor-pointer transition-colors rounded-xl ${
              isHero
                ? 'text-[#FFFDF9]/80 hover:text-[#FFFDF9]'
                : 'text-[#5C4F47] hover:text-[#9E1B24]'
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Predictive Ivory & Antique Gold Results Dropdown */}
      <AnimatePresence>
        {open && trimmedQuery.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            id="global-predictive-results"
            role="listbox"
            data-lenis-prevent
            aria-label="Predictive search results"
            className={`z-[70] bg-[#FFFDF9] border border-[#C59B27]/60 shadow-[0_24px_54px_-20px_rgba(30,22,20,0.34)] overflow-hidden overscroll-contain ${
              variant === 'drawer'
                ? 'absolute left-0 right-0 top-full mt-1.5 max-h-[60vh] overflow-y-auto'
                : 'absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] sm:w-[400px] max-h-[72vh] overflow-y-auto'
            }`}
          >
            <div className="px-3.5 py-2 bg-[#F3EBE0]/80 border-b border-[#C59B27]/30 flex items-center justify-between text-[11px] text-[#5C4F47] rounded-2xl">
              <span className="uppercase tracking-[0.12em] font-medium text-[#9E1B24]">
                Atelier Search
              </span>
              <span className="tabular-nums">
                {totalMatches} {totalMatches === 1 ? 'match' : 'matches'}
              </span>
            </div>

            {totalMatches === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="font-serif text-lg text-[#1E1614]">
                  No curated matches for &ldquo;{query.trim()}&rdquo;
                </p>
                <p className="text-xs text-[#5C4F47]">
                  Try searching by city (Udaipur, Delhi NCR, Jaipur), venue
                  type, or artisan category.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#C59B27]/20">
                {results.venues.length > 0 && (
                  <div className="p-2.5 space-y-1">
                    <div className="px-2 py-1 flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-[0.14em] text-[#C59B27] font-semibold">
                        Venues ({results.venues.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleViewAllDirectory('venues')}
                        className="text-[11px] text-[#9E1B24] hover:text-[#1E1614] cursor-pointer rounded-xl"
                      >
                        Filter in Venues
                      </button>
                    </div>
                    {results.venues.map((item) => (
                      <button
                        key={`search-venue-${item.id}`}
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => handleSelectItem(item)}
                        className="w-full p-2 flex items-center gap-3 text-left hover:bg-[#FBF7F0] transition-colors cursor-pointer group rounded-xl"
                      >
                        <ResultThumb
                          url={item.thumbnailUrl}
                          alt={item.title}
                          type={item.type}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-serif text-base text-[#1E1614] group-hover:text-[#9E1B24] truncate leading-snug">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[#5C4F47] truncate">
                            {item.subtitle}
                          </p>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#C59B27] group-hover:text-[#9E1B24] shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                {results.vendors.length > 0 && (
                  <div className="p-2.5 space-y-1">
                    <div className="px-2 py-1 flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-[0.14em] text-[#C59B27] font-semibold">
                        Vendors &amp; Artisans ({results.vendors.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleViewAllDirectory('vendors')}
                        className="text-[11px] text-[#9E1B24] hover:text-[#1E1614] cursor-pointer rounded-xl"
                      >
                        Filter in Vendors
                      </button>
                    </div>
                    {results.vendors.map((item) => (
                      <button
                        key={`search-vendor-${item.id}`}
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => handleSelectItem(item)}
                        className="w-full p-2 flex items-center gap-3 text-left hover:bg-[#FBF7F0] transition-colors cursor-pointer group rounded-xl"
                      >
                        <ResultThumb
                          url={item.thumbnailUrl}
                          alt={item.title}
                          type={item.type}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-serif text-base text-[#1E1614] group-hover:text-[#9E1B24] truncate leading-snug">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[#5C4F47] truncate">
                            {item.subtitle}
                          </p>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#C59B27] group-hover:text-[#9E1B24] shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                {results.realWeddings.length > 0 && (
                  <div className="p-2.5 space-y-1">
                    <div className="px-2 py-1 flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-[0.14em] text-[#C59B27] font-semibold">
                        Real Weddings ({results.realWeddings.length})
                      </span>
                    </div>
                    {results.realWeddings.map((item) => (
                      <button
                        key={`search-rw-${item.id}`}
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => handleSelectItem(item)}
                        className="w-full p-2 flex items-center gap-3 text-left hover:bg-[#FBF7F0] transition-colors cursor-pointer group rounded-xl"
                      >
                        <ResultThumb
                          url={item.thumbnailUrl}
                          alt={item.title}
                          type={item.type}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-serif text-base text-[#1E1614] group-hover:text-[#9E1B24] truncate leading-snug">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[#5C4F47] truncate">
                            {item.subtitle}
                          </p>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#C59B27] group-hover:text-[#9E1B24] shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
