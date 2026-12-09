'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ArrowUpRight } from 'lucide-react';

export interface FlowingMenuItem {
  label: string;
  link: string;
  image: string;
  meta?: string;
  locationQuery?: string;
}

export interface FlowingMenuProps {
  items: FlowingMenuItem[];
  bgColor?: string;
  textColor?: string;
  marqueeBgColor?: string;
  marqueeTextColor?: string;
  borderColor?: string;
  speed?: number;
  stretch?: number;
  magnet?: number;
  followCursor?: number;
  duration?: number;
  direction?: 'left' | 'right' | 'alternate';
  dividers?: boolean;
  dimInactive?: boolean;
  align?: 'left' | 'center' | 'right';
  showIndex?: boolean;
  showArrow?: boolean;
  imageShape?: 'pill' | 'rounded' | 'square';
  intro?: boolean;
  onItemClick?: (
    item: FlowingMenuItem,
    index: number,
    event: React.MouseEvent<HTMLAnchorElement>
  ) => void;
  className?: string;
}

function getEdgeDirection(
  mouseY: number,
  rect: DOMRect
): 'top' | 'bottom' {
  const topDist = Math.abs(mouseY - rect.top);
  const bottomDist = Math.abs(mouseY - rect.bottom);
  return topDist < bottomDist ? 'top' : 'bottom';
}

