'use client';

import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export default function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (pathname.startsWith('/atelier-control')) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      return;
    }

    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
      touchMultiplier: 1.5,
    });
    lenisRef.current = lenis;

    // Immediately reset scroll to the very top on every route change
    lenis.scrollTo(0, { immediate: true });
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const handleStop = () => lenis.stop();
    const handleStart = () => {
      lenis.start();
      ScrollTrigger.refresh();
    };
    const handleScrollTop = () => {
      lenis.scrollTo(0, { immediate: true });
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    };

    window.addEventListener('twd:lenis-stop', handleStop);
    window.addEventListener('twd:lenis-start', handleStart);
    window.addEventListener('twd:scroll-top', handleScrollTop);

    if (document.documentElement.dataset.twdPreloading === 'true') {
      lenis.stop();
    }

    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 150);

    return () => {
      window.clearTimeout(refreshTimer);
      window.removeEventListener('twd:lenis-stop', handleStop);
      window.removeEventListener('twd:lenis-start', handleStart);
      window.removeEventListener('twd:scroll-top', handleScrollTop);
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [pathname]);

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}
