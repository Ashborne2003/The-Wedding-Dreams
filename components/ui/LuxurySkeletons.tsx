'use client';

import React from 'react';

interface SkeletonBarProps {
  className?: string;
}

export function SkeletonBar({ className = '' }: SkeletonBarProps) {
  return (
    <div
      aria-hidden="true"
      className={`bg-[#EFE5D6] animate-pulse motion-reduce:animate-none ${className}`}
    />
  );
}

interface DirectoryCardSkeletonGridProps {
  count?: number;
  variant?: 'venue' | 'vendor';
  aspectClass?: string;
  gridClassName?: string;
}

export function DirectoryCardSkeletonGrid({
  count = 6,
  variant = 'venue',
  aspectClass = 'aspect-[4/3]',
  gridClassName = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8',
}: DirectoryCardSkeletonGridProps) {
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
        <div
          key={`dir-skel-${variant}-${idx}`}
          className="bg-[#FFFDF9] border border-[#C59B27]/30 flex flex-col justify-between overflow-hidden"
        >
          <div>
            {/* Media Frame */}
            <div
              className={`relative ${aspectClass} w-full bg-[#F3EBE0] animate-pulse motion-reduce:animate-none`}
            >
              <div className="absolute top-3.5 right-3.5 w-9 h-9 bg-[#FFFDF9]/80 border border-[#C59B27]/30" />
              <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-3">
                <div className="h-3 w-28 bg-[#FFFDF9]/55" />
                <div className="h-3 w-14 bg-[#FFFDF9]/45" />
              </div>
            </div>

            {/* Editorial Copy Block */}
            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <SkeletonBar className="h-3.5 w-32" />
                <SkeletonBar className="h-3.5 w-10" />
              </div>
              <SkeletonBar className="h-7 w-4/5 bg-[#E8DBC7]" />
              {variant === 'vendor' && <SkeletonBar className="h-3 w-3/5" />}
              <div className="space-y-2 pt-0.5">
                <SkeletonBar className="h-3.5 w-full" />
                <SkeletonBar className="h-3.5 w-5/6" />
              </div>
            </div>
          </div>

          {/* Hairline Price & Action Footer */}
          <div className="px-6 py-4 border-t border-[#C59B27]/25 flex items-center justify-between gap-4">
            <div className="space-y-1.5">
              <SkeletonBar className="h-3 w-24" />
              <SkeletonBar className="h-5 w-28 bg-[#E8DBC7]" />
            </div>
            <SkeletonBar className="h-4 w-16" />
          </div>
        </div>
      ))}
      <span className="sr-only">
        Loading {variant === 'venue' ? 'venues' : 'vendors'} from cloud
        directory...
      </span>
    </div>
  );
}

interface FeaturedVenueTrackSkeletonProps {
  count?: number;
  mobile?: boolean;
}

export function FeaturedVenueTrackSkeleton({
  count = 4,
  mobile = false,
}: FeaturedVenueTrackSkeletonProps) {
  return (
    <>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={`feat-venue-skel-${mobile ? 'm' : 'd'}-${idx}`}
          aria-hidden="true"
          className={`shrink-0 bg-[#FFFDF9] border border-[#C59B27]/30 flex flex-col justify-between overflow-hidden ${
            mobile
              ? 'w-[84vw] max-w-[360px] snap-start'
              : 'w-[370px] lg:w-[410px]'
          }`}
        >
          <div>
            <div className="relative aspect-[4/3] w-full bg-[#F3EBE0] animate-pulse motion-reduce:animate-none">
              <div className="absolute top-3.5 right-3.5 w-9 h-9 bg-[#FFFDF9]/80 border border-[#C59B27]/30" />
            </div>
            <div className="p-5 sm:p-6 space-y-2.5">
              <div className="flex items-center justify-between">
                <SkeletonBar className="h-3 w-28" />
                <SkeletonBar className="h-3 w-10" />
              </div>
              <SkeletonBar className="h-7 w-3/4 bg-[#E8DBC7]" />
              <SkeletonBar className="h-3.5 w-full" />
              <SkeletonBar className="h-3.5 w-4/5" />
            </div>
          </div>
          <div className="px-5 sm:px-6 py-4 border-t border-[#C59B27]/25 flex items-center justify-between gap-4">
            <div className="space-y-1.5">
              <SkeletonBar className="h-3 w-24" />
              <SkeletonBar className="h-5 w-28 bg-[#E8DBC7]" />
            </div>
            <SkeletonBar className="h-4 w-14" />
          </div>
        </div>
      ))}
    </>
  );
}

