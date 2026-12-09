'use client';

import { RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export function isReducedMotionPreferred(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Registers luxury editorial GSAP ScrollTrigger reveals scoped to `containerRef`:
 * - `[data-gsap="reveal"]`: upward fade-in (y: 35 -> 0, opacity: 0 -> 1, duration: 0.85, ease: power3.out)
 * - `[data-gsap="scale-in"]`: subtle scale-in (scale: 1.04 -> 1, opacity: 0 -> 1)
 * - `[data-gsap-stagger]`: staggers child `[data-gsap-item]` elements (stagger: 0.08, y: 35 -> 0)
 * - `[data-gsap-horizontal-stagger]`: horizontal carousel left-to-right staggered entrance (y: 25 -> 0, stagger: 0.06)
 * - `[data-gsap-counter]`: smooth number count-up when scrolled into view
 */
export function useLuxuryScrollAnimations(
  containerRef: RefObject<HTMLElement | null>,
  deps: unknown[] = []
) {
  useGSAP(
    () => {
      const root = containerRef.current;
      if (!root || isReducedMotionPreferred()) return;

      // 1. Section Headings, Subheadings & Floral Dividers
      const revealEls = gsap.utils.toArray<HTMLElement>(
        '[data-gsap="reveal"]',
        root
      );
      revealEls.forEach((el) => {
        gsap.from(el, {
          y: 35,
          opacity: 0,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 85%',
            once: true,
          },
        });
      });

      // 2. Showcase / About Editorial Imagery (scale 1.04 -> 1)
      const scaleEls = gsap.utils.toArray<HTMLElement>(
        '[data-gsap="scale-in"]',
        root
      );
      scaleEls.forEach((el) => {
        gsap.from(el, {
          scale: 1.04,
          opacity: 0,
          duration: 0.9,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 85%',
            once: true,
          },
        });
      });

      // 3. Vertical Grid Staggered Cards
      const staggerGroups = gsap.utils.toArray<HTMLElement>(
        '[data-gsap-stagger]',
        root
      );
      staggerGroups.forEach((group) => {
        const items = gsap.utils.toArray<HTMLElement>(
          '[data-gsap-item]',
          group
        );
        if (items.length === 0) return;

        gsap.from(items, {
          y: 35,
          opacity: 0,
          duration: 0.85,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: group,
            start: 'top 85%',
            once: true,
          },
        });
      });

      // 4. Horizontal Carousels Left-to-Right Staggered Entrance
      const horizontalGroups = gsap.utils.toArray<HTMLElement>(
        '[data-gsap-horizontal-stagger]',
        root
      );
      horizontalGroups.forEach((group) => {
        const items = gsap.utils.toArray<HTMLElement>(
          '[data-gsap-item]',
          group
        );
        if (items.length === 0) return;

        gsap.from(items, {
          y: 25,
          opacity: 0,
          duration: 0.8,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: group,
            start: 'top 85%',
            once: true,
          },
        });
      });

      // 5. Stats / Trust Counters
      const counterEls = gsap.utils.toArray<HTMLElement>(
        '[data-gsap-counter]',
        root
      );
      counterEls.forEach((el) => {
        const rawText = el.dataset.gsapCounter ?? el.textContent ?? '';
        const match = rawText.match(/^([^\d]*)(\d+)(.*)$/);
        if (!match) return;

        const prefix = match[1];
        const targetVal = Number(match[2]);
        const suffix = match[3];
        const state = { value: 0 };

        gsap.to(state, {
          value: targetVal,
          duration: 1.35,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
          },
          onUpdate: () => {
            el.textContent = `${prefix}${Math.round(state.value)}${suffix}`;
          },
          onComplete: () => {
            el.textContent = `${prefix}${targetVal}${suffix}`;
          },
        });
      });

      ScrollTrigger.refresh();
    },
    { scope: containerRef, dependencies: deps }
  );
}
