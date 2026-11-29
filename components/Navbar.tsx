'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Handshake, Menu, X } from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { ActiveView } from '@/lib/twd-types';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { GlobalPredictiveSearch } from '@/components/ui/GlobalPredictiveSearch';

const NAV_ITEMS: { label: string; view: ActiveView }[] = [
  { label: 'Venues', view: 'venues' },
  { label: 'Vendors', view: 'vendors' },
  { label: 'Real Wedding', view: 'real-wedding' },
  { label: 'Contact Us', view: 'contact' },
];

export function BrandLogoMark({
  compact = false,
  tone = 'light',
  showTagline = true,
}: {
  compact?: boolean;
  tone?: 'light' | 'hero';
  showTagline?: boolean;
}) {
  const { data } = useTWDData();
  const isHero = tone === 'hero';

  if (data.brand.logoDataUrl) {
    return (
      <div
        className={`flex items-center gap-2 ${
          compact ? 'h-12 md:h-14' : 'h-14 md:h-16'
        } shrink-0`}
      >
        <div className="relative h-full flex items-center py-0.5">
          {/* Uploaded custom brand logo persisted in localStorage */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={data.brand.logoDataUrl}
            alt={`${data.brand.companyName}®`}
            className={`h-full w-auto max-w-[140px] sm:max-w-[170px] xl:max-w-[215px] object-contain transition-all duration-300 ${
              isHero ? 'drop-shadow-[0_2px_10px_rgba(30,22,20,0.45)]' : ''
            }`}
          />
          <sup
            aria-hidden="true"
            className={`text-[10px] font-sans font-semibold self-start mt-1 ml-0.5 leading-none transition-colors duration-300 ${
              isHero
                ? 'text-[#F3DF99] drop-shadow-[0_1px_4px_rgba(30,22,20,0.6)]'
                : 'text-[#C59B27]'
            }`}
          >
            ®
          </sup>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center gap-2.5 xl:gap-3 ${
        compact ? 'h-12 md:h-14' : 'h-14 md:h-16'
      } shrink-0`}
    >
      {/* Uploadable Royal Crest Placeholder — replaceable anytime in Admin Portal */}
      <div
        className={`relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 xl:w-12 xl:h-12 border shrink-0 transition-colors duration-500 ${
          isHero
            ? 'border-[#FBF7F0]/75 bg-[#1E1614]/30 backdrop-blur-xs'
            : 'border-[#C59B27]/80 bg-[#FFFDF9]'
        }`}
      >
        <div
          className={`absolute inset-1 border pointer-events-none transition-colors duration-500 ${
            isHero ? 'border-[#C59B27]/70' : 'border-[#C59B27]/40'
          }`}
        />
        <span
          className={`font-serif text-sm sm:text-base xl:text-xl font-semibold tracking-wider leading-none transition-colors duration-500 ${
            isHero ? 'text-[#FBF7F0]' : 'text-[#9E1B24]'
          }`}
        >
          WD
        </span>
      </div>

      <div className="flex flex-col justify-center min-w-0">
        <span
          className={`font-serif text-base sm:text-lg xl:text-2xl font-medium tracking-[0.02em] whitespace-nowrap leading-none inline-flex items-start transition-colors duration-500 ${
            isHero
              ? 'text-[#FFFDF9] drop-shadow-[0_1px_8px_rgba(30,22,20,0.45)]'
              : 'text-[#1E1614]'
          }`}
        >
          <span>The Wedding Dreams</span>
          <sup
            className={`text-[9px] sm:text-[10px] xl:text-[11px] font-sans font-semibold ml-0.5 mt-0.5 leading-none ${
              isHero ? 'text-[#F3DF99]' : 'text-[#C59B27]'
            }`}
          >
            ®
          </sup>
        </span>
        {showTagline && (
          <span
            className={`text-[9.5px] xl:text-[11px] tracking-[0.09em] xl:tracking-[0.11em] whitespace-nowrap leading-tight mt-1 transition-colors duration-500 ${
              isHero
                ? 'text-[#F3DF99]/95 drop-shadow-[0_1px_6px_rgba(30,22,20,0.5)]'
                : 'text-[#5C4F47]'
            }`}
          >
            {data.brand.tagline}
          </span>
        )}
      </div>
    </div>
  );
}

export function Navbar() {
  const { activeView, navigateTo, startInquiry } = useTWDData();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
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

  const handleNavClick = (view: ActiveView) => {
    setMobileMenuOpen(false);
    navigateTo(view);
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isIvoryBar
            ? 'bg-[#FBF7F0]/94 backdrop-blur-md border-b border-[#C59B27]/30 py-2 shadow-[0_8px_30px_-20px_rgba(30,22,20,0.18)]'
            : 'bg-gradient-to-b from-[#1E1614]/52 via-[#1E1614]/18 to-transparent border-b border-transparent py-3.5'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-5 xl:px-10 flex items-center justify-between gap-2.5 lg:gap-3 xl:gap-5">
          {/* Left: Large Prominent Clickable Brand Logo */}
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            aria-label="The Wedding Dreams Home"
            className="text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C59B27] transition-opacity duration-300 hover:opacity-90 cursor-pointer shrink-0 min-w-0"
          >
            <BrandLogoMark tone={isIvoryBar ? 'light' : 'hero'} />
          </button>

          {/* Center: 4 Editorial Navigation Links + Become a Partner Right Next to Contact Us */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-2.5 xl:gap-5"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => handleNavClick(item.view)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative py-2 text-[12.5px] xl:text-[14px] tracking-[0.03em] xl:tracking-[0.04em] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none ${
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

            <button
              type="button"
              onClick={() => handleNavClick('partner')}
              aria-current={activeView === 'partner' ? 'page' : undefined}
              className={`relative inline-flex items-center gap-1.5 px-2.5 xl:px-3.5 py-2 text-[12px] xl:text-[13px] tracking-[0.02em] border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C59B27] ${
                isIvoryBar
                  ? activeView === 'partner'
                    ? 'border-[#C59B27] bg-[#F3EBE0] text-[#9E1B24] font-medium'
                    : 'border-[#C59B27]/55 bg-[#FFFDF9]/90 text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24]'
                  : 'border-[#F3DF99]/65 bg-[#1E1614]/30 backdrop-blur-xs text-[#F3DF99] hover:border-[#FFFDF9] hover:text-[#FFFDF9]'
              }`}
            >
              <Handshake className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
              <span>Become a Partner</span>
              {activeView === 'partner' && (
                <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#C59B27]" />
              )}
            </button>
          </nav>

          {/* Right: Global Predictive Search + Magnetic Plan Your Wedding CTA Pill */}
          <div className="hidden lg:flex items-center gap-2.5 xl:gap-3 shrink-0">
            <GlobalPredictiveSearch
              tone={isIvoryBar ? 'light' : 'hero'}
              variant="header"
            />
            <MagneticButton
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                startInquiry();
              }}
              className="group inline-flex items-center gap-1.5 xl:gap-2 pl-3.5 pr-3 xl:pl-4 xl:pr-3.5 py-2 xl:py-2.5 rounded-full bg-[#9E1B24] hover:bg-[#82151D] border border-[#C59B27]/50 text-[#FFFDF9] text-[12px] xl:text-[13px] font-medium tracking-[0.025em] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27]"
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
              mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            className={`lg:hidden inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] border transition-colors cursor-pointer shrink-0 ${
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
              className="fixed inset-0 z-40 lg:hidden bg-[#1E1614]/45 backdrop-blur-xs"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Mobile Navigation"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="fixed top-0 right-0 bottom-0 z-50 w-[86vw] max-w-sm lg:hidden bg-[#FBF7F0] border-l border-[#C59B27]/35 shadow-[-16px_0_40px_rgba(30,22,20,0.18)] flex flex-col justify-between overflow-y-auto text-[#1E1614]"
            >
              <div className="p-6">
                <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#C59B27]/30">
                  <button
                    type="button"
                    onClick={() => handleNavClick('home')}
                    className="text-left cursor-pointer"
                  >
                    <BrandLogoMark compact tone="light" showTagline={false} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation drawer"
                    className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center border border-[#C59B27]/40 bg-[#FFFDF9] text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24] cursor-pointer"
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
                    className={`w-full min-h-[52px] flex items-center justify-between py-3.5 border-b border-[#C59B27]/20 font-serif text-2xl transition-colors cursor-pointer ${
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
                        className={`w-full min-h-[52px] flex items-center justify-between py-3.5 border-b border-[#C59B27]/20 font-serif text-2xl transition-colors cursor-pointer ${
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

              <div className="p-6 pt-4 border-t border-[#C59B27]/25 bg-[#F3EBE0]/70 space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleNavClick('partner')}
                  className={`w-full min-h-[48px] flex items-center justify-center gap-2 py-3 border text-sm tracking-wide cursor-pointer transition-colors ${
                    activeView === 'partner'
                      ? 'border-[#C59B27] bg-[#FFFDF9] text-[#9E1B24] font-medium'
                      : 'border-[#C59B27]/60 bg-[#FFFDF9] text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24]'
                  }`}
                >
                  <Handshake className="w-4 h-4 text-[#C59B27]" />
                  <span>Become a Partner</span>
                </button>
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
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
