import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { TWDDataProvider } from '@/context/TWDDataContext';
import { ShortlistProvider } from '@/components/ShortlistProvider';
import { ShortlistPageView } from '@/components/views/ShortlistPageView';
import { VenueCompareModal } from '@/components/VenueCompareModal';

export const metadata: Metadata = {
  title: 'Wedding Shortlist | The Wedding Dreams®',
  description:
    'Review, compare, and share your curated shortlist of luxury Indian wedding venues and artisans with family and planners.',
};

export default function ShortlistPage() {
  return (
    <TWDDataProvider>
      <ShortlistProvider>
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#FBF7F0] flex items-center justify-center text-sm text-[#5C4F47]">
              Loading wedding shortlist...
            </div>
          }
        >
          <ShortlistPageView />
        </Suspense>
        <VenueCompareModal />
      </ShortlistProvider>
    </TWDDataProvider>
  );
}