interface RealWeddingSpreadSkeletonListProps {
  count?: number;
}

export function RealWeddingSpreadSkeletonList({
  count = 3,
}: RealWeddingSpreadSkeletonListProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading real wedding monographs"
      className="space-y-20 lg:space-y-28"
    >
      {Array.from({ length: count }).map((_, idx) => {
        const isReversed = idx % 2 === 1;
        return (
          <div
            key={`rw-spread-skel-${idx}`}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center pb-20 border-b border-[#C59B27]/30 last:border-b-0 last:pb-0"
          >
            <div className={`lg:col-span-7 ${isReversed ? 'lg:order-2' : ''}`}>
              <div className="w-full aspect-[16/10] border border-[#C59B27]/35 bg-[#F3EBE0] p-2.5">
                <div className="w-full h-full bg-[#E8DBC7]/85 animate-pulse motion-reduce:animate-none" />
              </div>
            </div>

            <div
              className={`lg:col-span-5 space-y-5 ${
                isReversed ? 'lg:order-1' : ''
              }`}
            >
              <SkeletonBar className="h-3.5 w-52" />
              <SkeletonBar className="h-10 w-4/5 bg-[#E8DBC7]" />
              <SkeletonBar className="h-6 w-2/3" />
              <div className="space-y-2.5">
                <SkeletonBar className="h-3.5 w-full" />
                <SkeletonBar className="h-3.5 w-11/12" />
                <SkeletonBar className="h-3.5 w-3/4" />
              </div>
              <div className="pt-3 border-t border-[#C59B27]/25 space-y-2">
                <SkeletonBar className="h-3 w-48" />
                <SkeletonBar className="h-3 w-56" />
              </div>
              <SkeletonBar className="h-10 w-44 bg-[#E8DBC7]" />
            </div>
          </div>
        );
      })}
      <span className="sr-only">Loading real wedding stories...</span>
    </div>
  );
}

interface CareersOpeningSkeletonGridProps {
  count?: number;
}

export function CareersOpeningSkeletonGrid({
  count = 4,
}: CareersOpeningSkeletonGridProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading open atelier positions"
      className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-7"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={`careers-skel-${idx}`}
          className="bg-[#FFFDF9] border border-[#C59B27]/35 p-6 sm:p-8 flex flex-col justify-between gap-6"
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#C59B27]/25">
              <SkeletonBar className="h-3.5 w-32" />
              <SkeletonBar className="h-6 w-24" />
            </div>
            <div className="space-y-3">
              <SkeletonBar className="h-8 w-3/4 bg-[#E8DBC7]" />
              <div className="flex flex-wrap items-center gap-4">
                <SkeletonBar className="h-3.5 w-36" />
                <SkeletonBar className="h-3.5 w-28" />
              </div>
            </div>
            <div className="space-y-2">
              <SkeletonBar className="h-3.5 w-full" />
              <SkeletonBar className="h-3.5 w-5/6" />
            </div>
            <div className="space-y-2 pt-1">
              <SkeletonBar className="h-3 w-36" />
              <SkeletonBar className="h-3 w-11/12" />
              <SkeletonBar className="h-3 w-4/5" />
            </div>
          </div>

          <div className="pt-5 border-t border-[#C59B27]/25 flex items-center justify-between gap-3">
            <SkeletonBar className="h-3.5 w-36" />
            <SkeletonBar className="h-10 w-32 bg-[#E8DBC7]" />
          </div>
        </div>
      ))}
      <span className="sr-only">Loading open job positions...</span>
    </div>
  );
}

export interface AdminTableColumnSpec {
  label: string;
  align?: 'left' | 'right';
}

interface AdminTableSkeletonProps {
  columns: AdminTableColumnSpec[];
  rows?: number;
  hasThumbnail?: boolean;
  minWidthClass?: string;
  headerRowClassName?: string;
  label?: string;
}

const ROW_WIDTH_PRESETS = [
  ['w-36', 'w-28', 'w-24', 'w-20', 'w-16'],
  ['w-44', 'w-24', 'w-28', 'w-16', 'w-20'],
  ['w-32', 'w-32', 'w-20', 'w-24', 'w-14'],
  ['w-40', 'w-24', 'w-24', 'w-20', 'w-16'],
  ['w-36', 'w-28', 'w-28', 'w-16', 'w-20'],
  ['w-44', 'w-20', 'w-24', 'w-24', 'w-16'],
];

