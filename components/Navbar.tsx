'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Menu, Phone, User, X } from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { ActiveView } from '@/lib/twd-types';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { GlobalPredictiveSearch } from '@/components/ui/GlobalPredictiveSearch';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import {
  DEFAULT_CONCIERGE_WHATSAPP,
  normalizeWhatsAppPhone,
} from '@/lib/whatsapp-utils';
import { isReducedMotionPreferred } from '@/lib/gsap-animations';
import { formatBrandWithReg } from '@/lib/brandMark';

const NAV_ITEMS: { label: string; view: ActiveView }[] = [
  { label: 'Venues', view: 'venues' },
  { label: 'Vendors', view: 'vendors' },
  { label: 'Real Wedding', view: 'real-wedding' },
  { label: 'Become a Partner', view: 'partner' },
  { label: 'Contact Us', view: 'contact' },
];

export function BrandLogoMark({
  compact = false,
  tone = 'light',
}: {
  compact?: boolean;
  tone?: 'light' | 'hero';
  showTagline?: boolean;
}) {
  const { data } = useTWDData();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const isHero = tone === 'hero';
  const logoSrc =
    mounted && data.brand.logoDataUrl
      ? data.brand.logoDataUrl
      : '/images/logo-full-bg-rem.png';

  return (
    <div
      className={`flex items-center gap-2 ${
        compact ? 'h-12 md:h-14' : 'h-[72px] sm:h-20 lg:h-24'
      } shrink-0`}
    >
      <div className="relative h-full flex items-center py-0.5 pr-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoSrc}
          alt={formatBrandWithReg(data.brand.companyName)}
          width={240}
          height={80}
          className={`h-full w-auto object-contain transition-all duration-300 ${
            compact
              ? 'max-w-[140px] sm:max-w-[170px] xl:max-w-[215px]'
              : 'max-w-[205px] sm:max-w-[240px] lg:max-w-[280px] xl:max-w-[330px]'
          } ${
            isHero ? 'drop-shadow-[0_2px_10px_rgba(30,22,20,0.45)]' : ''
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none select-none absolute top-1 right-0 font-serif font-semibold leading-none ${
            compact ? 'text-[10px]' : 'text-[11px] sm:text-xs'
          } ${
            isHero
              ? 'text-[#F3DF99] drop-shadow-[0_1px_4px_rgba(30,22,20,0.65)]'
              : 'text-[#C59B27]'
          }`}
        >
          ®
        </span>
      </div>
    </div>
  );
}

