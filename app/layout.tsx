import type { Metadata } from 'next';
import {
  Cormorant_Garamond,
  Great_Vibes,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import './globals.css';
import SmoothScroll from '../components/SmoothScroll';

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

export const metadata: Metadata = {
  title: 'The Wedding Dreams — A Complete Event Solution',
  description:
    'A complete event solution — Luxury Indian wedding planning, heritage venues across Delhi NCR, Rajasthan & Uttarakhand, architectural scenography, and curated wedding artisans.',
  openGraph: {
    title: 'The Wedding Dreams — A Complete Event Solution',
    description:
      'Dream, plan aur celebrate. Luxury Indian destination weddings, architectural mandaps, curated heritage venues, and bespoke wedding artisans.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'The Wedding Dreams — A Complete Event Solution',
    description:
      'Dream, plan aur celebrate. Luxury Indian destination weddings, architectural mandaps, curated heritage venues, and bespoke wedding artisans.',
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
      <body
        className="bg-[#FBF7F0] text-[#1E1614] font-sans antialiased selection:bg-[#9E1B24] selection:text-[#FBF7F0] overflow-x-clip"
        suppressHydrationWarning
      >
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
