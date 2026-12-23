'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import gsap from 'gsap';
import { isReducedMotionPreferred } from '@/lib/gsap-animations';

const PRELOADER_SESSION_KEY = 'twd_preloader_seen';

interface LuxuryPreloaderProps {
  onComplete?: () => void;
}

export function LuxuryPreloader({ onComplete }: LuxuryPreloaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const windowRectRef = useRef<SVGRectElement>(null);
  const centerGroupRef = useRef<HTMLDivElement>(null);
  const crestRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const counterRowRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const spinnerRef = useRef<HTMLDivElement>(null);

  const maskId = useId().replace(/:/g, '');
  const [mounted, setMounted] = useState<boolean>(true);
  const [isExiting, setIsExiting] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const pathname = window.location.pathname;
    const alreadySeen =
      window.sessionStorage.getItem(PRELOADER_SESSION_KEY) === '1';

    if (
      pathname.startsWith('/atelier-control') ||
      pathname.startsWith('/admin') ||
      alreadySeen ||
      isReducedMotionPreferred()
    ) {
      delete document.documentElement.dataset.twdPreloading;
      setMounted(false);
      onComplete?.();
      return;
    }

    document.documentElement.dataset.twdPreloading = 'true';
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.dispatchEvent(new CustomEvent('twd:lenis-stop'));

    const container = containerRef.current;
    const windowRect = windowRectRef.current;
    const centerGroup = centerGroupRef.current;
    const crest = crestRef.current;
    const title = titleRef.current;
    const counterRow = counterRowRef.current;
    const counter = counterRef.current;
    const spinner = spinnerRef.current;

    if (
      !container ||
      !windowRect ||
      !centerGroup ||
      !crest ||
      !title ||
      !counterRow ||
      !counter ||
      !spinner
    ) {
      return;
    }

    let heroStaggerDispatched = false;
    const dispatchHeroStagger = () => {
      if (heroStaggerDispatched) return;
      heroStaggerDispatched = true;
      window.dispatchEvent(new CustomEvent('twd:hero-stagger'));
    };

    const ctx = gsap.context(() => {
      const progress = { val: 0 };
      counter.textContent = '0%';

      const tl = gsap.timeline({
        onComplete: () => {
          dispatchHeroStagger();
          window.sessionStorage.setItem(PRELOADER_SESSION_KEY, '1');
          delete document.documentElement.dataset.twdPreloading;
          document.body.style.overflow = prevOverflow;
          window.dispatchEvent(new CustomEvent('twd:lenis-start'));
          setMounted(false);
          onComplete?.();
        },
      });

      // 1. Subtle crest fade-in & masked upward slide for brand title
      tl.fromTo(
        crest,
        { opacity: 0, y: 12, scale: 0.95 },
        { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'power3.out' }
      )
        .fromTo(
          title,
          { yPercent: 100, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.55, ease: 'power3.out' },
          '-=0.28'
        )
        .fromTo(
          counterRow,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' },
          '-=0.3'
        )
        // 2. Smooth 0% -> 100% counter (StrictMode-safe gsap.context object tween)
        .to(
          progress,
          {
            val: 100,
            duration: 1.6,
            ease: 'power2.inOut',
            onUpdate: () => {
              counter.textContent = `${Math.round(progress.val)}%`;
            },
          },
          '-=0.25'
        )
        // 3. Rapidly fade out logo, title, counter row & bottom-right spinner
        .to([centerGroup, spinner], {
          opacity: 0,
          duration: 0.3,
          ease: 'power2.out',
          onStart: () => {
            setIsExiting(true);
          },
        })
        // 4. Center-expanding rectangular viewport window reveal (0.9s power4.inOut)
        .fromTo(
          windowRect,
          {
            attr: {
              x: '8%',
              y: '42%',
              width: '84%',
              height: '16%',
              rx: 16,
              ry: 16,
            },
          },
          {
            attr: {
              x: '0%',
              y: '0%',
              width: '100%',
              height: '100%',
              rx: 0,
              ry: 0,
            },
            duration: 0.9,
            ease: 'power4.inOut',
          }
        )
        // 5. Overlap staggered Navbar + Hero entrance with the final 0.4s of window expansion
        .add(dispatchHeroStagger, '-=0.4');
    }, containerRef);

    return () => {
      ctx.revert();
      delete document.documentElement.dataset.twdPreloading;
      document.body.style.overflow = prevOverflow;
      window.dispatchEvent(new CustomEvent('twd:lenis-start'));
    };
  }, [onComplete]);

  if (!mounted) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`fixed inset-0 h-[100dvh] w-screen z-[99999] overflow-hidden select-none ${
        isExiting ? 'pointer-events-none' : ''
      }`}
    >
      {/* Full-Screen Solid Deep Maroon Backdrop with Center-Expanding Window Cutout */}
      <svg
        className="absolute inset-0 h-full w-full pointer-events-none"
        preserveAspectRatio="none"
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            <rect
              ref={windowRectRef}
              x="50%"
              y="50%"
              width="0%"
              height="0%"
              rx="16"
              ry="16"
              fill="black"
            />
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="#7A1620"
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* Center Crest, Masked Brand Title & Loading Counter Row */}
      <div
        ref={centerGroupRef}
        className="relative z-10 h-full w-full flex flex-col items-center justify-center px-6 text-center pointer-events-none"
      >
        <div ref={crestRef} className="mb-6 flex items-center justify-center">
          <div className="relative inline-flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/elephant-logo.png"
              alt="The Wedding Dreams® Royal Crest"
              width={104}
              height={104}
              className="w-20 h-20 sm:w-24 sm:h-24 object-contain drop-shadow-[0_6px_22px_rgba(197,155,39,0.35)]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none select-none absolute top-0 -right-2 text-xs font-serif font-semibold leading-none text-[#C59B27]"
            >
              ®
            </span>
          </div>
        </div>

        <div className="inline-flex flex-col items-stretch max-w-full">
          <div className="overflow-hidden">
            <h2
              ref={titleRef}
              className="font-serif text-2xl sm:text-4xl md:text-5xl tracking-[0.16em] text-[#FBF7F0] font-normal uppercase"
            >
              THE WEDDING DREAMS
              <sup className="text-[0.5em] align-super ml-1 text-[#C59B27] font-sans font-semibold">
                ®
              </sup>
            </h2>
          </div>

          <div
            ref={counterRowRef}
            className="mt-4 w-full flex items-center justify-between gap-6 text-[11px] sm:text-xs tracking-[0.26em] uppercase"
          >
            <span className="text-[#C59B27]">LOADING</span>
            <span
              ref={counterRef}
              className="tabular-nums font-medium text-[#FBF7F0]"
            >
              0%
            </span>
          </div>
        </div>
      </div>

      {/* Bottom-Right Minimal Antique Gold Circular Spinning SVG Arc */}
      <div
        ref={spinnerRef}
        className="absolute bottom-7 right-7 z-10 w-8 h-8 pointer-events-none"
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="w-full h-full animate-spin"
        >
          <circle
            cx="18"
            cy="18"
            r="15"
            stroke="#C59B27"
            strokeOpacity="0.22"
            strokeWidth="1.75"
          />
          <path
            d="M18 3a15 15 0 0 1 15 15"
            stroke="#C59B27"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}
