'use client';

import React, { useEffect, useRef, useState } from 'react';

export type FadeContentEffect =
  | 'fade'
  | 'rise'
  | 'slide-left'
  | 'slide-right'
  | 'scale'
  | 'focus'
  | 'mist'
  | 'unfold';

export interface FadeContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  effect?: FadeContentEffect;
  trigger?: 'scroll' | 'mount';
  blur?: number;
  duration?: number;
  delay?: number;
  ease?: string;
  stagger?: number;
  threshold?: number;
  once?: boolean;
  distance?: number;
  initialOpacity?: number;
  className?: string;
}

export function FadeContent({
  children,
  effect = 'mist',
  trigger = 'scroll',
  blur = 8,
  duration = 0.9,
  delay = 0,
  ease: _ease,
  stagger: _stagger,
  threshold = 0.05,
  once = true,
  distance: _distance,
  initialOpacity = 0,
  className = '',
  style,
  ...rest
}: FadeContentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    if (trigger === 'mount') {
      let rafId = 0;
      const timerId = window.setTimeout(() => {
        rafId = window.requestAnimationFrame(() => {
          setIsVisible(true);
        });
      }, 50);
      return () => {
        window.clearTimeout(timerId);
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }

    const el = containerRef.current;
    if (!el) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (once !== false) {
            observer.disconnect();
          }
        } else if (once === false) {
          setIsVisible(false);
        }
      },
      {
        threshold: Math.min(Math.max(0, threshold), 0.05),
        rootMargin: '0px 0px -30px 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [trigger, threshold, once]);

  const safeDuration = Math.max(0.5, Math.min(duration ?? 0.9, 1.1));
  const shouldBlur =
    effect === 'mist' ||
    effect === 'focus' ||
    (typeof blur === 'number' && blur > 0);
  const blurAmount =
    typeof blur === 'number' && blur > 0 ? Math.min(blur, 10) : 8;

  const transitionStyle: React.CSSProperties = {
    opacity: isVisible ? 1 : (initialOpacity ?? 0),
    transform: isVisible
      ? 'translate3d(0, 0, 0)'
      : 'translate3d(0, 18px, 0)',
    filter: isVisible
      ? 'blur(0px)'
      : shouldBlur
        ? `blur(${blurAmount}px)`
        : 'none',
    transitionProperty: 'opacity, transform, filter',
    transitionDuration: `${safeDuration}s`,
    transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
    transitionDelay: `${Math.max(0, delay ?? 0)}s`,
    willChange: isVisible ? 'auto' : 'opacity, transform, filter',
    ...style,
  };

  return (
    <div
      ref={containerRef}
      className={className}
      style={transitionStyle}
      {...rest}
    >
      {children}
    </div>
  );
}

export default FadeContent;
