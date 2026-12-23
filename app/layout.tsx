import type { Metadata } from 'next';
import {
  Cormorant_Garamond,
  Great_Vibes,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import './globals.css';
import SmoothScroll from '../components/SmoothScroll';
import { SeoJsonLd } from '../components/SeoJsonLd';

const cormorantGaramond = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jakarta',
  display: 'swap',
});

const greatVibes = Great_Vibes({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-signature',
  display: 'swap',
});

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://theweddingdreams.co.in'
).replace(/\/$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'The Wedding Dreams® — A Complete Event Solution',
    template: '%s | The Wedding Dreams®',
  },
  description:
    'A complete event solution — Luxury Indian wedding planning, heritage venues across Delhi NCR, Udaipur, Jaipur & Goa, bespoke ambience design, and curated wedding artisans.',
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: [{ url: '/images/elephant-logo.png', type: 'image/png' }],
    shortcut: '/images/elephant-logo.png',
    apple: '/images/elephant-logo.png',
  },
  openGraph: {
    title: 'The Wedding Dreams® by Varun Rathor — A Complete Event Solution',
    description:
      'Born from Dhami Tent House (est. 1982). Luxury Indian destination weddings, bespoke ambience design, curated heritage venues, and turnkey celebration execution.',
    url: SITE_URL,
    siteName: 'The Wedding Dreams®',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: '/images/hero-destination-palace.jpg',
        width: 1200,
        height: 630,
        alt: 'The Wedding Dreams® — Luxury Indian Wedding Planners',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'The Wedding Dreams® by Varun Rathor — A Complete Event Solution',
    description:
      'Born from Dhami Tent House (est. 1982). Luxury Indian destination weddings, bespoke ambience design, curated heritage venues, and turnkey celebration execution.',
    images: ['/images/hero-destination-palace.jpg'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${cormorantGaramond.variable} ${plusJakartaSans.variable} ${greatVibes.variable}`}
    >
      <head>
        <link
          rel="preconnect"
          href="https://res.cloudinary.com"
          crossOrigin="anonymous"
        />
        <link
          rel="preconnect"
          href="https://irawhxxyttwlbfhljbmo.supabase.co"
          crossOrigin="anonymous"
        />
      </head>
      <body
        className="bg-[#FBF7F0] text-[#1E1614] font-sans antialiased selection:bg-[#9E1B24] selection:text-[#FBF7F0] overflow-x-clip"
        suppressHydrationWarning
      >
        <SeoJsonLd />
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