export function AdminTableSkeleton({
  columns,
  rows = 6,
  hasThumbnail = false,
  minWidthClass = '',
  headerRowClassName = 'bg-[#F3EBE0] border-b border-[#C59B27]/30 text-[#1E1614]',
  label = 'Loading table records',
}: AdminTableSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="overflow-x-auto bg-[#FFFDF9] border border-[#C59B27]/35"
    >
      <table className={`w-full text-left text-xs border-collapse ${minWidthClass}`}>
        <thead>
          <tr className={headerRowClassName}>
            {columns.map((col) => (
              <th
                key={col.label}
                className={`py-3.5 px-4 font-semibold ${
                  col.align === 'right' ? 'text-right' : ''
                }`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#C59B27]/20">
          {Array.from({ length: rows }).map((_, rIdx) => {
            const widths = ROW_WIDTH_PRESETS[rIdx % ROW_WIDTH_PRESETS.length];
            return (
              <tr key={`tbl-skel-row-${rIdx}`}>
                {columns.map((col, cIdx) => {
                  const isFirst = cIdx === 0;
                  const isLast = cIdx === columns.length - 1;

                  if (isFirst) {
                    return (
                      <td key={`${rIdx}-${col.label}`} className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          {hasThumbnail && (
                            <SkeletonBar className="w-12 h-9 shrink-0 bg-[#E8DBC7] border border-[#C59B27]/25" />
                          )}
                          <div className="space-y-1.5 flex-1">
                            <SkeletonBar
                              className={`h-3.5 ${widths[0]} bg-[#E8DBC7]`}
                            />
                            <SkeletonBar className="h-2.5 w-28" />
                          </div>
                        </div>
                      </td>
                    );
                  }

                  if (isLast && col.align === 'right') {
                    return (
                      <td
                        key={`${rIdx}-${col.label}`}
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <SkeletonBar className="h-7 w-16" />
                          <SkeletonBar className="h-7 w-14" />
                          {hasThumbnail && <SkeletonBar className="h-7 w-7" />}
                        </div>
                      </td>
                    );
                  }

                  return (
                    <td key={`${rIdx}-${col.label}`} className="py-3.5 px-4">
                      <div className="space-y-1.5">
                        <SkeletonBar
                          className={`h-3.5 ${widths[cIdx % widths.length]}`}
                        />
                        {cIdx === 1 && <SkeletonBar className="h-2.5 w-32" />}
                      </div>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <span className="sr-only">{label}...</span>
    </div>
  );
}

interface AdminKanbanSkeletonProps {
  stages: readonly string[];
}

export function AdminKanbanSkeleton({ stages }: AdminKanbanSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading CRM pipeline board"
      className="overflow-x-auto pb-3"
    >
      <div className="flex gap-4 min-w-max">
        {stages.map((stage, sIdx) => (
          <div
            key={`kanban-skel-${stage}`}
            className="w-[290px] sm:w-[305px] shrink-0 bg-[#F3EBE0]/65 border border-[#C59B27]/35 flex flex-col"
          >
            <div className="p-3.5 border-b border-[#C59B27]/30 bg-[#FFFDF9] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-serif text-lg text-[#1E1614] font-medium">
                  {stage}
                </span>
                <SkeletonBar className="h-5 w-7" />
              </div>
              <SkeletonBar className="h-3 w-32" />
            </div>

            <div className="p-3 space-y-3">
              {Array.from({ length: sIdx % 2 === 0 ? 2 : 1 }).map((_, cIdx) => (
                <div
                  key={`kanban-card-${stage}-${cIdx}`}
                  className="bg-[#FFFDF9] border border-[#C59B27]/30 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <SkeletonBar className="h-4 w-36 bg-[#E8DBC7]" />
                    <SkeletonBar className="h-3.5 w-14" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <SkeletonBar className="h-4 w-20" />
                    <SkeletonBar className="h-4 w-16" />
                  </div>
                  <SkeletonBar className="h-3 w-44" />
                  <SkeletonBar className="h-3 w-32" />
                  <div className="pt-2 border-t border-[#C59B27]/20 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <SkeletonBar className="h-6 w-6" />
                      <SkeletonBar className="h-6 w-6" />
                    </div>
                    <SkeletonBar className="h-6 w-24" />
                    <SkeletonBar className="h-4 w-10" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">Loading CRM pipeline board...</span>
    </div>
  );
}

interface AdminCardGridSkeletonProps {
  count?: number;
  colsClass?: string;
  variant?: 'monograph' | 'testimonial' | 'partner' | 'job' | 'media' | 'team';
  label?: string;
}

export function AdminCardGridSkeleton({
  count = 4,
  colsClass = 'grid-cols-1 md:grid-cols-2 gap-6',
  variant = 'monograph',
  label = 'Loading CMS records',
}: AdminCardGridSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={`grid ${colsClass}`}
    >
      {Array.from({ length: count }).map((_, idx) => {
        if (variant === 'testimonial') {
          return (
            <div
              key={`admin-card-skel-test-${idx}`}
              className="bg-[#FFFDF9] border border-[#C59B27]/35 flex flex-col justify-between"
            >
              <div className="p-5 space-y-4">
                <div className="flex items-start gap-3.5">
                  <SkeletonBar className="w-14 h-14 shrink-0 bg-[#E8DBC7]" />
                  <div className="flex-1 space-y-2">
                    <SkeletonBar className="h-3.5 w-24" />
                    <SkeletonBar className="h-5 w-40 bg-[#E8DBC7]" />
                    <SkeletonBar className="h-3 w-28" />
                  </div>
                </div>
                <SkeletonBar className="h-3 w-44" />
                <div className="space-y-2">
                  <SkeletonBar className="h-3.5 w-full" />
                  <SkeletonBar className="h-3.5 w-11/12" />
                  <SkeletonBar className="h-3.5 w-4/5" />
                </div>
              </div>
              <div className="px-5 py-3.5 border-t border-[#C59B27]/25 bg-[#FBF7F0]/70 flex items-center justify-between">
                <SkeletonBar className="h-4 w-20" />
                <SkeletonBar className="h-4 w-14" />
              </div>
            </div>
          );
        }

        if (variant === 'partner') {
          return (
            <div
              key={`admin-card-skel-partner-${idx}`}
              className="bg-[#FFFDF9] border border-[#C59B27]/35 flex flex-col justify-between"
            >
              <div className="p-5 space-y-4">
                <div className="flex items-start gap-4">
                  <SkeletonBar className="w-24 h-20 shrink-0 bg-[#E8DBC7]" />
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <SkeletonBar className="h-4 w-16" />
                      <SkeletonBar className="h-4 w-24" />
                    </div>
                    <SkeletonBar className="h-6 w-3/4 bg-[#E8DBC7]" />
                    <SkeletonBar className="h-3.5 w-1/2" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <SkeletonBar className="h-3 w-full" />
                  <SkeletonBar className="h-3 w-4/5" />
                </div>
                <div className="grid grid-cols-3 gap-3 pt-3 border-t border-[#C59B27]/20">
                  <SkeletonBar className="h-7 w-full" />
                  <SkeletonBar className="h-7 w-full" />
                  <SkeletonBar className="h-7 w-full" />
                </div>
              </div>
              <div className="px-5 py-3.5 border-t border-[#C59B27]/25 bg-[#FBF7F0]/75 flex items-center justify-between">
                <SkeletonBar className="h-8 w-40" />
                <div className="flex items-center gap-2">
                  <SkeletonBar className="h-8 w-28 bg-[#E8DBC7]" />
                  <SkeletonBar className="h-8 w-8" />
                </div>
              </div>
            </div>
          );
        }

        if (variant === 'job') {
          return (
            <div
              key={`admin-card-skel-job-${idx}`}
              className="bg-[#FFFDF9] border border-[#C59B27]/35 p-5 sm:p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <SkeletonBar className="h-3 w-28" />
                    <SkeletonBar className="h-7 w-3/4 bg-[#E8DBC7]" />
                  </div>
                  <SkeletonBar className="h-7 w-18 shrink-0" />
                </div>
                <div className="flex items-center gap-3">
                  <SkeletonBar className="h-3.5 w-32" />
                  <SkeletonBar className="h-3.5 w-20" />
                  <SkeletonBar className="h-3.5 w-20" />
                </div>
                <div className="space-y-1.5">
                  <SkeletonBar className="h-3 w-full" />
                  <SkeletonBar className="h-3 w-5/6" />
                </div>
              </div>
              <div className="pt-4 border-t border-[#C59B27]/25 flex items-center justify-between gap-3">
                <SkeletonBar className="h-4 w-24" />
                <div className="flex items-center gap-2">
                  <SkeletonBar className="h-7 w-16" />
                  <SkeletonBar className="h-7 w-16" />
                </div>
              </div>
            </div>
          );
        }

        if (variant === 'team') {
          return (
            <div
              key={`admin-card-skel-team-${idx}`}
              className="bg-[#FBF7F0] border border-[#C59B27]/35 overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/4.2] bg-[#EFE5D6] animate-pulse motion-reduce:animate-none border-b border-[#C59B27]/25" />
                <div className="p-4 space-y-2">
                  <SkeletonBar className="h-3 w-24" />
                  <SkeletonBar className="h-6 w-3/4 bg-[#E8DBC7]" />
                  <SkeletonBar className="h-3 w-full" />
                  <SkeletonBar className="h-3 w-4/5" />
                </div>
              </div>
              <div className="px-4 py-3 border-t border-[#C59B27]/25 bg-[#FFFDF9] flex items-center justify-between">
                <SkeletonBar className="h-4 w-14" />
                <SkeletonBar className="h-4 w-16" />
              </div>
            </div>
          );
        }

        // Default: monograph & media cards
        return (
          <div
            key={`admin-card-skel-media-${idx}`}
            className="bg-[#FFFDF9] border border-[#C59B27]/35 overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[16/10] bg-[#EFE5D6] animate-pulse motion-reduce:animate-none border-b border-[#C59B27]/25" />
              <div className="p-5 space-y-2.5">
                <SkeletonBar className="h-3 w-36" />
                <SkeletonBar className="h-7 w-3/4 bg-[#E8DBC7]" />
                <SkeletonBar className="h-3.5 w-full" />
                <SkeletonBar className="h-3.5 w-5/6" />
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-[#C59B27]/25 bg-[#FBF7F0]/60 flex items-center justify-between gap-3">
              <SkeletonBar className="h-3.5 w-28" />
              <div className="flex items-center gap-2">
                <SkeletonBar className="h-7 w-16" />
                <SkeletonBar className="h-7 w-8" />
              </div>
            </div>
          </div>
        );
      })}
      <span className="sr-only">{label}...</span>
    </div>
  );
}

interface AdminListRowsSkeletonProps {
  rows?: number;
  compact?: boolean;
  label?: string;
}

export function AdminListRowsSkeleton({
  rows = 5,
  compact = false,
  label = 'Loading records',
}: AdminListRowsSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={
        compact
          ? 'divide-y divide-[#C59B27]/20'
          : 'bg-[#FFFDF9] border border-[#C59B27]/40 divide-y divide-[#C59B27]/25'
      }
    >
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={`list-row-skel-${idx}`}
          className={`${
            compact ? 'py-3.5' : 'p-4 sm:p-5'
          } flex flex-col lg:flex-row lg:items-center justify-between gap-3`}
        >
          <div className="space-y-2 min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <SkeletonBar className="h-5 w-44 bg-[#E8DBC7]" />
              <SkeletonBar className="h-4 w-20" />
            </div>
            <SkeletonBar className="h-3.5 w-60 max-w-full" />
            {!compact && <SkeletonBar className="h-3 w-72 max-w-full" />}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <SkeletonBar className="h-8 w-20" />
            {!compact && <SkeletonBar className="h-8 w-24" />}
            <SkeletonBar className="h-8 w-16 bg-[#E8DBC7]" />
          </div>
        </div>
      ))}
      <span className="sr-only">{label}...</span>
    </div>
  );
}

export function AdminDashboardKpiSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading executive studio metrics"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5"
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={`kpi-skel-${idx}`}
          className="bg-[#FFFDF9] border border-[#C59B27]/35 p-6 flex flex-col justify-between gap-5"
        >
          <div className="flex items-center justify-between gap-3">
            <SkeletonBar className="h-3.5 w-36" />
            <SkeletonBar className="h-4 w-4" />
          </div>
          <div className="space-y-2">
            <SkeletonBar className="h-9 w-24 bg-[#E8DBC7]" />
            <SkeletonBar className="h-3 w-44" />
          </div>
        </div>
      ))}
      <span className="sr-only">Syncing studio metrics from Supabase...</span>
    </div>
  );
}