export function FlowingMenu({
  items,
  bgColor = '#FBF7F0',
  textColor = '#7A1620',
  marqueeBgColor = '#7A1620',
  marqueeTextColor = '#FBF7F0',
  borderColor = 'rgba(197, 155, 39, 0.25)',
  speed = 55,
  stretch = 0.5,
  magnet = 0.2,
  followCursor = 0.35,
  duration = 0.45,
  direction = 'alternate',
  dividers = true,
  dimInactive = true,
  align = 'center',
  showIndex = true,
  showArrow = true,
  imageShape = 'pill',
  intro = false,
  onItemClick,
  className = '',
}: FlowingMenuProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [entryEdges, setEntryEdges] = useState<Record<number, 'top' | 'bottom'>>(
    {}
  );
  const [exitEdges, setExitEdges] = useState<Record<number, 'top' | 'bottom'>>(
    {}
  );
  const [rowOffsets, setRowOffsets] = useState<
    Record<number, { x: number; y: number }>
  >({});
  const [repeatCount, setRepeatCount] = useState(4);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [introReady, setIntroReady] = useState(!intro);

  const lastMouseXRef = useRef<number>(0);
  const velocityRef = useRef<number>(0);
  const marqueeRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(Boolean(mq?.matches));
    sync();
    mq?.addEventListener?.('change', sync);
    return () => mq?.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    if (!intro) {
      setIntroReady(true);
      return;
    }
    const t = window.setTimeout(() => setIntroReady(true), 60);
    return () => window.clearTimeout(t);
  }, [intro]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateRepeats = () => {
      const width = el.clientWidth || 1200;
      const needed = Math.max(4, Math.ceil(width / 320) + 2);
      setRepeatCount(needed);
    };
    updateRepeats();
    const ro = new ResizeObserver(updateRepeats);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Subtle cursor-velocity modulation for marquee speed & skew
  useEffect(() => {
    if (prefersReducedMotion || activeIndex === null) return;
    let rafId = 0;
    const tick = () => {
      velocityRef.current *= 0.9;
      const track = marqueeRefs.current[activeIndex];
      if (track) {
        const skew = Math.max(
          -6,
          Math.min(6, velocityRef.current * 0.12 * stretch)
        );
        track.style.setProperty('--twd-marquee-skew', `${skew.toFixed(2)}deg`);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeIndex, prefersReducedMotion, stretch]);

  const handlePointerEnter = useCallback(
    (index: number, e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const edge = getEdgeDirection(e.clientY, rect);
      setEntryEdges((prev) => ({ ...prev, [index]: edge }));
      setActiveIndex(index);
      lastMouseXRef.current = e.clientX;
    },
    []
  );

  const handlePointerMove = useCallback(
    (index: number, e: React.MouseEvent<HTMLDivElement>) => {
      if (prefersReducedMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const relY = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;

      const dx = e.clientX - lastMouseXRef.current;
      lastMouseXRef.current = e.clientX;
      velocityRef.current = velocityRef.current * 0.6 + dx * 0.4;

      setRowOffsets((prev) => ({
        ...prev,
        [index]: {
          x: relX * 18 * magnet,
          y: relY * 12 * followCursor,
        },
      }));
    },
    [prefersReducedMotion, magnet, followCursor]
  );

  const handlePointerLeave = useCallback(
    (index: number, e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const edge = getEdgeDirection(e.clientY, rect);
      setExitEdges((prev) => ({ ...prev, [index]: edge }));
      setActiveIndex((cur) => (cur === index ? null : cur));
      setRowOffsets((prev) => ({ ...prev, [index]: { x: 0, y: 0 } }));
    },
    []
  );

  const imageShapeClass = useMemo(() => {
    if (imageShape === 'pill') return 'rounded-full';
    if (imageShape === 'rounded') return 'rounded-2xl';
    return 'rounded-none';
  }, [imageShape]);

  const alignClass = useMemo(() => {
    if (align === 'left') return 'justify-start text-left';
    if (align === 'right') return 'justify-end text-right';
    return 'justify-center text-center';
  }, [align]);

  const marqueeDurationSec = Math.max(
    7,
    Math.round(900 / Math.max(12, speed))
  );

  return (
    <div
      ref={containerRef}
      style={{ backgroundColor: bgColor, color: textColor }}
      className={`w-full h-full flex flex-col overflow-hidden select-none ${className}`}
    >
      {items.map((item, idx) => {
        const isActive = activeIndex === idx;
        const isDimmed = dimInactive && activeIndex !== null && !isActive;
        const edge = isActive
          ? entryEdges[idx] || 'top'
          : exitEdges[idx] || 'bottom';
        const rowDir =
          direction === 'alternate'
            ? idx % 2 === 0
              ? 'left'
              : 'right'
            : direction;
        const offset = rowOffsets[idx] || { x: 0, y: 0 };

        const overlayTransform = isActive
          ? 'translate3d(0, 0%, 0)'
          : edge === 'top'
            ? 'translate3d(0, -101%, 0)'
            : 'translate3d(0, 101%, 0)';

        const optimizedImg = item.image.startsWith('/images/')
          ? `/_next/image?url=${encodeURIComponent(item.image)}&w=640&q=75`
          : item.image;

        return (
          <div
            key={`${item.label}-${idx}`}
            onMouseEnter={(e) => handlePointerEnter(idx, e)}
            onMouseMove={(e) => handlePointerMove(idx, e)}
            onMouseLeave={(e) => handlePointerLeave(idx, e)}
            style={{
              borderTop:
                dividers && idx > 0 ? `1px solid ${borderColor}` : 'none',
              opacity: !introReady ? 0 : isDimmed ? 0.38 : 1,
              transform: !introReady
                ? 'translate3d(0, 18px, 0)'
                : 'translate3d(0, 0, 0)',
              transition: `opacity ${duration}s cubic-bezier(0.22, 1, 0.36, 1), transform ${duration}s cubic-bezier(0.22, 1, 0.36, 1)`,
            }}
            className="relative flex-1 min-h-[68px] overflow-hidden"
          >
            {/* Base Resting Row */}
            <a
              href={item.link}
              onClick={(e) => {
                if (onItemClick) {
                  onItemClick(item, idx, e);
                }
              }}
              className={`relative z-10 w-full h-full px-5 sm:px-10 lg:px-14 flex items-center ${alignClass} gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C59B27]`}
            >
              <div
                style={{
                  transform: prefersReducedMotion
                    ? undefined
                    : `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)`,
                  transition: 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className={`w-full max-w-6xl mx-auto flex items-center ${
                  align === 'center'
                    ? 'justify-between sm:justify-center sm:gap-8'
                    : 'justify-between gap-4'
                }`}
              >
                {showIndex ? (
                  <span className="text-[11px] sm:text-xs font-sans tracking-[0.2em] opacity-60 tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                ) : null}

                <div className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-4 min-w-0">
                  <span className="font-serif text-2xl sm:text-4xl md:text-[2.65rem] leading-none font-normal tracking-tight truncate">
                    {item.label}
                  </span>
                  {item.meta ? (
                    <span className="text-[11px] sm:text-xs font-sans uppercase tracking-[0.16em] opacity-70 truncate">
                      {item.meta}
                    </span>
                  ) : null}
                </div>

                {showArrow ? (
                  <ArrowUpRight
                    className="w-5 h-5 sm:w-6 sm:h-6 shrink-0 opacity-75 transition-transform duration-300"
                    strokeWidth={1.6}
                  />
                ) : null}
              </div>
            </a>

            {/* Hover Flowing Marquee Ribbon */}
            <div
              aria-hidden="true"
              style={{
                backgroundColor: marqueeBgColor,
                color: marqueeTextColor,
                transform: overlayTransform,
                transition: prefersReducedMotion
                  ? 'none'
                  : `transform ${duration}s cubic-bezier(0.22, 1, 0.36, 1)`,
              }}
              className="pointer-events-none absolute inset-0 z-20 flex items-center overflow-hidden"
            >
              <div
                ref={(el) => {
                  marqueeRefs.current[idx] = el;
                }}
                style={{
                  animation: prefersReducedMotion
                    ? 'none'
                    : `${
                        rowDir === 'right'
                          ? 'twdFlowingMarqueeRight'
                          : 'twdFlowingMarqueeLeft'
                      } ${marqueeDurationSec}s linear infinite`,
                  transform: 'skewX(var(--twd-marquee-skew, 0deg))',
                }}
                className="flex items-center w-max will-change-transform"
              >
                {Array.from({ length: repeatCount }).map((_, repIdx) => (
                  <div
                    key={repIdx}
                    className="flex items-center gap-6 sm:gap-8 pr-6 sm:pr-8 shrink-0"
                  >
                    <span className="font-serif italic text-2xl sm:text-4xl md:text-[2.65rem] leading-none tracking-tight whitespace-nowrap">
                      {item.label}
                    </span>
                    {item.meta ? (
                      <span className="text-[11px] sm:text-xs font-sans uppercase tracking-[0.18em] opacity-80 whitespace-nowrap">
                        {item.meta}
                      </span>
                    ) : null}
                    <div
                      className={`relative w-24 sm:w-32 h-11 sm:h-14 overflow-hidden shrink-0 border border-[#C59B27]/40 ${imageShapeClass}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={optimizedImg}
                        alt=""
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })}

      <style jsx>{`
        @keyframes twdFlowingMarqueeLeft {
          0% {
            transform: translate3d(0, 0, 0) skewX(var(--twd-marquee-skew, 0deg));
          }
          100% {
            transform: translate3d(-50%, 0, 0)
              skewX(var(--twd-marquee-skew, 0deg));
          }
        }
        @keyframes twdFlowingMarqueeRight {
          0% {
            transform: translate3d(-50%, 0, 0)
              skewX(var(--twd-marquee-skew, 0deg));
          }
          100% {
            transform: translate3d(0, 0, 0) skewX(var(--twd-marquee-skew, 0deg));
          }
        }
      `}</style>
    </div>
  );
}

export default FlowingMenu;
