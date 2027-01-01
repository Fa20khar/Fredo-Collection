import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useReducedMotion } from '../../hooks/useMotionPrefs';

interface FlyingItem {
  id: number;
  imageSrc: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  size: number;
}

interface FlyToCartContextType {
  flyToCart: (sourceEl: HTMLElement | null, imageSrc: string) => void;
  cartPulseKey: number;
}

const FlyToCartContext = createContext<FlyToCartContextType>({
  flyToCart: () => {},
  cartPulseKey: 0,
});

const FLY_DURATION = 0.56;
const FLY_EASE = [0.22, 1, 0.36, 1] as const;

export const FlyToCartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const reducedMotion = useReducedMotion();
  const [items, setItems] = useState<FlyingItem[]>([]);
  const [cartPulseKey, setCartPulseKey] = useState(0);
  const idCounter = useRef(1);

  const findVisibleCartTarget = (): HTMLElement | null => {
    const candidates = document.querySelectorAll<HTMLElement>('[data-cart-target="true"]');
    for (const el of candidates) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) return el;
    }
    return null;
  };

  const flyToCart = useCallback(
    (sourceEl: HTMLElement | null, imageSrc: string) => {
      // Never block or delay cart updates; skip animation on reduced motion
      if (reducedMotion) {
        setCartPulseKey((k) => k + 1);
        return;
      }

      const targetEl = findVisibleCartTarget();
      if (!targetEl || !imageSrc) {
        setCartPulseKey((k) => k + 1);
        return;
      }

      const targetRect = targetEl.getBoundingClientRect();
      const sourceRect = sourceEl?.getBoundingClientRect();
      const size = 56;

      const startX = sourceRect
        ? sourceRect.left + sourceRect.width / 2 - size / 2
        : window.innerWidth / 2 - size / 2;
      const startY = sourceRect
        ? sourceRect.top + sourceRect.height / 2 - size / 2
        : window.innerHeight / 2 - size / 2;
      const endX = targetRect.left + targetRect.width / 2 - size / 2;
      const endY = targetRect.top + targetRect.height / 2 - size / 2;

      const id = idCounter.current++;
      setItems((prev) => [...prev.slice(-3), { id, imageSrc, startX, startY, endX, endY, size }]);

      window.setTimeout(() => {
        setCartPulseKey((k) => k + 1);
        setItems((prev) => prev.filter((item) => item.id !== id));
      }, Math.round(FLY_DURATION * 1000));
    },
    [reducedMotion]
  );

  return (
    <FlyToCartContext.Provider value={{ flyToCart, cartPulseKey }}>
      {children}

      {/* GPU-accelerated non-interactive flight overlay */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[70] pointer-events-none overflow-hidden no-print"
      >
        <AnimatePresence>
          {items.map((item) => {
            const dx = item.endX - item.startX;
            const dy = item.endY - item.startY;
            const arcLift = Math.min(-42, dy * 0.25 - 32);
            return (
              <motion.div
                key={item.id}
                initial={{
                  x: item.startX,
                  y: item.startY,
                  scale: 1,
                  opacity: 0.95,
                }}
                animate={{
                  x: [item.startX, item.startX + dx * 0.45, item.endX],
                  y: [item.startY, Math.min(item.startY, item.endY) + arcLift, item.endY],
                  scale: [1, 0.78, 0.28],
                  opacity: [0.95, 0.92, 0.25],
                }}
                exit={{ opacity: 0, scale: 0.2 }}
                transition={{ duration: FLY_DURATION, ease: FLY_EASE }}
                style={{ width: item.size, height: item.size }}
                className="fixed top-0 left-0 rounded-md overflow-hidden border-2 border-[#D4AF37] bg-white shadow-[0_12px_28px_-8px_rgba(2,44,34,0.45)] will-change-transform"
              >
                <img
                  src={item.imageSrc}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </FlyToCartContext.Provider>
  );
};

export const useFlyToCart = () => useContext(FlyToCartContext);
