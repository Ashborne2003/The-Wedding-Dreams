'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Clock,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Youtube,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { useLuxuryScrollAnimations } from '@/lib/gsap-animations';
import { BrandLogoMark } from './Navbar';
import {
  AmbientFloralVideo,
  FLORAL_VIDEOS,
} from '@/components/ui/AmbientFloralVideo';

const FEATURED_DESTINATIONS = [
  'Udaipur Rajasthan',
  'Jaipur Rajasthan',
  'Chattarpur Delhi',
  'South Delhi',
  'Jim Corbett Uttarakhand',
  'Mussoorie Uttarakhand',
  'Jodhpur Rajasthan',
  'Aerocity Delhi',
];

export function Footer() {
  const { navigateTo, applyShortlistAndNavigate, startInquiry, data } =
    useTWDData();
  const footerRef = useRef<HTMLElement>(null);
  useLuxuryScrollAnimations(footerRef);

  return (
    <footer
      ref={footerRef}
      className="relative overflow-hidden bg-[#FBF7F0] text-[#1E1614] border-t border-[#C59B27]/35"
    >
      {/* Wide Rising Bottom-Center Bougainvillea Garland (flower-3) */}
      <AmbientFloralVideo
        src={FLORAL_VIDEOS.flower3}
        className="absolute bottom-0 left-1/2 -translate-x-1/2 z-0 w-56 sm:w-72 md:w-[520px] lg:w-[640px] opacity-70"
      />

      <div className="relative z-20 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-16 lg:pt-20 pb-28 sm:pb-36 md:pb-48 lg:pb-56">
        <div
          data-gsap-stagger
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-10 pb-14 border-b border-[#C59B27]/30"
        >
          {/* Column 1: Brand Identity */}
          <div data-gsap-item className="lg:col-span-4 space-y-5">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="text-left cursor-pointer focus-visible:outline-none rounded-xl"
            >
              <BrandLogoMark tone="light" showTagline={false} />
            </button>
            <p className="text-sm leading-relaxed text-[#5C4F47] max-w-sm">
              Born from the 1982 legacy of Dhami Tent House at Delhi Cantt, we
              craft luxury Indian destination weddings, bespoke ambience design,
              and turnkey celebration hospitality across Delhi NCR, Udaipur,
              Dehradun, and Nainital.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://www.instagram.com/theweddingdreamsbyvarunrathor?utm_source=ig_web_button_share_sheet&knvt=ZDNlZDc0MzIxNw=="
                target="_blank"
                rel="noopener noreferrer"
                aria-label="The Wedding Dreams on Instagram"
                className="w-9 h-9 border border-[#C59B27]/45 bg-[#FFFDF9] hover:border-[#9E1B24] hover:text-[#9E1B24] text-[#1E1614] inline-flex items-center justify-center transition-colors rounded-xl"
              >
                <Instagram className="w-4 h-4" strokeWidth={1.6} />
              </a>
              <a
                href="https://www.instagram.com/theweddingdreamsbyvarunrathor?utm_source=ig_web_button_share_sheet&knvt=ZDNlZDc0MzIxNw=="
                target="_blank"
                rel="noopener noreferrer"
                aria-label="The Wedding Dreams on YouTube"
                className="w-9 h-9 border border-[#C59B27]/45 bg-[#FFFDF9] hover:border-[#9E1B24] hover:text-[#9E1B24] text-[#1E1614] inline-flex items-center justify-center transition-colors rounded-xl"
              >
                <Youtube className="w-4 h-4" strokeWidth={1.6} />
              </a>
            </div>
          </div>

          {/* Column 2: Navigation */}
          <div data-gsap-item className="lg:col-span-2 space-y-4">
            <h3 className="font-serif text-lg text-[#1E1614] font-medium tracking-wide">
              Navigation
            </h3>
            <ul className="space-y-2.5 text-sm text-[#5C4F47]">
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('home')}
                  className="hover:text-[#9E1B24] transition-colors cursor-pointer rounded-xl"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('venues')}
                  className="hover:text-[#9E1B24] transition-colors cursor-pointer rounded-xl"
                >
                  Curated Venues ({data.venues.length})
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('vendors')}
                  className="hover:text-[#9E1B24] transition-colors cursor-pointer rounded-xl"
                >
                  Master Artisans ({data.vendors.length})
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('real-wedding')}
                  className="hover:text-[#9E1B24] transition-colors cursor-pointer rounded-xl"
                >
                  Real Weddings
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('partner')}
                  className="hover:text-[#9E1B24] transition-colors cursor-pointer rounded-xl"
                >
                  Become a Partner
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('careers')}
                  className="hover:text-[#9E1B24] transition-colors cursor-pointer rounded-xl"
                >
                  Careers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('contact')}
                  className="hover:text-[#9E1B24] transition-colors cursor-pointer rounded-xl"
                >
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Signature Destinations */}
          <div data-gsap-item className="lg:col-span-3 space-y-4">
            <h3 className="font-serif text-lg text-[#1E1614] font-medium tracking-wide">
              Signature Destinations
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-[#5C4F47]">
              {FEATURED_DESTINATIONS.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => applyShortlistAndNavigate({ location: loc })}
                  className="text-left hover:text-[#9E1B24] transition-colors truncate cursor-pointer rounded-xl"
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>

          {/* Column 4: Private Studio Contact */}
          <div data-gsap-item className="lg:col-span-3 space-y-4">
            <h3 className="font-serif text-lg text-[#1E1614] font-medium tracking-wide">
              Private Atelier
            </h3>
            <div className="space-y-3 text-sm text-[#5C4F47]">
              <p className="flex items-start gap-2.5">
                <MapPin
                  className="w-4 h-4 text-[#C59B27] shrink-0 mt-0.5"
                  strokeWidth={1.6}
                />
                <span>
                  1/202/35, Sadar Bazar Road, Near Gurudwara, Delhi Cantt, New
                  Delhi – 110010
                </span>
              </p>
              <div className="flex items-start gap-2.5 tabular-nums">
                <Phone
                  className="w-4 h-4 text-[#C59B27] shrink-0 mt-0.5"
                  strokeWidth={1.6}
                />
                <div className="space-y-0.5">
                  <a
                    href="tel:+919871211995"
                    className="py-1.5 inline-block hover:text-[#9E1B24] transition-colors"
                  >
                    +91 98712 11995
                  </a>
                  <br />
                  <a
                    href="tel:+919810469958"
                    className="py-1.5 inline-block hover:text-[#9E1B24] transition-colors"
                  >
                    +91 98104 69958
                  </a>
                </div>
              </div>
              <p className="flex items-center gap-2.5">
                <Mail
                  className="w-4 h-4 text-[#C59B27] shrink-0"
                  strokeWidth={1.6}
                />
                <a
                  href="mailto:theweddingdreams2004@gmail.com"
                  className="py-1.5 inline-block hover:text-[#9E1B24] transition-colors break-all"
                >
                  theweddingdreams2004@gmail.com
                </a>
              </p>
              <p className="flex items-center gap-2.5 text-xs">
                <Clock
                  className="w-4 h-4 text-[#C59B27] shrink-0"
                  strokeWidth={1.6}
                />
                <span>10:00 AM – 6:00 PM (Mon – Sun)</span>
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => startInquiry()}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#9E1B24] hover:text-[#1E1614] border-b border-[#C59B27]/60 pb-1 transition-colors cursor-pointer rounded-xl"
              >
                <span>Schedule a Private Consultation</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5C4F47]">
          <p>© 2026 The Wedding Dreams. All rights reserved. <br /> Design &amp; develop by Vivek Verma</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              href="/privacy-policy"
              className="hover:text-[#9E1B24] transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="hover:text-[#9E1B24] transition-colors"
            >
              Terms &amp; Conditions
            </Link>
            <span className="text-[#5C4F47]/80">
              Delhi NCR · Udaipur · Dehradun · Nainital
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
