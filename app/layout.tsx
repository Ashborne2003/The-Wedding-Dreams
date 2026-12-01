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
    'A complete event solution — Luxury Indian wedding planning, heritage venues across Delhi NCR, Udaipur, Dehradun & Nainital, bespoke ambience design, and curated wedding artisans.',
  icons: {
    icon: [{ url: '/favicon.png', type: 'image/png' }],
    shortcut: '/favicon.png',
    apple: '/favicon.png',
  },
  openGraph: {
    title: 'The Wedding Dreams — A Complete Event Solution',
    description:
      'Born from Dhami Tent House (est. 1982). Luxury Indian destination weddings, bespoke ambience design, curated heritage venues, and turnkey celebration execution.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'The Wedding Dreams — A Complete Event Solution',
    description:
      'Born from Dhami Tent House (est. 1982). Luxury Indian destination weddings, bespoke ambience design, curated heritage venues, and turnkey celebration execution.',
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
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
