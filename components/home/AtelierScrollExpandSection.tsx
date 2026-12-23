'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ScrollExpand } from '@/components/ScrollExpand';
import { useTWDData } from '@/context/TWDDataContext';
import { DEFAULT_ATELIER_SHOWCASE } from '@/lib/twd-seed';
import { optimizeCloudinaryVideoUrl } from '@/lib/utils';

export function AtelierScrollExpandSection() {
  const { data } = useTWDData();
  const cfg = data.siteContent.atelierShowcase;

  const mediaType = cfg?.mediaType || DEFAULT_ATELIER_SHOWCASE.mediaType;
  const rawMediaUrl =
    cfg?.mediaUrl?.trim() || DEFAULT_ATELIER_SHOWCASE.mediaUrl;
  const effectiveSrc =
    mediaType === 'video'
      ? optimizeCloudinaryVideoUrl(rawMediaUrl, { quality: 'good' })
      : rawMediaUrl;
  const posterUrl =
    cfg?.posterUrl?.trim() || DEFAULT_ATELIER_SHOWCASE.posterUrl;
  const initialTitle =
    cfg?.initialTitle?.trim() || DEFAULT_ATELIER_SHOWCASE.initialTitle;
  const overlayHeading =
    cfg?.overlayHeading?.trim() || DEFAULT_ATELIER_SHOWCASE.overlayHeading;
  const overlayDescription =
    cfg?.overlayDescription?.trim() ||
    DEFAULT_ATELIER_SHOWCASE.overlayDescription;

  return (
    <section
      aria-label="The Atelier Experience — Four Decades of Heritage"
      className="relative bg-[#FBF7F0]"
    >
      <ScrollExpand
        useWindowScroll={true}
        src={effectiveSrc}
        mediaType={mediaType}
        poster={posterUrl}
        alt="The Wedding Dreams® Royal Palace Celebration"
        title={initialTitle}
        scrollHint="Scroll to step inside"
        startWidth={48}
        startHeight={60}
        startRadius={24}
        endRadius={0}
        mediaZoom={1.25}
        scrollDistance={1.1}
        holdDistance={0.25}
        smoothing={0.1}
        overlayScrim={0}
      >
        <div className="bg-[#1A0D0E]/55 backdrop-blur-md border border-[#C59B27]/35 rounded-3xl px-5 py-6 sm:px-10 sm:py-9 max-w-2xl mx-auto shadow-2xl text-center space-y-4 sm:space-y-5">
          <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#C59B27] font-medium">
            THE WEDDING DREAMS® ATELIER
          </p>
          <h3 className="font-serif text-2xl sm:text-4xl md:text-5xl font-normal text-[#FBF7F0] leading-[1.1] drop-shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
            {overlayHeading}
          </h3>
          <p className="text-xs sm:text-sm md:text-base text-[#FBF7F0]/85 max-w-xl mx-auto leading-relaxed">
            {overlayDescription}
          </p>
          <div className="pt-1">
            <Link
              href="/real-weddings"
              className="inline-flex items-center gap-2.5 rounded-full bg-[#7A1620] hover:bg-[#5F1018] border border-[#C59B27]/65 text-[#FBF7F0] px-6 py-3 sm:px-7 sm:py-3.5 text-xs uppercase tracking-[0.16em] font-medium transition-colors shadow-[0_14px_34px_-12px_rgba(16,4,6,0.6)]"
            >
              <span>Explore Real Weddings</span>
              <ArrowRight className="w-4 h-4 text-[#F3DF99]" />
            </Link>
          </div>
        </div>
      </ScrollExpand>
    </section>
  );
}
