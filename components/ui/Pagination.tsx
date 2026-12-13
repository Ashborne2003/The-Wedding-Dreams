'use client';

import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationProps {
  currentPage: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
  compact?: boolean;
}

function getPageNumbers(
  currentPage: number,
  totalPages: number
): Array<number | 'ellipsis-left' | 'ellipsis-right'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: Array<number | 'ellipsis-left' | 'ellipsis-right'> = [1];

  if (currentPage > 3) {
    pages.push('ellipsis-left');
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  if (currentPage < totalPages - 2) {
    pages.push('ellipsis-right');
  }

  pages.push(totalPages);
  return pages;
}

export function Pagination({
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
  itemLabel = 'Items',
  compact = false,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  const pageNumbers = useMemo(
    () => getPageNumbers(safePage, totalPages),
    [safePage, totalPages]
  );

  if (totalItems === 0) return null;

  const startItem = (safePage - 1) * itemsPerPage + 1;
  const endItem = Math.min(totalItems, safePage * itemsPerPage);

  return (
    <nav
      aria-label={`${itemLabel} pagination`}
      className={
        compact
          ? 'px-4 py-3 border-t border-[#C59B27]/25 bg-[#FBF7F0]/60 flex flex-col sm:flex-row items-center justify-between gap-3'
          : 'mt-12 pt-8 border-t border-[#C59B27]/30 flex flex-col sm:flex-row items-center justify-between gap-4'
      }
    >
      <p className="text-xs sm:text-sm text-[#5C4F47] tabular-nums">
        Showing{' '}
        <span className="font-medium text-[#1E1614]">
          {startItem}–{endItem}
        </span>{' '}
        of <span className="font-medium text-[#1E1614]">{totalItems}</span>{' '}
        {itemLabel}
      </p>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onPageChange(safePage - 1)}
            disabled={safePage <= 1}
            aria-label="Previous page"
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#C59B27]/40 bg-[#FFFDF9] text-xs font-medium text-[#1E1614] hover:border-[#7A1620] hover:text-[#7A1620] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden xs:inline sm:inline">Previous</span>
          </button>

          {pageNumbers.map((entry) => {
            if (typeof entry !== 'number') {
              return (
                <span
                  key={entry}
                  aria-hidden="true"
                  className="px-2 py-2 text-xs text-[#5C4F47] select-none"
                >
                  …
                </span>
              );
            }
            const isActive = entry === safePage;
            return (
              <button
                key={entry}
                type="button"
                onClick={() => onPageChange(entry)}
                aria-label={`Page ${entry}`}
                aria-current={isActive ? 'page' : undefined}
                className={`min-w-[36px] h-9 px-2.5 rounded-xl text-xs font-medium tabular-nums border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0] shadow-sm'
                    : 'bg-[#FFFDF9] border-[#C59B27]/40 text-[#1E1614] hover:border-[#7A1620] hover:text-[#7A1620]'
                }`}
              >
                {entry}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onPageChange(safePage + 1)}
            disabled={safePage >= totalPages}
            aria-label="Next page"
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#C59B27]/40 bg-[#FFFDF9] text-xs font-medium text-[#1E1614] hover:border-[#7A1620] hover:text-[#7A1620] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <span className="hidden xs:inline sm:inline">Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </nav>
  );
}