export function Navbar() {
  const { data, activeView, clientUser, navigateTo, startInquiry } = useTWDData();
  const [mounted, setMounted] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useGSAP(
    () => {
      const header = headerRef.current;
      if (!header || isReducedMotionPreferred()) return;

      if (document.documentElement.dataset.twdPreloading === 'true') {
        gsap.set(header, { y: -20, opacity: 0 });
      }

      const handleHeroStagger = () => {
        gsap.fromTo(
          header,
          { y: -20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      };

      window.addEventListener('twd:hero-stagger', handleHeroStagger);
      return () => {
        window.removeEventListener('twd:hero-stagger', handleHeroStagger);
      };
    },
    { scope: headerRef }
  );

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY >= 40);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const isIvoryBar = isScrolled || activeView !== 'home' || mobileMenuOpen;
  const clientFirstName =
    clientUser?.isClient && clientUser.fullName
      ? clientUser.fullName.split(/\s+/)[0]
      : null;

  const handleNavClick = (view: ActiveView) => {
    setMobileMenuOpen(false);
    navigateTo(view);
  };

  return (
    <>
      <header
        ref={headerRef}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isIvoryBar
            ? 'bg-[#FBF7F0]/94 backdrop-blur-md border-b border-[#C59B27]/30 py-2 shadow-[0_8px_30px_-20px_rgba(30,22,20,0.18)]'
            : 'bg-transparent border-b-0 border-transparent shadow-none py-3.5'
        }`}
      >
        <div className="w-full px-4 sm:px-6 xl:px-8 2xl:px-10 flex items-center justify-between gap-3 xl:gap-5 2xl:gap-6">
          {/* Left: Large Prominent Clickable Brand Logo */}
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            aria-label="The Wedding Dreams® Home"
            className="text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C59B27] transition-opacity duration-300 hover:opacity-90 cursor-pointer shrink-0 min-w-0 max-w-[calc(100%-56px)] xl:max-w-none overflow-hidden rounded-xl"
          >
            <BrandLogoMark tone={isIvoryBar ? 'light' : 'hero'} />
          </button>

          {/* Center: Editorial Navigation Links (switches to Hamburger below xl / 1280px) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden xl:flex items-center justify-center gap-3.5 2xl:gap-5 min-w-0"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => handleNavClick(item.view)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative py-2 text-[13px] 2xl:text-sm tracking-[0.02em] 2xl:tracking-[0.04em] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none rounded-xl ${
                    isIvoryBar
                      ? isActive
                        ? 'text-[#9E1B24] font-medium'
                        : 'text-[#1E1614]/85 hover:text-[#9E1B24]'
                      : isActive
                        ? 'text-[#F3DF99] font-medium'
                        : 'text-[#FFFDF9]/95 hover:text-[#F3DF99]'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C59B27] origin-left transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? 'scale-x-100'
                        : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </button>
              );
            })}

          </nav>

          <div className="flex items-center shrink-0">
            {/* Right: Global Predictive Search + Client Sign In / User Pill + Plan Your Wedding CTA */}
            <div className="hidden xl:flex items-center gap-2 2xl:gap-2.5 shrink-0">
              <GlobalPredictiveSearch
                tone={isIvoryBar ? 'light' : 'hero'}
                variant="header"
              />
              <Link
                href="/my-wedding"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium tracking-[0.02em] transition-colors whitespace-nowrap shrink-0 ${
                  isIvoryBar
                    ? 'border-[#C59B27]/55 bg-[#FFFDF9] text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24]'
                    : 'border-[#FFFDF9]/50 bg-[#1E1614]/30 backdrop-blur-xs text-[#FFFDF9] hover:border-[#F3DF99] hover:text-[#F3DF99]'
                }`}
              >
                <User className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                <span>{mounted && clientFirstName ? clientFirstName : 'Sign In'}</span>
              </Link>
              <MagneticButton
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  startInquiry();
                }}
                className="group inline-flex items-center gap-1.5 2xl:gap-2 px-3.5 2xl:px-4 py-2 rounded-full bg-[#9E1B24] hover:bg-[#82151D] border border-[#C59B27]/50 text-[#FFFDF9] text-xs 2xl:text-sm font-medium tracking-[0.025em] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27]"
              >
                <span>Plan Your Wedding</span>
                <span className="relative flex items-center justify-center w-4 h-4 xl:w-5 xl:h-5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F3DF99] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-0 group-hover:opacity-0" />
                  <ArrowRight
                    className="w-3.5 h-3.5 text-[#FFFDF9] absolute opacity-0 -translate-x-2 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-hover:translate-x-0"
                    strokeWidth={2}
                  />
                </span>
              </MagneticButton>
            </div>

            {/* Mobile / Tablet Drawer Trigger (44px+ tap target) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={
                mobileMenuOpen
                  ? 'Close navigation menu'
                  : 'Open navigation menu'
              }
              className={`xl:hidden inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] border transition-colors cursor-pointer shrink-0 rounded-xl ${
                isIvoryBar
                  ? 'border-[#C59B27]/45 bg-[#FFFDF9]/80 text-[#1E1614] hover:border-[#9E1B24]'
                  : 'border-[#FFFDF9]/55 bg-[#1E1614]/30 backdrop-blur-xs text-[#FFFDF9] hover:border-[#F3DF99]'
              }`}
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" strokeWidth={1.6} />
              ) : (
                <Menu className="w-5 h-5" strokeWidth={1.6} />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Out Sunlit Ivory Editorial Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-40 xl:hidden bg-[#1E1614]/45 backdrop-blur-xs"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Mobile Navigation"
              data-lenis-prevent
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="fixed top-0 right-0 bottom-0 z-50 w-[86vw] max-w-sm xl:hidden bg-[#FBF7F0] border-l border-[#C59B27]/35 shadow-[-16px_0_40px_rgba(30,22,20,0.18)] flex flex-col justify-between overflow-y-auto overscroll-contain text-[#1E1614]"
            >
              <div className="p-6">
                <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#C59B27]/30">
                  <button
                    type="button"
                    onClick={() => handleNavClick('home')}
                    className="text-left cursor-pointer rounded-xl"
                  >
                    <BrandLogoMark compact tone="light" showTagline={false} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation drawer"
                    className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center border border-[#C59B27]/40 bg-[#FFFDF9] text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24] cursor-pointer rounded-xl"
                  >
                    <X className="w-5 h-5" strokeWidth={1.6} />
                  </button>
                </div>

                <div className="pb-4 border-b border-[#C59B27]/20 pt-4">
                  <GlobalPredictiveSearch
                    tone="light"
                    variant="drawer"
                    onNavigateComplete={() => setMobileMenuOpen(false)}
                  />
                </div>

                <nav aria-label="Mobile Navigation Links" className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleNavClick('home')}
                    aria-current={activeView === 'home' ? 'page' : undefined}
                    className={`w-full min-h-[52px] flex items-center justify-between py-3.5 border-b border-[#C59B27]/20 font-serif text-2xl transition-colors cursor-pointer rounded-xl ${
                      activeView === 'home'
                        ? 'text-[#9E1B24] font-medium'
                        : 'text-[#1E1614]'
                    }`}
                  >
                    <span>Home</span>
                    {activeView === 'home' && (
                      <span className="w-6 h-[2px] bg-[#C59B27]" />
                    )}
                  </button>
                  {NAV_ITEMS.map((item) => {
                    const isActive = activeView === item.view;
                    return (
                      <button
                        key={item.view}
                        type="button"
                        onClick={() => handleNavClick(item.view)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-full min-h-[52px] flex items-center justify-between py-3.5 border-b border-[#C59B27]/20 font-serif text-2xl transition-colors cursor-pointer rounded-xl ${
                          isActive
                            ? 'text-[#9E1B24] font-medium'
                            : 'text-[#1E1614]'
                        }`}
                      >
                        <span>{item.label}</span>
                        {isActive && (
                          <span className="w-6 h-[2px] bg-[#C59B27]" />
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="p-6 pt-4 border-t border-[#C59B27]/25 bg-[#F3EBE0]/70 space-y-2.5 rounded-2xl">
                <Link
                  href="/my-wedding"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 rounded-full border border-[#C59B27]/55 bg-[#FFFDF9] hover:border-[#9E1B24] text-[#1E1614] hover:text-[#9E1B24] text-xs font-medium tracking-wide transition-colors"
                >
                  <User className="w-4 h-4 text-[#C59B27]" />
                  <span>
                    {mounted && clientFirstName
                      ? `${clientFirstName} · My Wedding`
                      : 'Sign In · My Wedding'}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    startInquiry();
                  }}
                  className="w-full min-h-[48px] flex items-center justify-center gap-2.5 py-3 rounded-full bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-sm font-medium tracking-wide cursor-pointer transition-colors"
                >
                  <span>Plan Your Wedding</span>
                  <ArrowRight className="w-4 h-4 text-[#F3DF99]" />
                </button>

                {/* Compact Synced Concierge Contact Strip */}
                <div className="pt-2.5 mt-1 border-t border-[#C59B27]/25 grid grid-cols-2 gap-2">
                  <a
                    href={`tel:${((mounted && data.brand.primaryPhone) || '+91 98712 11995').replace(/[^\d+]/g, '')}`}
                    className="h-10 px-2.5 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/45 hover:border-[#9E1B24] text-[11px] font-medium text-[#1E1614] hover:text-[#9E1B24] inline-flex items-center justify-center gap-1.5 transition-colors tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                    <span className="truncate">
                      {(mounted && data.brand.primaryPhone) || '+91 98712 11995'}
                    </span>
                  </a>
                  <a
                    href={`https://wa.me/${(mounted && normalizeWhatsAppPhone(data.brand.whatsappNumber)) || DEFAULT_CONCIERGE_WHATSAPP}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 px-2.5 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/45 hover:border-[#25D366] text-[11px] font-medium text-[#1E1614] inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
