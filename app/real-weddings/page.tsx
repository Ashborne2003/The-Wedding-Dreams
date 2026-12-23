import type { Metadata } from 'next';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'Real Weddings & Celebration Stories',
  description:
    'Step inside royal destination weddings, bespoke floral mandaps, and intimate soirées designed by The Wedding Dreams® by Varun Rathor.',
  alternates: { canonical: '/real-weddings' },
  openGraph: {
    title: 'Real Weddings & Celebration Stories | The Wedding Dreams®',
    description:
      'Explore signature Indian destination weddings and architectural scenography crafted by our atelier.',
    url: '/real-weddings',
    images: [{ url: '/images/hero-destination-palace.jpg', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Real Weddings & Celebration Stories | The Wedding Dreams®',
    description:
      'Explore signature Indian destination weddings and architectural scenography crafted by our atelier.',
    images: ['/images/hero-destination-palace.jpg'],
  },
};

export default function RealWeddingsPage() {
  return <AppShell initialView="real-wedding" />;
}
