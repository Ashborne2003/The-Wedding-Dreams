import React from 'react';
import type { Metadata } from 'next';
import { FamilyPreviewView } from '@/components/views/FamilyPreviewView';

export const metadata: Metadata = {
  title: 'Family Wedding Preview | The Wedding Dreams®',
  description:
    'Read-only family wedding preview powered by The Wedding Dreams® Atelier.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function FamilyViewPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <FamilyPreviewView token={token} />;
}
