import { useEffect, useState, useCallback, useRef } from 'react';
import { useReducedMotion as useMotionReduced } from 'motion/react';

/**
 * Returns true when the user prefers reduced motion.
 * Wraps motion/react's hook with a safe boolean fallback.
 */
export function useReducedMotion(): boolean {
  const prefersReduced = useMotionReduced();
  return Boolean(prefersReduced);
}

/**
 * Detects desktop pointer devices that support true hover (excludes touch-only devices).
 */
export function useCanHover(): boolean {
  const [canHover, setCanHover] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const handler = (e: MediaQueryListEvent) => setCanHover(e.matches);
    setCanHover(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    return undefined;
  }, []);

  return canHover;
}

interface VelocityTiltOptions {
  maxTilt?: number;
  perspective?: number;
  scale?: number;
}

/**
 * Subtle desktop-only 3D velocity tilt for luxury fashion cards.
 * Uses direct DOM style transforms via rAF to avoid React re-renders on pointer move.
 */
export function useVelocityTilt<T extends HTMLElement>({
  maxTilt = 4.5,
  perspective = 950,
  scale = 1.006,
}: VelocityTiltOptions = {}) {
  const ref = useRef<T | null>(null);
  const rafRef = useRef<number | null>(null);
  const reducedMotion = useReducedMotion();
  const canHover = useCanHover();
  const enabled = canHover && !reducedMotion;

  const reset = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const el = ref.current;
    if (!el) return;
    el.style.transition = 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 420ms cubic-bezier(0.16, 1, 0.3, 1)';
    el.style.transform = `perspective(${perspective}px) rotateX(0deg) rotateY(0deg) scale(1)`;
    el.style.boxShadow = '';
  }, [perspective]);

  const onPointerMove = useCallback(
    (e: React.PointerEvent<T>) => {
      if (!enabled || e.pointerType === 'touch') return;
      const el = ref.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const clampX = Math.max(0, Math.min(1, px));
      const clampY = Math.max(0, Math.min(1, py));

      const rotateY = (clampX - 0.5) * 2 * maxTilt;
      const rotateX = (0.5 - clampY) * 2 * maxTilt;
      const shadowX = -(clampX - 0.5) * 14;
      const shadowY = 10 + (0.5 - clampY) * 8;

      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      rafRef.current = window.requestAnimationFrame(() => {
        el.style.transition = 'transform 110ms ease-out, box-shadow 180ms ease-out';
        el.style.transform = `perspective(${perspective}px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale(${scale})`;
        el.style.boxShadow = `${shadowX.toFixed(1)}px ${shadowY.toFixed(1)}px 28px -14px rgba(2, 44, 34, 0.22)`;
      });
    },
    [enabled, maxTilt, perspective, scale]
  );

  const onPointerLeave = useCallback(() => {
    if (!enabled) return;
    reset();
  }, [enabled, reset]);

  useEffect(() => {
    if (!enabled) reset();
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [enabled, reset]);

  return {
    ref,
    tiltHandlers: enabled
      ? {
          onPointerMove,
          onPointerLeave,
          onPointerCancel: onPointerLeave,
        }
      : {},
    enabled,
  };
}
