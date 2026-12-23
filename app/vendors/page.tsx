import type { Metadata } from 'next';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'Curated Wedding Vendors & Master Artisans',
  description:
    'Connect with vetted luxury wedding photographers, bridal makeup artists, choreographers, catering houses, and entertainment acts across India.',
  alternates: { canonical: '/vendors' },
  openGraph: {
    title: 'Curated Wedding Vendors & Master Artisans | The Wedding Dreams®',
    description:
      'Handpicked photographers, stylists, caterers, and performers for unforgettable luxury celebrations.',
    url: '/vendors',
    images: [{ url: '/images/hero-destination-palace.jpg', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Curated Wedding Vendors & Master Artisans | The Wedding Dreams®',
    description:
      'Handpicked photographers, stylists, caterers, and performers for unforgettable luxury celebrations.',
    images: ['/images/hero-destination-palace.jpg'],
  },
};

export default function VendorsPage() {
  return <AppShell initialView="vendors" />;
}
