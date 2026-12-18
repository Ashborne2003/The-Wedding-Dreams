'use client';

import React from 'react';

export function DetailSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading listing details"
      className="w-full max-w-5xl bg-[#FBF7F0] border border-[#C59B27]/45 rounded-2xl overflow-hidden"
    >
      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Media Stage Skeleton */}
        <div className="md:col-span-5 aspect-[4/3] md:min-h-[520px] twd-ivory-shimmer" />

        {/* Editorial Details Skeleton */}
        <div className="md:col-span-7 p-6 sm:p-9 space-y-5">
          <div className="space-y-2.5">
            <div className="h-3 w-40 rounded-full twd-ivory-shimmer" />
            <div className="h-9 w-3/4 rounded-lg twd-ivory-shimmer" />
            <div className="flex flex-wrap gap-3 pt-1">
              <div className="h-3.5 w-28 rounded-full twd-ivory-shimmer" />
              <div className="h-3.5 w-24 rounded-full twd-ivory-shimmer" />
              <div className="h-3.5 w-20 rounded-full twd-ivory-shimmer" />
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <div className="h-3.5 w-full rounded-full twd-ivory-shimmer" />
            <div className="h-3.5 w-11/12 rounded-full twd-ivory-shimmer" />
            <div className="h-3.5 w-4/5 rounded-full twd-ivory-shimmer" />
          </div>

          <div className="pt-4 border-t border-[#C59B27]/25 space-y-3">
            <div className="h-3.5 w-36 rounded-full twd-ivory-shimmer" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="h-4 w-4/5 rounded-full twd-ivory-shimmer" />
              <div className="h-4 w-3/4 rounded-full twd-ivory-shimmer" />
              <div className="h-4 w-5/6 rounded-full twd-ivory-shimmer" />
              <div className="h-4 w-2/3 rounded-full twd-ivory-shimmer" />
            </div>
          </div>

          <div className="pt-4 border-t border-[#C59B27]/25 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="h-10 rounded-xl twd-ivory-shimmer" />
              <div className="h-10 rounded-xl twd-ivory-shimmer" />
            </div>
            <div className="h-10 rounded-xl twd-ivory-shimmer" />
          </div>
        </div>
      </div>
      <span className="sr-only">Loading details...</span>
    </div>
  );
}
