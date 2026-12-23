import React from 'react';
import type { Metadata } from 'next';
import { PublicDigitalInviteView } from '@/components/views/PublicDigitalInviteView';

export const metadata: Metadata = {
  title: 'Digital Wedding Invitation | The Wedding Dreams®',
  description:
    'Personalized royal wedding invitation and RSVP curated by The Wedding Dreams®.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function PublicInvitePage({
  params,
}: {
  params: Promise<{ slug: string; token: string }>;
}) {
  const { slug, token } = await params;
  return <PublicDigitalInviteView slug={slug} token={token} />;
}
