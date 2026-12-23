import type { Metadata } from 'next';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'Contact Our Wedding Concierge',
  description:
    'Begin your wedding conversation with The Wedding Dreams® by Varun Rathor at Delhi Cantt, New Delhi. Private consultations for Delhi NCR, Udaipur, Jaipur & Goa.',
  alternates: { canonical: '/contact' },
  openGraph: {
    title: 'Contact Our Wedding Concierge | The Wedding Dreams®',
    description:
      'Schedule a private wedding planning consultation with our Delhi Cantt atelier concierge.',
    url: '/contact',
    images: [{ url: '/images/hero-destination-palace.jpg', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact Our Wedding Concierge | The Wedding Dreams®',
    description:
      'Schedule a private wedding planning consultation with our Delhi Cantt atelier concierge.',
    images: ['/images/hero-destination-palace.jpg'],
  },
};

export default function ContactPage() {
  return <AppShell initialView="contact" />;
}
