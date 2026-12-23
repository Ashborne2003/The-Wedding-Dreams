import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { TWDDataProvider } from '@/context/TWDDataContext';
import { ShortlistProvider } from '@/components/ShortlistProvider';
import { ClientPortalView } from '@/components/views/ClientPortalView';
import { VenueCompareModal } from '@/components/VenueCompareModal';

export const metadata: Metadata = {
  title: 'My Wedding Concierge',
  description:
    'Sign in to manage your saved wedding venues & artisans, chat live with your planner, and review curated proposals.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function MyWeddingPage() {
  return (
    <TWDDataProvider>
      <ShortlistProvider>
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#FBF7F0] flex items-center justify-center text-sm text-[#5C4F47]">
              Loading My Wedding Concierge...
            </div>
          }
        >
          <ClientPortalView />
        </Suspense>
        <VenueCompareModal />
      </ShortlistProvider>
    </TWDDataProvider>
  );
}
