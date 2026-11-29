'use client';

import React, { useRef } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';

interface MagneticButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  strength?: number;
  wrapperClassName?: string;
  children: React.ReactNode;
}

export function MagneticButton({
  strength = 0.22,
  wrapperClassName = 'inline-block',
  className = '',
  children,
  onMouseMove,
  onMouseLeave,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, { stiffness: 260, damping: 20, mass: 0.35 });
  const springY = useSpring(y, { stiffness: 260, damping: 20, mass: 0.35 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!prefersReducedMotion && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const offsetX = e.clientX - (rect.left + rect.width / 2);
      const offsetY = e.clientY - (rect.top + rect.height / 2);
      x.set(Math.max(-9, Math.min(9, offsetX * strength)));
      y.set(Math.max(-6, Math.min(6, offsetY * strength)));
    }
    onMouseMove?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    x.set(0);
    y.set(0);
    onMouseLeave?.(e);
  };

  return (
    <motion.div
      ref={ref}
      style={prefersReducedMotion ? undefined : { x: springX, y: springY }}
      className={wrapperClassName}
    >
      <button
        {...rest}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={className}
      >
        {children}
      </button>
    </motion.div>
  );
}
