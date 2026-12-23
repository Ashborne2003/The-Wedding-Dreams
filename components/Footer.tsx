'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Clock,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Youtube,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { FooterDestinationLink, FooterSocialLink } from '@/lib/twd-types';
import { isSafeExternalHttpUrl } from '@/lib/cloud-media';
import { useLuxuryScrollAnimations } from '@/lib/gsap-animations';
import { BrandLogoMark } from './Navbar';

const DEFAULT_FOOTER_BIO =
  'Born from the 1982 legacy of Dhami Tent House at Delhi Cantt, we craft luxury Indian destination weddings, bespoke ambience design, and turnkey celebration hospitality across Delhi NCR, Udaipur, Dehradun, and Nainital.';

const DEFAULT_OFFICE_ADDRESS =
  '1/202/35, Sadar Bazar Road, Near Gurudwara, Delhi Cantt, New Delhi – 110010';

const DEFAULT_BUSINESS_TIMINGS = '10:00 AM – 6:00 PM (Mon – Sun)';

const DEFAULT_SOCIAL_LINKS: FooterSocialLink[] = [
  {
    platform: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/theweddingdreamsbyvarunrathor?utm_source=ig_web_button_share_sheet&knvt=ZDNlZDc0MzIxNw==',
  },
  {
    platform: 'youtube',
    label: 'YouTube',
    url: 'https://youtu.be/s6Rl-T_6oSg?si=zVw84mCWywPDJLnj',
  },
];

const DEFAULT_FEATURED_DESTINATIONS: FooterDestinationLink[] = [
  { label: 'Udaipur Rajasthan', location: 'Udaipur Rajasthan' },
  { label: 'Jaipur Rajasthan', location: 'Jaipur Rajasthan' },
  { label: 'Chattarpur Delhi', location: 'Chattarpur Delhi' },
  { label: 'South Delhi', location: 'South Delhi' },
  { label: 'Jim Corbett Uttarakhand', location: 'Jim Corbett Uttarakhand' },
  { label: 'Mussoorie Uttarakhand', location: 'Mussoorie Uttarakhand' },
  { label: 'Jodhpur Rajasthan', location: 'Jodhpur Rajasthan' },
  { label: 'Aerocity Delhi', location: 'Aerocity Delhi' },
];

function renderSocialIcon(platform: FooterSocialLink['platform']) {
  switch (platform) {
    case 'instagram':
      return <Instagram className="w-4 h-4" strokeWidth={1.6} />;
    case 'youtube':
      return <Youtube className="w-4 h-4" strokeWidth={1.6} />;
    case 'linkedin':
      return <Linkedin className="w-4 h-4" strokeWidth={1.6} />;
    case 'facebook':
      return <Facebook className="w-4 h-4" strokeWidth={1.6} />;
  }
}

