'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { ArrowUpRight } from 'lucide-react';

export interface AccordionGalleryItem {
  image: string;
  label: string;
  subtitle?: string;
  link?: string;
}

export interface AccordionGalleryProps {
  items: AccordionGalleryItem[];
  defaultIndex?: number;
  expandRatio?: number;
  trigger?: 'hover' | 'click';
  accentColor?: string;
  overlayColor?: string;
  textColor?: string;
  grayscale?: boolean;
  showLabels?: boolean;
  duration?: number;
  ease?: string;
  parallax?: number;
  tilt?: number;
  stagger?: number;
  height?: number;
  gap?: number;
  radius?: number;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export function AccordionGallery({
  items,
  defaultIndex = 2,
  expandRatio = 0.52,
  trigger = 'hover',
  accentColor = '#C59B27',
  overlayColor = '#1A0D0E',
  textColor = '#FBF7F0',
  grayscale = false,
  showLabels = true,
  duration = 0.6,
  ease = 'power3.out',
  parallax = 0.45,
  tilt = 0,
  stagger = 0.06,
  height = 460,
  gap = 12,
  radius = 20,
  orientation = 'horizontal',
  className = '',
}: AccordionGalleryProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mediaRefs = useRef<(HTMLImageElement | null)[]>([]);
  const hoverTimerRef = useRef<number | null>(null);
  const lastSwitchRef = useRef<number>(0);

  const safeDefault = Math.min(Math.max(0, defaultIndex), Math.max(0, items.length - 1));
  const [activeIndex, setActiveIndex] = useState<number>(safeDefault);
  const [isCompactVertical, setIsCompactVertical] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(Boolean(mq?.matches));
    sync();
    mq?.addEventListener?.('change', sync);
    return () => mq?.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const checkLayout = () => {
      setIsCompactVertical(el.clientWidth <= 520 || orientation === 'vertical');
    };
    checkLayout();
    const ro = new ResizeObserver(checkLayout);
    ro.observe(el);
    return () => ro.disconnect();
  }, [orientation]);

  // GSAP staggered panel resize + parallax animation
  useEffect(() => {
    const count = items.length;
    if (count === 0) return;

    const inactiveShare =
      count > 1 ? Math.max(0.08, (1 - expandRatio) / (count - 1)) : 1;
    const activePct = `${(expandRatio * 100).toFixed(2)}%`;
    const inactivePct = `${(inactiveShare * 100).toFixed(2)}%`;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: {
          duration: prefersReducedMotion ? 0 : duration,
          ease,
        },
      });

      items.forEach((_, idx) => {
        const panel = panelRefs.current[idx];
        const media = mediaRefs.current[idx];
        if (!panel) return;
        const isActive = idx === activeIndex;

        if (isCompactVertical) {
          tl.to(
            panel,
            {
              flexBasis: isActive ? '240px' : '74px',
              flexGrow: 0,
              flexShrink: 0,
            },
            idx * stagger * 0.4
          );
        } else {
          tl.to(
            panel,
            {
              flexBasis: isActive ? activePct : inactivePct,
              flexGrow: 0,
              flexShrink: 0,
            },
            idx * stagger * 0.4
          );
        }

        if (media && !prefersReducedMotion) {
          const offsetDirection = idx < activeIndex ? -1 : idx > activeIndex ? 1 : 0;
          const parallaxShift = offsetDirection * 12 * parallax;
          tl.to(
            media,
            {
              scale: isActive ? 1.04 : 1.12,
              xPercent: isCompactVertical ? 0 : parallaxShift,
              filter:
                grayscale && !isActive ? 'grayscale(100%)' : 'grayscale(0%)',
            },
            0
          );
        }
      });
    }, containerRef);

    return () => ctx.revert();
  }, [
    activeIndex,
    items,
    expandRatio,
    duration,
    ease,
    parallax,
    stagger,
    grayscale,
    isCompactVertical,
    prefersReducedMotion,
  ]);

  const handleMouseMove = useCallback(
    (idx: number, e: React.MouseEvent<HTMLDivElement>) => {
      if (prefersReducedMotion || isCompactVertical || tilt <= 0) return;
      const panel = panelRefs.current[idx];
      if (!panel) return;
      const rect = panel.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const relY = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      gsap.to(panel, {
        rotateY: relX * tilt,
        rotateX: -relY * (tilt * 0.65),
        transformPerspective: 900,
        duration: 0.35,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    },
    [prefersReducedMotion, isCompactVertical, tilt]
  );

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  const handlePanelEnter = useCallback(
    (idx: number) => {
      if (trigger !== 'hover' || isCompactVertical || idx === activeIndex) {
        return;
      }
      if (hoverTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(hoverTimerRef.current);
      }
      hoverTimerRef.current = window.setTimeout(() => {
        const now = performance.now();
        if (now - lastSwitchRef.current < 220) {
          return;
        }
        lastSwitchRef.current = now;
        setActiveIndex(idx);
      }, 110);
    },
    [trigger, isCompactVertical, activeIndex]
  );

  const handleMouseLeave = useCallback(
    (idx: number) => {
      if (hoverTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      const panel = panelRefs.current[idx];
      if (!panel) return;
      gsap.to(panel, {
        rotateY: 0,
        rotateX: 0,
        duration: 0.45,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    },
    []
  );

  const handlePanelClick = useCallback(
    (item: AccordionGalleryItem, idx: number) => {
      if (hoverTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      if (idx !== activeIndex) {
        lastSwitchRef.current = performance.now();
        setActiveIndex(idx);
        return;
      }
      if (item.link) {
        router.push(item.link);
      }
    },
    [activeIndex, router]
  );

  const handleKeyDown = useCallback(
    (idx: number, item: AccordionGalleryItem, e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        const next = (idx + 1) % items.length;
        setActiveIndex(next);
        panelRefs.current[next]?.focus();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = (idx - 1 + items.length) % items.length;
        setActiveIndex(prev);
        panelRefs.current[prev]?.focus();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handlePanelClick(item, idx);
      }
    },
    [items.length, handlePanelClick]
  );

  return (
    <div
      ref={containerRef}
      style={{
        gap: `${gap}px`,
        height: isCompactVertical ? 'auto' : `${height}px`,
      }}
      className={`w-full flex ${
        isCompactVertical ? 'flex-col' : 'flex-row items-stretch'
      } ${className}`}
    >
      {items.map((item, idx) => {
        const isActive = idx === activeIndex;
        const optimizedSrc = item.image.startsWith('/images/')
          ? `/_next/image?url=${encodeURIComponent(item.image)}&w=1200&q=75`
          : item.image;

        return (
          <div
            key={`${item.label}-${idx}`}
            ref={(el) => {
              panelRefs.current[idx] = el;
            }}
            role="button"
            tabIndex={0}
            aria-expanded={isActive}
            aria-label={`${item.label}${item.subtitle ? ` — ${item.subtitle}` : ''}`}
            onMouseEnter={() => handlePanelEnter(idx)}
            onMouseMove={(e) => handleMouseMove(idx, e)}
            onMouseLeave={() => handleMouseLeave(idx)}
            onClick={() => handlePanelClick(item, idx)}
            onKeyDown={(e) => handleKeyDown(idx, item, e)}
            style={{
              borderRadius: `${radius}px`,
              flexBasis: isCompactVertical
                ? isActive
                  ? '240px'
                  : '74px'
                : isActive
                  ? `${(expandRatio * 100).toFixed(2)}%`
                  : `${(
                      ((1 - expandRatio) / Math.max(1, items.length - 1)) *
                      100
                    ).toFixed(2)}%`,
            }}
            className="relative overflow-hidden cursor-pointer border border-[#C59B27]/35 bg-[#1A0D0E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27] will-change-[flex-basis,transform]"
          >
            {/* Background Image */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={(el) => {
                mediaRefs.current[idx] = el;
              }}
              src={optimizedSrc}
              alt={item.label}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover will-change-transform"
            />

            {/* Deep Velvet Overlay Gradient */}
            <div
              aria-hidden="true"
              style={{
                background: `linear-gradient(to top, ${overlayColor} 0%, rgba(26,13,14,0.52) 45%, rgba(26,13,14,0.18) 100%)`,
                opacity: isActive ? 0.92 : 0.78,
              }}
              className="absolute inset-0 transition-opacity duration-500 pointer-events-none"
            />

            {/* Active Antique Gold Accent Bar */}
            <div
              aria-hidden="true"
              style={{
                backgroundColor: accentColor,
                transform: isActive ? 'scaleX(1)' : 'scaleX(0)',
              }}
              className="absolute top-0 left-0 right-0 h-[3px] origin-left transition-transform duration-500 pointer-events-none"
            />

            {/* Label & Optional Subtitle */}
            {showLabels ? (
              <div
                style={{ color: textColor }}
                className="relative z-10 h-full w-full p-5 sm:p-6 flex flex-col justify-end"
              >
                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <span className="block text-[10px] uppercase tracking-[0.2em] text-[#C59B27] font-medium tabular-nums">
                      0{idx + 1}
                    </span>
                    <h3
                      className={`font-serif font-normal tracking-tight leading-tight transition-all duration-300 ${
                        isActive
                          ? 'text-2xl sm:text-3xl opacity-100'
                          : 'text-base sm:text-lg opacity-85 truncate'
                      }`}
                    >
                      {item.label}
                    </h3>
                    {item.subtitle && isActive ? (
                      <p className="text-xs sm:text-sm text-[#FBF7F0]/80 leading-relaxed max-w-md">
                        {item.subtitle}
                      </p>
                    ) : null}
                  </div>

                  {isActive && item.link ? (
                    <span
                      aria-hidden="true"
                      className="w-9 h-9 rounded-full border border-[#C59B27]/60 bg-[#7A1620]/85 text-[#FBF7F0] flex items-center justify-center shrink-0"
                    >
                      <ArrowUpRight className="w-4 h-4 text-[#F3DF99]" />
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export default AccordionGallery;
