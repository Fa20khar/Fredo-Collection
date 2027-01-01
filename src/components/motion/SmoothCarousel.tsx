import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface SmoothCarouselProps {
  children: React.ReactNode;
  ariaLabel?: string;
  className?: string;
  trackClassName?: string;
  showArrows?: boolean;
}

/**
 * Smooth horizontal carousel supporting touch swipe, mouse drag,
 * prev/next controls, keyboard navigation, and RTL direction.
 */
export const SmoothCarousel: React.FC<SmoothCarouselProps> = ({
  children,
  ariaLabel = 'Product carousel',
  className = '',
  trackClassName = '',
  showArrows = true,
}) => {
  const { isUrdu: isRTL } = useLanguage();
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragState = useRef({ active: false, startX: 0, startScroll: 0, moved: false });

  const updateBounds = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const current = Math.abs(el.scrollLeft);
    setCanPrev(current > 6);
    setCanNext(current < maxScroll - 6);
  }, []);

  useEffect(() => {
    updateBounds();
    const el = trackRef.current;
    if (!el) return;
    const ro = new ResizeObserver(updateBounds);
    ro.observe(el);
    window.addEventListener('resize', updateBounds);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateBounds);
    };
  }, [updateBounds, children]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.78));
    const sign = isRTL ? -direction : direction;
    el.scrollBy({ left: step * sign, behavior: 'smooth' });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Only use custom drag for mouse; touch devices use native momentum swipe
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = trackRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      startScroll: el.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active || !trackRef.current) return;
    const delta = e.clientX - dragState.current.startX;
    if (Math.abs(delta) > 5) dragState.current.moved = true;
    trackRef.current.scrollLeft = dragState.current.startScroll - delta;
  };

  const endDrag = () => {
    if (!dragState.current.active) return;
    dragState.current.active = false;
    setIsDragging(false);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragState.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      dragState.current.moved = false;
    }
  };

  return (
    <div className={`relative group/carousel ${className}`} role="region" aria-roledescription="carousel" aria-label={ariaLabel}>
      {showArrows && (canPrev || canNext) && (
        <>
          <button
            type="button"
            onClick={() => scrollByStep(-1)}
            disabled={!canPrev}
            aria-label="Previous items"
            className={`hidden sm:flex items-center justify-center absolute start-2 top-[38%] -translate-y-1/2 z-20 w-10 h-10 bg-white/95 border border-[#E6E3DA] hover:border-[#064E3B] text-[#0B0B0B] hover:text-[#064E3B] shadow-sm transition-all cursor-pointer ${
              canPrev ? 'opacity-90 hover:opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <ChevronLeft className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => scrollByStep(1)}
            disabled={!canNext}
            aria-label="Next items"
            className={`hidden sm:flex items-center justify-center absolute end-2 top-[38%] -translate-y-1/2 z-20 w-10 h-10 bg-white/95 border border-[#E6E3DA] hover:border-[#064E3B] text-[#0B0B0B] hover:text-[#064E3B] shadow-sm transition-all cursor-pointer ${
              canNext ? 'opacity-90 hover:opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <ChevronRight className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} />
          </button>
        </>
      )}

      <div
        ref={trackRef}
        onScroll={updateBounds}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={handleClickCapture}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            scrollByStep(1);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            scrollByStep(-1);
          }
        }}
        className={`flex overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-6 pb-2 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#064E3B] ${
          isDragging ? 'cursor-grabbing select-none' : 'scroll-smooth'
        } [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${trackClassName}`}
      >
        {children}
      </div>
    </div>
  );
};