export function Footer() {
  const { navigateTo, applyShortlistAndNavigate, startInquiry, data } =
    useTWDData();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setMounted(true);
    });
    return () => {
      active = false;
    };
  }, []);
  const footerRef = useRef<HTMLElement>(null);
  useLuxuryScrollAnimations(footerRef);

  const footerBio =
    (mounted && data.brand.footerBio?.trim()) || DEFAULT_FOOTER_BIO;
  const officeAddress =
    (mounted && data.brand.officeAddress?.trim()) || DEFAULT_OFFICE_ADDRESS;
  const businessTimings =
    (mounted && data.brand.businessTimings?.trim()) || DEFAULT_BUSINESS_TIMINGS;
  const activeSocialLinks = (
    mounted && data.brand.socialLinks ? data.brand.socialLinks : DEFAULT_SOCIAL_LINKS
  ).filter((item) => item.url?.trim() && isSafeExternalHttpUrl(item.url.trim()));
  const featuredDestinations =
    mounted &&
    data.brand.signatureDestinations &&
    data.brand.signatureDestinations.length > 0
      ? data.brand.signatureDestinations
      : DEFAULT_FEATURED_DESTINATIONS;
  const mapsSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    officeAddress,
  )}`;

  return (
    <footer
      ref={footerRef}
      className="relative overflow-hidden bg-[#FBF7F0] text-[#1E1614] border-t border-[#7A1620]/10 pb-0"
    >
      <div className="relative z-20 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-16 lg:pt-20">
        <div
          data-gsap-stagger
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-10 pb-12 border-b border-[#C59B27]/25"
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
              {footerBio}
            </p>
            {activeSocialLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {activeSocialLinks.map((social) => (
                  <a
                    key={social.platform}
                    href={social.url.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`The Wedding Dreams® on ${social.label}`}
                    className="w-9 h-9 border border-[#C59B27]/45 bg-[#FFFDF9] hover:border-[#9E1B24] hover:text-[#9E1B24] text-[#1E1614] inline-flex items-center justify-center transition-colors rounded-xl"
                  >
                    {renderSocialIcon(social.platform)}
                  </a>
                ))}
              </div>
            )}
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
                  Curated Venues{mounted ? ` (${data.venues.length})` : ''}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('vendors')}
                  className="hover:text-[#9E1B24] transition-colors cursor-pointer rounded-xl"
                >
                  Master Artisans{mounted ? ` (${data.vendors.length})` : ''}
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
              {featuredDestinations.map((dest, idx) => (
                <Link
                  key={`${dest.label}-${idx}`}
                  href={`/venues?location=${encodeURIComponent(dest.location)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    applyShortlistAndNavigate({ location: dest.location });
                  }}
                  className="text-left hover:text-[#9E1B24] transition-colors truncate cursor-pointer rounded-xl"
                >
                  {dest.label}
                </Link>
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
                  <a
                    href={mapsSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#9E1B24] transition-colors"
                  >
                    {officeAddress}
                  </a>
                </span>
              </p>
              <div className="flex items-start gap-2.5 tabular-nums">
                <Phone
                  className="w-4 h-4 text-[#C59B27] shrink-0 mt-0.5"
                  strokeWidth={1.6}
                />
                <div className="space-y-0.5">
                  <a
                    href={`tel:${((mounted && data.brand.primaryPhone) || '+91 98712 11995').replace(/[^\d+]/g, '')}`}
                    className="py-1.5 inline-block hover:text-[#9E1B24] transition-colors"
                  >
                    {(mounted && data.brand.primaryPhone) || '+91 98712 11995'}
                  </a>
                  {((mounted && data.brand.secondaryPhone) || '+91 98104 69958') && (
                    <>
                      <br />
                      <a
                        href={`tel:${((mounted && data.brand.secondaryPhone) || '+91 98104 69958').replace(/[^\d+]/g, '')}`}
                        className="py-1.5 inline-block hover:text-[#9E1B24] transition-colors"
                      >
                        {(mounted && data.brand.secondaryPhone) || '+91 98104 69958'}
                      </a>
                    </>
                  )}
                </div>
              </div>
              <p className="flex items-center gap-2.5">
                <Mail
                  className="w-4 h-4 text-[#C59B27] shrink-0"
                  strokeWidth={1.6}
                />
                <a
                  href={`mailto:${(mounted && data.brand.conciergeEmail) || 'theweddingdreams2004@gmail.com'}`}
                  className="py-1.5 inline-block hover:text-[#9E1B24] transition-colors break-all"
                >
                  {(mounted && data.brand.conciergeEmail) ||
                    'theweddingdreams2004@gmail.com'}
                </a>
              </p>
              <p className="flex items-center gap-2.5 text-xs">
                <Clock
                  className="w-4 h-4 text-[#C59B27] shrink-0"
                  strokeWidth={1.6}
                />
                <span>{businessTimings}</span>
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

        <div className="py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5C4F47]">
          <p>© 2026 The Wedding Dreams®. All rights reserved. <br /> <a href="tel:8929194345">Design &amp; develop by Vivek Verma</a></p>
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

      {/* Oversized Editorial Footer Watermark */}
      <div
        aria-hidden="true"
        className="w-full overflow-hidden select-none pointer-events-none pt-6 pb-2 sm:pt-8 sm:pb-3 flex justify-center"
      >
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="font-serif font-light uppercase whitespace-nowrap text-center leading-[0.88] tracking-[0.06em] text-[7.2vw] sm:text-[7.4vw] lg:text-[7.6vw] bg-gradient-to-b from-[#7A1620]/25 via-[#7A1620]/12 to-transparent bg-clip-text text-transparent"
        >
          THE WEDDING DREAMS®
        </motion.p>
      </div>
    </footer>
  );
}
