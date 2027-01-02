import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useReducedMotion } from '../hooks/useMotionPrefs';

interface ProductGalleryProps {
  images: string[];
  productName: string;
  onSale?: boolean;
  discountPercent?: number;
  gender?: 'ladies' | 'gents';
  activeIndex?: number;
  onIndexChange?: (index: number) => void;
  className?: string;
}

export const ProductGallery: React.FC<ProductGalleryProps> = ({
  images,
  productName,
  onSale = false,
  discountPercent,
  gender = 'ladies',
  activeIndex,
  onIndexChange,
  className = '',
}) => {
  const [internalIndex, setInternalIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [zoomScale, setZoomScale] = useState(2.4);
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);
  const [fullscreenZoom, setFullscreenZoom] = useState(1);
  const [fullscreenPan, setFullscreenPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [mainImageLoaded, setMainImageLoaded] = useState(false);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const mainImgRef = useRef<HTMLImageElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const fsTouchRef = useRef<{ x: number; y: number; panX: number; panY: number; lastTap: number } | null>(null);
  const swipeHandledRef = useRef(false);
  const reducedMotion = useReducedMotion();

  const containerRef = useRef<HTMLDivElement>(null);
  const fallbackUrl =
    gender === 'ladies'
      ? '/images/ladies_bin_saeed.jpg'
      : '/images/gents_wool_shadar.jpg';

  const imageList = images.length > 0 ? images : [fallbackUrl];
  const selectedIndex =
    typeof activeIndex === 'number' && activeIndex >= 0 && activeIndex < imageList.length
      ? activeIndex
      : internalIndex;

  const setSelectedIndex = (next: number | ((prev: number) => number), dir?: 1 | -1) => {
    const resolved = typeof next === 'function' ? next(selectedIndex) : next;
    const bounded = ((resolved % imageList.length) + imageList.length) % imageList.length;
    if (dir) {
      setSlideDir(dir);
    } else if (bounded !== selectedIndex) {
      setSlideDir(bounded > selectedIndex ? 1 : -1);
    }
    setInternalIndex(bounded);
    onIndexChange?.(bounded);
  };

  const setSelectedIndexRef = useRef(setSelectedIndex);
  setSelectedIndexRef.current = setSelectedIndex;

  const currentImage = imageList[selectedIndex] || imageList[0];

  useEffect(() => {
    setInternalIndex(0);
  }, [images]);

  useEffect(() => {
    if (
      mainImgRef.current &&
      mainImgRef.current.complete &&
      mainImgRef.current.naturalWidth > 0 &&
      mainImgRef.current.getAttribute('src') === currentImage
    ) {
      setMainImageLoaded(true);
    } else {
      setMainImageLoaded(false);
    }
  }, [currentImage]);

  useEffect(() => {
    if (!isFullscreenOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreenOpen(false);
      } else if (e.key === 'ArrowRight') {
        setSelectedIndexRef.current((prev) => prev + 1, 1);
        setFullscreenZoom(1);
        setFullscreenPan({ x: 0, y: 0 });
      } else if (e.key === 'ArrowLeft') {
        setSelectedIndexRef.current((prev) => prev - 1, -1);
        setFullscreenZoom(1);
        setFullscreenPan({ x: 0, y: 0 });
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreenOpen]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomPos({ x, y });
  };

  const handlePrevImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedIndex((prev) => prev - 1, -1);
    setFullscreenZoom(1);
    setFullscreenPan({ x: 0, y: 0 });
  };

  const handleNextImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedIndex((prev) => prev + 1, 1);
    setFullscreenZoom(1);
    setFullscreenPan({ x: 0, y: 0 });
  };

  const handleMainTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    swipeHandledRef.current = false;
  };

  const handleMainTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || imageList.length <= 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      swipeHandledRef.current = true;
      if (dx < 0) {
        handleNextImage();
      } else {
        handlePrevImage();
      }
    }
  };

  const openFullscreen = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (swipeHandledRef.current) {
      swipeHandledRef.current = false;
      return;
    }
    setIsFullscreenOpen(true);
    setFullscreenZoom(1);
    setFullscreenPan({ x: 0, y: 0 });
  };

  const handleFullscreenMouseDown = (e: React.MouseEvent) => {
    if (fullscreenZoom <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - fullscreenPan.x, y: e.clientY - fullscreenPan.y });
  };

  const handleFullscreenMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || fullscreenZoom <= 1) return;
    setFullscreenPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleFullscreenMouseUp = () => setIsDragging(false);

  const handleFullscreenTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const now = Date.now();
    const lastTap = fsTouchRef.current?.lastTap || 0;
    if (now - lastTap < 280) {
      toggleFullscreenZoom();
      fsTouchRef.current = { x: 0, y: 0, panX: 0, panY: 0, lastTap: 0 };
      return;
    }
    fsTouchRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      panX: fullscreenPan.x,
      panY: fullscreenPan.y,
      lastTap: now,
    };
    if (fullscreenZoom > 1) setIsDragging(true);
  };

  const handleFullscreenTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!fsTouchRef.current || e.touches.length !== 1 || fullscreenZoom <= 1) return;
    const dx = e.touches[0].clientX - fsTouchRef.current.x;
    const dy = e.touches[0].clientY - fsTouchRef.current.y;
    setFullscreenPan({
      x: fsTouchRef.current.panX + dx,
      y: fsTouchRef.current.panY + dy,
    });
  };

  const handleFullscreenTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    setIsDragging(false);
    if (!fsTouchRef.current || fullscreenZoom > 1 || imageList.length <= 1) return;
    const dx = e.changedTouches[0].clientX - fsTouchRef.current.x;
    const dy = e.changedTouches[0].clientY - fsTouchRef.current.y;
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) handleNextImage();
      else handlePrevImage();
    }
  };

  const toggleFullscreenZoom = () => {
    if (fullscreenZoom === 1) {
      setFullscreenZoom(2.2);
    } else if (fullscreenZoom === 2.2) {
      setFullscreenZoom(3.2);
    } else {
      setFullscreenZoom(1);
      setFullscreenPan({ x: 0, y: 0 });
    }
  };

  return (
    <div className={`flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 ${className}`}>
      {/* Thumbnails: horizontal on mobile, sleek vertical rail on desktop/tablet */}
      {imageList.length > 1 && (
        <div
          className="flex sm:flex-col items-center gap-2.5 overflow-x-auto sm:overflow-y-auto sm:max-h-[640px] pb-1 sm:pb-0 sm:pr-0.5 shrink-0"
          role="tablist"
          aria-label="Product photos"
        >
          {imageList.map((img, idx) => (
            <button
              key={`${img}-${idx}`}
              type="button"
              role="tab"
              aria-selected={selectedIndex === idx}
              onClick={() => setSelectedIndex(idx)}
              onMouseEnter={() => setSelectedIndex(idx)}
              className={`relative w-18 h-22 sm:w-20 sm:h-24 overflow-hidden border transition-all shrink-0 bg-[#F8F7F2] cursor-pointer ${
                selectedIndex === idx
                  ? 'border-[#064E3B] ring-1 ring-[#064E3B] opacity-100'
                  : 'border-[#E6E3DA] opacity-70 hover:opacity-100 hover:border-[#064E3B]/60'
              }`}
              aria-label={`View photo ${idx + 1} of ${productName}`}
            >
              <img
                src={img}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.dataset.fallbackApplied) return;
                  img.dataset.fallbackApplied = '1';
                  img.src = fallbackUrl;
                }}
                alt={`${productName} thumbnail ${idx + 1}`}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover object-top"
              />
            </button>
          ))}
        </div>
      )}

      {/* Main High-Resolution Stage */}
      <div className="flex-1 min-w-0">
        <div
          ref={containerRef}
          onMouseMove={handleMouseMove}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onTouchStart={handleMainTouchStart}
          onTouchEnd={handleMainTouchEnd}
          onClick={openFullscreen}
          className="group relative aspect-3/4 w-full overflow-hidden bg-[#F8F7F2] border border-[#E6E3DA] select-none cursor-crosshair touch-pan-y"
          title="Hover to magnify fabric detail · Click for full resolution"
        >
          {!mainImageLoaded && (
            <div
              aria-hidden="true"
              className="absolute inset-0 velmora-shimmer pointer-events-none z-0"
            />
          )}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.img
              ref={mainImgRef}
              key={currentImage}
              src={currentImage}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: slideDir * 24 }}
              animate={{ opacity: mainImageLoaded ? 1 : 0, x: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -slideDir * 24 }}
              transition={{ duration: reducedMotion ? 0.05 : 0.28, ease: [0.16, 1, 0.3, 1] }}
              onLoad={() => setMainImageLoaded(true)}
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fallbackApplied) {
                  img.dataset.fallbackApplied = '1';
                  img.src = fallbackUrl;
                }
                setMainImageLoaded(true);
              }}
              alt={`${productName} view ${selectedIndex + 1}`}
              referrerPolicy="no-referrer"
              style={{
                transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                transform: isHovered ? `scale(${zoomScale})` : 'scale(1)',
                transition: isHovered
                  ? 'transform 0.08s ease-out'
                  : 'transform 0.25s ease-out',
              }}
              className="w-full h-full object-cover object-top will-change-transform pointer-events-none"
            />
          </AnimatePresence>

          {/* Minimal Sale / Discount Tag */}
          {onSale && (
            <div className="absolute top-3.5 left-3.5 z-10 pointer-events-none">
              <span className="text-[10px] font-semibold px-2.5 py-1 bg-[#9B1C1C] text-white uppercase tracking-[0.16em]">
                {discountPercent && discountPercent > 0 ? `Save ${discountPercent}%` : 'Sale'}
              </span>
            </div>
          )}

          {/* Top-right Zoom Controls + Fullscreen Expand */}
          <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1.5">
            <div
              className={`hidden sm:flex items-center gap-1 bg-black/70 backdrop-blur-xs text-white p-1 transition-opacity duration-200 ${
                isHovered ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {[2.0, 2.6, 3.2].map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setZoomScale(level)}
                  className={`px-1.5 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer tabular-nums ${
                    zoomScale === level
                      ? 'bg-[#D4AF37] text-[#022C22]'
                      : 'text-neutral-200 hover:text-white'
                  }`}
                >
                  {level}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={openFullscreen}
              className="p-2.5 bg-black/65 hover:bg-black/85 text-white backdrop-blur-xs transition-colors cursor-pointer"
              aria-label="Open fullscreen image viewer"
              title="Expand to Fullscreen"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

          {/* Prev / Next arrows */}
          {imageList.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrevImage}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 bg-white/90 hover:bg-white text-[#0B0B0B] sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextImage}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 bg-white/90 hover:bg-white text-[#0B0B0B] sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 cursor-pointer"
                aria-label="Next photo"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Bottom hint & counter */}
          <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium backdrop-blur-xs transition-colors ${
                isHovered ? 'bg-[#064E3B]/92 text-[#F8F7F2]' : 'bg-black/55 text-white/95'
              }`}
            >
              <ZoomIn className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span className="hidden sm:inline">
                {isHovered ? `${zoomScale}x Magnifier · Move to pan` : 'Hover to zoom · Click fullscreen'}
              </span>
              <span className="sm:hidden">
                {imageList.length > 1 ? 'Swipe photos · Tap fullscreen' : 'Tap to view fullscreen'}
              </span>
            </div>

            {imageList.length > 1 && (
              <span className="text-[11px] font-medium bg-black/55 text-white px-2.5 py-1 tabular-nums">
                {selectedIndex + 1} / {imageList.length}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      {isFullscreenOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/95 backdrop-blur-md"
          onClick={() => setIsFullscreenOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} fullscreen gallery`}
        >
          <div
            className="flex items-center justify-between gap-4 px-4 sm:px-6 py-4 border-b border-white/10 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0 flex items-center gap-3">
              <span className="font-serif text-base sm:text-lg truncate">{productName}</span>
              <span className="text-xs text-neutral-300 tabular-nums shrink-0">
                {selectedIndex + 1} / {imageList.length}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleFullscreenZoom}
                className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer"
              >
                {fullscreenZoom > 1 ? (
                  <>
                    <ZoomOut className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{fullscreenZoom}x Reset</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Zoom</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreenOpen(false)}
                className="p-2 bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                aria-label="Close fullscreen view"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className={`flex-1 relative flex items-center justify-center p-4 overflow-hidden select-none ${
              fullscreenZoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
            }`}
            onClick={(e) => {
              e.stopPropagation();
              if (fullscreenZoom === 1) toggleFullscreenZoom();
            }}
            onMouseDown={handleFullscreenMouseDown}
            onMouseMove={handleFullscreenMouseMove}
            onMouseUp={handleFullscreenMouseUp}
            onMouseLeave={handleFullscreenMouseUp}
            onTouchStart={handleFullscreenTouchStart}
            onTouchMove={handleFullscreenTouchMove}
            onTouchEnd={handleFullscreenTouchEnd}
          >
            <img
              src={currentImage}
              onError={(e) => {
                const img = e.currentTarget;
                if (img.dataset.fallbackApplied) return;
                img.dataset.fallbackApplied = '1';
                img.src = fallbackUrl;
              }}
              alt={productName}
              referrerPolicy="no-referrer"
              style={{
                transform: `scale(${fullscreenZoom}) translate(${fullscreenPan.x / fullscreenZoom}px, ${fullscreenPan.y / fullscreenZoom}px)`,
                transition: isDragging ? 'none' : 'transform 0.2s ease-out',
                maxHeight: '78vh',
              }}
              className="max-w-full object-contain will-change-transform"
              draggable={false}
            />

            {imageList.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevImage}
                  className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 p-3 bg-white/15 hover:bg-white/30 text-white backdrop-blur-md transition-colors cursor-pointer"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={handleNextImage}
                  className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 p-3 bg-white/15 hover:bg-white/30 text-white backdrop-blur-md transition-colors cursor-pointer"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>

          {imageList.length > 1 && (
            <div
              className="py-3 px-4 sm:px-6 border-t border-white/10 flex items-center justify-center gap-2.5 overflow-x-auto bg-black/50"
              onClick={(e) => e.stopPropagation()}
            >
              {imageList.map((img, idx) => (
                <button
                  key={`${img}-fs-${idx}`}
                  type="button"
                  onClick={() => {
                    setSelectedIndex(idx);
                    setFullscreenZoom(1);
                    setFullscreenPan({ x: 0, y: 0 });
                  }}
                  className={`w-14 h-16 overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                    selectedIndex === idx
                      ? 'border-[#D4AF37] opacity-100'
                      : 'border-white/20 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.dataset.fallbackApplied) return;
                      img.dataset.fallbackApplied = '1';
                      img.src = fallbackUrl;
                    }}
                    alt={`View ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
