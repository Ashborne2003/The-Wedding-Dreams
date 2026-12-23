'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ArrowUpRight, Compass } from 'lucide-react';
import { FlowingMenu, FlowingMenuItem } from '@/components/FlowingMenu';
import { FadeContent } from '@/components/FadeContent';
import { useTWDData } from '@/context/TWDDataContext';
import { DEFAULT_TRENDING_LOCATIONS } from '@/lib/twd-seed';

const FALLBACK_DESTINATION_IMAGE = '/images/hero-destination-palace.jpg';

export function CuratedDestinationsSection() {
  const router = useRouter();
  const { applyShortlistAndNavigate, data } = useTWDData();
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

  const destinationItems: FlowingMenuItem[] = useMemo(() => {
    const source =
      mounted &&
      Array.isArray(data.siteContent.trendingLocations) &&
      data.siteContent.trendingLocations.length > 0
        ? data.siteContent.trendingLocations
        : DEFAULT_TRENDING_LOCATIONS;

    return source.map((loc) => {
      const query = (loc.locationQuery || loc.label).trim();
      return {
        label: loc.label,
        meta: loc.meta,
        locationQuery: query,
        link: `/venues?location=${encodeURIComponent(query)}`,
        image: loc.image?.trim() || FALLBACK_DESTINATION_IMAGE,
      };
    });
  }, [mounted, data.siteContent.trendingLocations]);

  const handleDestinationClick = (
    item: FlowingMenuItem,
    _idx: number,
    event: React.MouseEvent<HTMLAnchorElement>
  ) => {
    event.preventDefault();
    applyShortlistAndNavigate(
      { location: item.locationQuery || item.label },
      'venues'
    );
    router.push(item.link);
  };

  return (
    <section
      aria-labelledby="curated-destinations-heading"
      className="bg-[#FBF7F0] text-[#1E1614] pt-16 sm:pt-20 pb-14 sm:pb-16"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pb-10 sm:pb-12">
        <FadeContent
          effect="mist"
          duration={0.9}
          ease="power2.out"
          threshold={0.1}
          once={true}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4"
        >
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs tracking-[0.2em] uppercase text-[#C59B27] font-medium">
              <Compass className="w-3.5 h-3.5 text-[#C59B27]" strokeWidth={1.6} />
              <span>SIGNATURE REGIONS</span>
            </div>
            <h2
              id="curated-destinations-heading"
              className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-normal text-[#1E1614]"
            >
              Curated{' '}
              <span className="italic text-[#7A1620]">Destinations</span>
            </h2>
          </div>

          <p className="text-sm text-[#5C4F47] max-w-md leading-relaxed">
            Explore India&apos;s most sought-after royal palaces, private estates,
            and Himalayan retreats—each vetted for bespoke wedding production.
          </p>
        </FadeContent>
      </div>

      {/* Desktop Interactive FlowingMenu (768px+) */}
      <div className="hidden md:block md:h-[600px] lg:h-[640px] relative border-y border-[#C59B27]/25">
        <FlowingMenu
          items={destinationItems}
          bgColor="#FBF7F0"
          textColor="#7A1620"
          marqueeBgColor="#7A1620"
          marqueeTextColor="#FBF7F0"
          borderColor="rgba(197, 155, 39, 0.25)"
          speed={65}
          stretch={0.55}
          magnet={0.22}
          followCursor={0.45}
          duration={0.45}
          direction="alternate"
          dividers={true}
          dimInactive={true}
          align="center"
          showIndex={true}
          showArrow={true}
          imageShape="pill"
          intro={false}
          onItemClick={handleDestinationClick}
        />
      </div>

      {/* Mobile Luxury Editorial List (< 768px) */}
      <div className="md:hidden border-y border-[#C59B27]/25 divide-y divide-[#C59B27]/25">
        {destinationItems.map((item, idx) => (
          <a
            key={`${item.label}-${idx}`}
            href={item.link}
            onClick={(e) => handleDestinationClick(item, idx, e)}
            className="flex items-center justify-between gap-3 px-5 py-4 bg-[#FBF7F0] active:bg-[#F3EBE0] transition-colors"
          >
            <div className="flex items-baseline gap-3 min-w-0 flex-1">
              <span className="text-xs font-medium tracking-[0.16em] text-[#C59B27] tabular-nums shrink-0">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0">
                <p className="font-serif text-xl text-[#7A1620] leading-tight truncate">
                  {item.label}
                </p>
                {item.meta ? (
                  <p className="text-xs text-[#7A1620]/65 truncate mt-0.5">
                    {item.meta}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.image}
                alt={item.label}
                loading="lazy"
                width={80}
                height={44}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallbackApplied) {
                    img.dataset.fallbackApplied = '1';
                    img.src = FALLBACK_DESTINATION_IMAGE;
                  }
                }}
                className="w-20 h-11 rounded-full object-cover border border-[#C59B27]/30 shrink-0"
              />
              <ArrowUpRight
                className="w-4 h-4 text-[#7A1620]/70"
                strokeWidth={1.6}
              />
            </div>
          </a>
        ))}
      </div>

      {/* View All Locations CTA */}
      <div className="mt-10 sm:mt-12 flex justify-center px-5">
        <Link
          href="/venues"
          className="inline-flex items-center justify-center gap-2 bg-[#7A1620] text-[#FBF7F0] hover:bg-[#5E1018] border border-[#C59B27]/40 rounded-full px-7 py-3 text-xs uppercase tracking-[0.16em] font-medium transition-colors shadow-[0_12px_28px_-12px_rgba(122,22,32,0.45)]"
        >
          <span>View All Locations</span>
          <ArrowRight className="w-4 h-4 text-[#F3DF99]" />
        </Link>
      </div>
    </section>
  );
}
