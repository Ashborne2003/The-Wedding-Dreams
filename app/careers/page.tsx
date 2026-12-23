import type { Metadata } from 'next';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'Careers & Hiring',
  description:
    'Join The Wedding Dreams® Atelier — explore open roles in luxury wedding production, scenography design, client hospitality, and sales.',
  alternates: { canonical: '/careers' },
  openGraph: {
    title: 'Careers & Hiring | The Wedding Dreams®',
    description:
      'Build iconic Indian destination weddings with our Delhi Cantt creative production atelier.',
    url: '/careers',
    images: [{ url: '/images/hero-destination-palace.jpg', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Careers & Hiring | The Wedding Dreams®',
    description:
      'Build iconic Indian destination weddings with our Delhi Cantt creative production atelier.',
    images: ['/images/hero-destination-palace.jpg'],
  },
};

export default function CareersPage() {
  return <AppShell initialView="careers" />;
}
