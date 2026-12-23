import type { Metadata } from 'next';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'Luxury Wedding Venues & Heritage Palaces',
  description:
    'Explore curated wedding venues across Delhi NCR, Udaipur, Jaipur, Goa, Dehradun & Nainital — from heritage palace buyouts to Chattarpur luxury farmhouses.',
  alternates: { canonical: '/venues' },
  openGraph: {
    title: 'Luxury Wedding Venues & Heritage Palaces | The Wedding Dreams®',
    description:
      'Curated palace buyouts, five-star ballrooms, and destination wedding estates across India.',
    url: '/venues',
    images: [{ url: '/images/hero-destination-palace.jpg', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Luxury Wedding Venues & Heritage Palaces | The Wedding Dreams®',
    description:
      'Curated palace buyouts, five-star ballrooms, and destination wedding estates across India.',
    images: ['/images/hero-destination-palace.jpg'],
  },
};

export default function VenuesPage() {
  return <AppShell initialView="venues" />;
}
