import React, { useRef, useCallback, useEffect } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { useCanHover, useReducedMotion } from '../../hooks/useMotionPrefs';

interface MagneticElementProps {
  children: React.ReactNode;
  /** Maximum pull distance in pixels (default 7px to prevent layout shift/excessive drift). */
  maxOffset?: number;
  /** Outer cursor proximity strength factor (0.15–0.45 recommended). */
  strength?: number;
  className?: string;
}

/**
 * Lightweight, compositor-only magnetic pull wrapper powered by spring physics.
 * Automatically disabled on touch-only devices and when prefers-reduced-motion is active.
 * Causes zero layout shifts (transforms only) and never interferes with clicks or focus.
 */
export const MagneticElement: React.FC<MagneticElementProps> = ({
  children,
  maxOffset = 7,
  strength = 0.28,
  className = '',
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canHover = useCanHover();
  const reducedMotion = useReducedMotion();
  const enabled = canHover && !reducedMotion;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const springX = useSpring(rawX, { stiffness: 280, damping: 20, mass: 0.4 });
  const springY = useSpring(rawY, { stiffness: 280, damping: 20, mass: 0.4 });

  const reset = useCallback(() => {
    rawX.set(0);
    rawY.set(0);
  }, [rawX, rawY]);

  useEffect(() => {
    if (!enabled) reset();
  }, [enabled, reset]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!enabled || e.pointerType === 'touch') return;
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const relX = e.clientX - (rect.left + rect.width / 2);
      const relY = e.clientY - (rect.top + rect.height / 2);

      const clampedX = Math.max(-maxOffset, Math.min(maxOffset, relX * strength));
      const clampedY = Math.max(-maxOffset, Math.min(maxOffset, relY * strength));

      rawX.set(clampedX);
      rawY.set(clampedY);
    },
    [enabled, maxOffset, strength, rawX, rawY]
  );

  if (!enabled) {
    return <div className={`inline-flex ${className}`}>{children}</div>;
  }

  return (
    <div
      ref={wrapRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
      className={`inline-flex ${className}`}
    >
      <motion.div
        style={{ x: springX, y: springY }}
        className="inline-flex w-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
};
