'use client';

import React from 'react';

interface CardSkeletonProps {
  variant?: 'venue' | 'vendor';
  aspectClass?: string;
}

export function CardSkeleton({
  variant = 'venue',
  aspectClass = 'aspect-[4/3]',
}: CardSkeletonProps) {
  return (
    <div className="bg-[#FFFDF9] border border-[#C59B27]/30 rounded-2xl flex flex-col justify-between overflow-hidden">
      <div>
        {/* Royal Ivory Shimmer Image Frame */}
        <div className={`relative ${aspectClass} w-full twd-ivory-shimmer`}>
          <div className="absolute top-3.5 right-3.5 w-9 h-9 rounded-xl bg-[#FFFDF9]/80 border border-[#C59B27]/25" />
          <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-3">
            <div className="h-3 w-28 rounded-full bg-[#FFFDF9]/70" />
            <div className="h-3 w-14 rounded-full bg-[#FFFDF9]/55" />
          </div>
        </div>

        {/* Editorial Copy Block */}
        <div className="p-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="h-3 w-32 rounded-full twd-ivory-shimmer" />
            <div className="h-3 w-10 rounded-full twd-ivory-shimmer" />
          </div>
          <div className="h-7 w-4/5 rounded-lg twd-ivory-shimmer" />
          {variant === 'vendor' && (
            <div className="h-3 w-3/5 rounded-full twd-ivory-shimmer" />
          )}
          <div className="space-y-2 pt-0.5">
            <div className="h-3.5 w-full rounded-full twd-ivory-shimmer" />
            <div className="h-3.5 w-5/6 rounded-full twd-ivory-shimmer" />
          </div>
        </div>
      </div>

      {/* Hairline Price & Action Footer */}
      <div className="px-6 py-4 border-t border-[#C59B27]/25 flex items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="h-3 w-24 rounded-full twd-ivory-shimmer" />
          <div className="h-5 w-28 rounded-md twd-ivory-shimmer" />
        </div>
        <div className="h-4 w-20 rounded-full twd-ivory-shimmer" />
      </div>
    </div>
  );
}

interface CardSkeletonGridProps {
  count?: number;
  variant?: 'venue' | 'vendor';
  aspectClass?: string;
  gridClassName?: string;
}

export function CardSkeletonGrid({
  count = 6,
  variant = 'venue',
  aspectClass = 'aspect-[4/3]',
  gridClassName = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8',
}: CardSkeletonGridProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={
        variant === 'venue'
          ? 'Loading luxury wedding venues'
          : 'Loading curated wedding vendors'
      }
      className={gridClassName}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <CardSkeleton
          key={`card-skel-${variant}-${idx}`}
          variant={variant}
          aspectClass={aspectClass}
        />
      ))}
      <span className="sr-only">
        Loading {variant === 'venue' ? 'venues' : 'vendors'}...
      </span>
    </div>
  );
}
