import React, { useEffect, useRef, useState, useCallback, useId } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, Check, AlertCircle, X } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useMotionPrefs';

const LUXURY_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/* ==========================================================================
 * 2. SKELETON HANDOFF
 * ========================================================================== */

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`velmora-shimmer rounded-[2px] ${className}`}
  />
);

export const SkeletonProductCard: React.FC = () => (
  <div
    aria-hidden="true"
    className="flex flex-col bg-white border border-[#E6E3DA] overflow-hidden"
  >
    <div className="aspect-3/4 w-full velmora-shimmer" />
    <div className="p-4 flex flex-col gap-3">
      <div className="h-2.5 w-20 velmora-shimmer rounded-[2px]" />
      <div className="space-y-1.5">
        <div className="h-4 w-11/12 velmora-shimmer rounded-[2px]" />
        <div className="h-4 w-2/3 velmora-shimmer rounded-[2px]" />
      </div>
      <div className="pt-3 border-t border-[#E6E3DA] flex items-center justify-between">
        <div className="h-4 w-20 velmora-shimmer rounded-[2px]" />
        <div className="h-3 w-14 velmora-shimmer rounded-[2px]" />
      </div>
    </div>
  </div>
);

interface ShimmerImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  wrapperClassName?: string;
  fallbackSrc?: string;
  showSkeletonWhenEmpty?: boolean;
}

/**
 * Image wrapper that displays a subtle shimmer skeleton ONLY while an image
 * is genuinely loading (never adds artificial delays) and fades in smoothly.
 */
export const ShimmerImage: React.FC<ShimmerImageProps> = ({
  src,
  fallbackSrc,
  alt = '',
  className = '',
  wrapperClassName = '',
  onLoad,
  onError,
  showSkeletonWhenEmpty = false,
  ...props
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [currentSrc, setCurrentSrc] = useState<string | undefined>(src);
  const [loaded, setLoaded] = useState<boolean>(false);
  const [hasFailed, setHasFailed] = useState<boolean>(false);

  useEffect(() => {
    setCurrentSrc(src);
    setHasFailed(false);
    // Avoid flash if the browser already has the image cached synchronously
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0 && imgRef.current.getAttribute('src') === src) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [currentSrc]);

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    setLoaded(true);
    onLoad?.(e);
  };

  const handleError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (fallbackSrc && currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
      setLoaded(false);
    } else {
      setHasFailed(true);
      setLoaded(true);
    }
    onError?.(e);
  };

  if (hasFailed || (!currentSrc && !showSkeletonWhenEmpty)) {
    return (
      <div
        className={`relative bg-gradient-to-br from-[#064E3B] to-[#022C22] text-[#F8F7F2] flex flex-col items-center justify-center p-4 text-center ${wrapperClassName} ${className}`}
      >
        <span className="font-serif text-xs tracking-[0.26em] uppercase text-[#D4AF37]">
          FAVRIXA
        </span>
        {alt && <span className="text-[10px] text-[#F8F7F2]/75 mt-1 line-clamp-1">{alt}</span>}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${wrapperClassName}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 velmora-shimmer z-0 transition-opacity duration-300"
        />
      )}
      {currentSrc && (
        <img
          ref={imgRef}
          src={currentSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          onLoad={handleLoad}
          onError={handleError}
          className={`${className} transition-opacity duration-300 ease-out ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
          {...props}
        />
      )}
    </div>
  );
};

/* ==========================================================================
 * 3. TAB PILL GLIDE
 * ========================================================================== */

export interface TabOption<T extends string> {
  id: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  ariaLabel?: string;
}

interface AnimatedTabPillProps<T extends string> {
  tabs: ReadonlyArray<TabOption<T>>;
  activeTab: T;
  onChange: (id: T) => void;
  layoutId: string;
  ariaLabel: string;
  variant?: 'pill' | 'underline' | 'segmented';
  tone?: 'light' | 'dark';
  className?: string;
  buttonClassName?: string;
}

export function AnimatedTabPill<T extends string>({
  tabs,
  activeTab,
  onChange,
  layoutId,
  ariaLabel,
  variant = 'pill',
  tone = 'light',
  className = '',
  buttonClassName = '',
}: AnimatedTabPillProps<T>) {
  const reducedMotion = useReducedMotion();
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    const isRtl =
      typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    let nextIndex = -1;
    if (e.key === (isRtl ? 'ArrowLeft' : 'ArrowRight')) {
      nextIndex = (index + 1) % tabs.length;
    } else if (e.key === (isRtl ? 'ArrowRight' : 'ArrowLeft')) {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = tabs.length - 1;
    }
    if (nextIndex >= 0) {
      e.preventDefault();
      onChange(tabs[nextIndex].id);
      btnRefs.current[nextIndex]?.focus();
    }
  };

  const springTransition = reducedMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, stiffness: 420, damping: 34, mass: 0.85 };

  if (variant === 'underline') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={`flex items-center gap-6 border-b border-[#E6E3DA] overflow-x-auto ${className}`}
      >
        {tabs.map((tab, idx) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                btnRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={tab.ariaLabel}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(tab.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`relative inline-flex items-center gap-2 pb-3 text-xs font-semibold uppercase tracking-[0.12em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active ? 'text-[#064E3B]' : 'text-[#6B7280] hover:text-[#0B0B0B]'
              } ${buttonClassName}`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge}
              {active && (
                <motion.span
                  layoutId={layoutId}
                  transition={springTransition}
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#D4AF37]"
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === 'segmented') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={`grid bg-[#F8F7F2] p-1 border border-[#E6E3DA] ${className}`}
        style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
      >
        {tabs.map((tab, idx) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                btnRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={tab.ariaLabel}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(tab.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`fx-btn-tactile relative py-2 px-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer z-0 ${
                active ? 'text-white' : 'text-[#0B0B0B] hover:text-[#064E3B]'
              } ${buttonClassName}`}
            >
              {active && (
                <motion.span
                  layoutId={layoutId}
                  transition={springTransition}
                  className="absolute inset-0 bg-[#064E3B] shadow-[inset_0_1.1px_0_rgba(255,255,255,0.24),inset_0_-1px_0_rgba(0,0,0,0.26),0_3px_10px_-3px_rgba(2,44,34,0.34)] -z-10"
                />
              )}
              <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex flex-wrap items-center gap-1.5 ${className}`}
    >
      {tabs.map((tab, idx) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={tab.ariaLabel}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`fx-btn-tactile relative px-4 py-2 text-[11px] font-semibold tracking-[0.14em] uppercase whitespace-nowrap border transition-colors cursor-pointer z-0 ${
              tone === 'dark'
                ? active
                  ? 'text-[#022C22] border-[#D4AF37]'
                  : 'text-white/85 border-white/25 hover:border-white/60 bg-white/5'
                : active
                  ? 'text-white border-[#064E3B]'
                  : 'text-[#0B0B0B] border-[#E6E3DA] hover:border-[#064E3B]/70 bg-white shadow-[inset_0_1.1px_0_rgba(255,255,255,0.92)]'
            } ${buttonClassName}`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={springTransition}
                className={
                  tone === 'dark'
                    ? 'absolute inset-0 bg-[#D4AF37] shadow-[inset_0_1.1px_0_rgba(255,252,235,0.72),inset_0_-1px_0_rgba(112,82,12,0.34),0_4px_12px_-3px_rgba(0,0,0,0.28)] -z-10'
                    : 'absolute inset-0 bg-[#064E3B] shadow-[inset_0_1.1px_0_rgba(255,255,255,0.24),inset_0_-1px_0_rgba(0,0,0,0.26),0_4px_12px_-4px_rgba(2,44,34,0.36)] -z-10'
                }
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ==========================================================================
 * 4. TOGGLE SQUASH
 * ========================================================================== */

interface ToggleSquashSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export const ToggleSquashSwitch: React.FC<ToggleSquashSwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className = '',
}) => {
  const reducedMotion = useReducedMotion();
  const [pulseKey, setPulseKey] = useState(0);

  const handleToggle = () => {
    if (disabled) return;
    setPulseKey((k) => k + 1);
    onChange(!checked);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={handleToggle}
      className={`group inline-flex items-center gap-2.5 text-left disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${className}`}
    >
      <motion.span
        key={pulseKey}
        initial={reducedMotion || pulseKey === 0 ? false : { scaleX: 1.08, scaleY: 0.9 }}
        animate={{ scaleX: 1, scaleY: 1 }}
        transition={
          reducedMotion
            ? { duration: 0.01 }
            : { type: 'spring', stiffness: 520, damping: 24, mass: 0.7 }
        }
        className={`relative inline-flex h-5.5 w-10 shrink-0 items-center rounded-full border transition-colors duration-200 ${
          checked
            ? 'bg-[#064E3B] border-[#064E3B]'
            : 'bg-[#E6E3DA] border-[#D7D3C8] group-hover:border-[#064E3B]/50'
        }`}
      >
        <motion.span
          layout
          transition={
            reducedMotion
              ? { duration: 0.01 }
              : { type: 'spring', stiffness: 600, damping: 32 }
          }
          className={`inline-block h-4 w-4 rounded-full shadow-xs ${
            checked
              ? 'bg-[#D4AF37] translate-x-[19px]'
              : 'bg-white translate-x-[2px]'
          }`}
        />
      </motion.span>
      <span className="min-w-0">
        <span className="block text-xs font-medium text-[#0B0B0B]">{label}</span>
        {description && (
          <span className="block text-[11px] text-[#6B7280]">{description}</span>
        )}
      </span>
    </button>
  );
};

interface SquashButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  squashKey: string | number | boolean;
  children: React.ReactNode;
}

/**
 * Lightweight squash-and-release wrapper for compact toggle controls (e.g. language switch).
 */
export const SquashTrigger: React.FC<SquashButtonProps> = ({
  squashKey,
  children,
  className = '',
  onClick,
  ...props
}) => {
  const reducedMotion = useReducedMotion();
  const [tapCount, setTapCount] = useState(0);

  return (
    <motion.button
      type="button"
      onClick={(e) => {
        setTapCount((c) => c + 1);
        onClick?.(e);
      }}
      whileTap={reducedMotion ? undefined : { scaleX: 1.07, scaleY: 0.91 }}
      transition={
        reducedMotion
          ? { duration: 0.01 }
          : { type: 'spring', stiffness: 520, damping: 22 }
      }
      className={className}
      data-squash-state={String(squashKey)}
      data-tap-count={tapCount}
      {...(props as Omit<React.ComponentProps<typeof motion.button>, 'children'>)}
    >
      {children}
    </motion.button>
  );
};

/* ==========================================================================
 * 5. ORIGIN-AWARE MENU
 * ========================================================================== */

export interface OriginMenuItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  onSelect: () => void;
}

interface OriginAwareMenuProps {
  trigger: (props: {
    ref: React.RefObject<HTMLButtonElement | null>;
    isOpen: boolean;
    onClick: () => void;
    'aria-expanded': boolean;
    'aria-haspopup': 'menu';
    'aria-controls': string;
  }) => React.ReactNode;
  title?: string;
  items: OriginMenuItem[];
  align?: 'start' | 'end';
  className?: string;
}

export const OriginAwareMenu: React.FC<OriginAwareMenuProps> = ({
  trigger,
  title,
  items,
  align = 'start',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [origin, setOrigin] = useState<string>('top left');
  const [shiftClass, setShiftClass] = useState<string>(align === 'end' ? 'right-0' : 'left-0');
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();
  const reducedMotion = useReducedMotion();

  const updatePosition = useCallback(() => {
    const mobile = window.innerWidth < 640;
    setIsMobile(mobile);
    const el = triggerRef.current;
    if (!el || mobile) return;
    const rect = el.getBoundingClientRect();
    const spaceRight = window.innerWidth - rect.left;
    const shouldAlignEnd = align === 'end' || spaceRight < 260;
    setShiftClass(shouldAlignEnd ? 'right-0' : 'left-0');
    setOrigin(shouldAlignEnd ? 'top right' : 'top left');
  }, [align]);

  const closeMenu = useCallback((restoreFocus = false) => {
    setIsOpen(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }, []);

  const toggleMenu = useCallback(() => {
    if (!isOpen) {
      updatePosition();
      setIsOpen(true);
    } else {
      closeMenu(false);
    }
  }, [isOpen, updatePosition, closeMenu]);

  useEffect(() => {
    if (!isOpen) return;
    const onResize = () => updatePosition();
    const onPointerDown = (e: Event) => {
      const target = e.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        closeMenu(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu(true);
      }
    };

    window.addEventListener('resize', onResize);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('resize', onResize);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, updatePosition, closeMenu]);

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      {trigger({
        ref: triggerRef,
        isOpen,
        onClick: toggleMenu,
        'aria-expanded': isOpen,
        'aria-haspopup': 'menu',
        'aria-controls': menuId,
      })}

      <AnimatePresence>
        {isOpen && !isMobile && (
          <motion.div
            id={menuId}
            role="menu"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -6 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.2, ease: LUXURY_EASE }}
            style={{ transformOrigin: origin }}
            className={`absolute top-full mt-2 w-60 max-w-[calc(100vw-2rem)] bg-white border border-[#E6E3DA] shadow-[0_18px_40px_-18px_rgba(2,44,34,0.28)] z-50 py-1.5 ${shiftClass}`}
          >
            {title && (
              <div className="px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C5A45A] border-b border-[#E6E3DA] mb-1">
                {title}
              </div>
            )}
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  closeMenu(false);
                  item.onSelect();
                }}
                className="w-full text-left px-4 py-2.5 flex items-start gap-3 hover:bg-[#F8F7F2] transition-colors cursor-pointer group"
              >
                {item.icon && (
                  <span className="mt-0.5 text-[#064E3B] group-hover:text-[#C5A45A] transition-colors shrink-0">
                    {item.icon}
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block text-xs font-semibold tracking-[0.08em] uppercase text-[#0B0B0B] group-hover:text-[#064E3B] transition-colors">
                    {item.label}
                  </span>
                  {item.description && (
                    <span className="block text-[11px] text-[#6B7280] mt-0.5 leading-snug">
                      {item.description}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile bottom sheet */}
      <AnimatePresence>
        {isOpen && isMobile && (
          <div className="fixed inset-0 z-50 sm:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0.01 : 0.2 }}
              onClick={() => closeMenu(false)}
              className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            />
            <motion.div
              id={menuId}
              role="menu"
              initial={reducedMotion ? { opacity: 0 } : { y: '100%' }}
              animate={reducedMotion ? { opacity: 1 } : { y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { y: '100%' }}
              transition={{ duration: reducedMotion ? 0.01 : 0.28, ease: LUXURY_EASE }}
              className="fixed inset-x-0 bottom-0 bg-white border-t border-[#E6E3DA] z-50 pb-6 pt-3 px-4 max-h-[75vh] overflow-y-auto"
            >
              <div className="w-10 h-1 bg-[#E6E3DA] rounded-full mx-auto mb-3" />
              <div className="flex items-center justify-between pb-3 border-b border-[#E6E3DA] mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#064E3B]">
                  {title || 'Menu'}
                </span>
                <button
                  type="button"
                  onClick={() => closeMenu(true)}
                  className="p-2 text-[#6B7280] hover:text-[#0B0B0B] cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="divide-y divide-[#E6E3DA]">
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeMenu(false);
                      item.onSelect();
                    }}
                    className="w-full text-left py-3.5 px-2 flex items-center gap-3 active:bg-[#F8F7F2] cursor-pointer"
                  >
                    {item.icon && <span className="text-[#064E3B] shrink-0">{item.icon}</span>}
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#0B0B0B]">
                        {item.label}
                      </span>
                      {item.description && (
                        <span className="block text-[11px] text-[#6B7280] mt-0.5">
                          {item.description}
                        </span>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ==========================================================================
 * 6. BUTTON TO PROGRESS
 * ========================================================================== */

export type ButtonStatus = 'idle' | 'loading' | 'success' | 'error';

interface AnimatedButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  status?: ButtonStatus;
  loadingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export const AnimatedButton: React.FC<AnimatedButtonProps> = ({
  status = 'idle',
  loadingLabel = 'Working...',
  successLabel = 'Done',
  errorLabel = 'Try Again',
  icon,
  children,
  disabled,
  className = '',
  ...props
}) => {
  const reducedMotion = useReducedMotion();
  const isBusy = status === 'loading';

  const content =
    status === 'loading' ? (
      <span className="inline-flex items-center justify-center gap-2">
        <Loader2 className={`w-4 h-4 ${reducedMotion ? '' : 'animate-spin'} text-[#D4AF37]`} />
        <span>{loadingLabel}</span>
      </span>
    ) : status === 'success' ? (
      <span className="inline-flex items-center justify-center gap-2">
        <Check className="w-4 h-4 text-[#D4AF37]" />
        <span>{successLabel}</span>
      </span>
    ) : status === 'error' ? (
      <span className="inline-flex items-center justify-center gap-2">
        <AlertCircle className="w-4 h-4" />
        <span>{errorLabel}</span>
      </span>
    ) : (
      <span className="inline-flex items-center justify-center gap-2">
        {icon}
        <span>{children}</span>
      </span>
    );

  return (
    <button
      disabled={disabled || isBusy}
      aria-busy={isBusy}
      className={`fx-btn-tactile relative overflow-hidden transition-colors cursor-pointer disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={status}
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.16, ease: LUXURY_EASE }}
          className="inline-flex items-center justify-center w-full"
        >
          {content}
        </motion.span>
      </AnimatePresence>
    </button>
  );
};

/* ==========================================================================
 * 8. HOLD TO CONFIRM (Destructive actions only — never for normal checkout)
 * ========================================================================== */

interface HoldToConfirmProps {
  onConfirm: () => void;
  label: string;
  holdingLabel?: string;
  confirmedLabel?: string;
  durationMs?: number;
  helperText?: string;
  className?: string;
  variant?: 'emerald' | 'subtle';
}

export const HoldToConfirm: React.FC<HoldToConfirmProps> = ({
  onConfirm,
  label,
  holdingLabel = 'Keep holding...',
  confirmedLabel = 'Confirmed',
  durationMs = 1200,
  helperText = 'Press & hold to confirm',
  className = '',
  variant = 'emerald',
}) => {
  const reducedMotion = useReducedMotion();
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const [showAltConfirm, setShowAltConfirm] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const hintId = useId();

  const stopHold = useCallback((completed = false) => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    if (!completed) {
      setProgress(0);
    }
  }, []);

  const triggerConfirm = useCallback(() => {
    stopHold(true);
    setProgress(100);
    setDone(true);
    setShowAltConfirm(false);
    onConfirm();
    window.setTimeout(() => {
      setDone(false);
      setProgress(0);
    }, 900);
  }, [onConfirm, stopHold]);

  const startHold = useCallback(() => {
    if (done || holding) return;
    setHolding(true);
    startRef.current = performance.now();

    const step = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        triggerConfirm();
      } else {
        rafRef.current = window.requestAnimationFrame(step);
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [done, holding, durationMs, triggerConfirm]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const baseClasses =
    variant === 'emerald'
      ? 'bg-[#064E3B] text-white border-[#064E3B]'
      : 'bg-white text-[#9B1C1C] border-[#9B1C1C]/35 hover:border-[#9B1C1C]';

  return (
    <div className={`inline-flex flex-col items-start gap-1 ${className}`}>
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          aria-describedby={hintId}
          aria-pressed={holding}
          onPointerDown={(e) => {
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            startHold();
          }}
          onPointerUp={() => stopHold(false)}
          onPointerLeave={() => stopHold(false)}
          onPointerCancel={() => stopHold(false)}
          onKeyDown={(e) => {
            if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
              e.preventDefault();
              startHold();
            } else if (e.key === 'Escape') {
              stopHold(false);
              setShowAltConfirm(false);
            }
          }}
          onKeyUp={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              stopHold(false);
            }
          }}
          className={`fx-btn-tactile relative overflow-hidden select-none touch-none min-h-[40px] px-4 py-2 border text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors cursor-pointer ${
            variant === 'emerald'
              ? 'shadow-[inset_0_1.1px_0_rgba(255,255,255,0.22),0_2px_6px_-2px_rgba(2,44,34,0.24)]'
              : 'shadow-[inset_0_1.1px_0_rgba(255,255,255,0.92),0_1px_3px_rgba(2,44,34,0.06)]'
          } ${baseClasses}`}
        >
          {/* Gold progress fill */}
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 bg-[#D4AF37]/85 pointer-events-none"
            style={{
              width: `${progress}%`,
              transition: holding || reducedMotion ? 'none' : 'width 180ms ease-out',
            }}
          />
          <span
            className={`relative z-10 inline-flex items-center gap-1.5 ${
              progress > 55 && variant === 'emerald' ? 'text-[#022C22]' : ''
            }`}
          >
            {done ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{confirmedLabel}</span>
              </>
            ) : (
              <span>{holding ? holdingLabel : label}</span>
            )}
          </span>
        </button>

        {/* Accessible non-hold keyboard confirmation alternative */}
        {!showAltConfirm ? (
          <button
            type="button"
            onClick={() => setShowAltConfirm(true)}
            className="text-[11px] text-[#6B7280] hover:text-[#064E3B] underline cursor-pointer sr-only focus:not-sr-only focus:px-2 focus:py-1"
          >
            Confirm without holding
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 text-[11px]">
            <span className="text-[#6B7280]">Sure?</span>
            <button
              type="button"
              onClick={triggerConfirm}
              className="px-2.5 py-1 bg-[#9B1C1C] text-white font-semibold uppercase tracking-wider cursor-pointer"
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => setShowAltConfirm(false)}
              className="px-2 py-1 border border-[#E6E3DA] text-[#0B0B0B] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
      <span id={hintId} className="text-[10px] text-[#6B7280]">
        {helperText}
      </span>
    </div>
  );
};

/* ==========================================================================
 * 9. LIQUID HEART (Wishlist micro-interaction)
 * ========================================================================== */

interface LiquidWishlistButtonProps {
  active: boolean;
  onToggle: (e: React.MouseEvent<HTMLButtonElement>) => void;
  ariaLabel?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const HEART_DROPLETS = [
  { angle: -135, dist: 16, color: '#D4AF37' },
  { angle: -45, dist: 16, color: '#064E3B' },
  { angle: 35, dist: 14, color: '#D4AF37' },
  { angle: 145, dist: 14, color: '#064E3B' },
];

export const LiquidWishlistButton: React.FC<LiquidWishlistButtonProps> = ({
  active,
  onToggle,
  ariaLabel,
  size = 'md',
  className = '',
}) => {
  const reducedMotion = useReducedMotion();
  const [burstId, setBurstId] = useState(0);
  const clipId = useId();
  const prevActive = useRef(active);

  useEffect(() => {
    if (active && !prevActive.current) {
      setBurstId((id) => id + 1);
    }
    prevActive.current = active;
  }, [active]);

  const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!active) {
      setBurstId((id) => id + 1);
    }
    onToggle(e);
  };

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      aria-label={ariaLabel || (active ? 'Remove from wishlist' : 'Add to wishlist')}
      whileTap={reducedMotion ? undefined : { scale: 0.86 }}
      animate={
        reducedMotion
          ? undefined
          : active
            ? { scale: [1, 1.18, 1] }
            : { scale: 1 }
      }
      transition={{ duration: reducedMotion ? 0.01 : 0.34, ease: LUXURY_EASE }}
      className={`fx-btn-tactile relative inline-flex items-center justify-center transition-all shadow-[inset_0_1.1px_0_rgba(255,255,255,0.88),0_2px_6px_-2px_rgba(2,44,34,0.12)] cursor-pointer ${
        active ? 'text-[#064E3B]' : 'text-[#0B0B0B] hover:text-[#064E3B]'
      } ${className}`}
    >
      {/* Subtle particle droplets on activate */}
      <AnimatePresence>
        {!reducedMotion && active && burstId > 0 && (
          <span key={burstId} aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <motion.span
              initial={{ scale: 0.5, opacity: 0.55 }}
              animate={{ scale: 1.75, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: LUXURY_EASE }}
              className="absolute w-5 h-5 rounded-full border border-[#D4AF37]"
            />
            {HEART_DROPLETS.map((d, idx) => {
              const rad = (d.angle * Math.PI) / 180;
              return (
                <motion.span
                  key={idx}
                  initial={{ x: 0, y: 0, scale: 0.9, opacity: 0.9 }}
                  animate={{
                    x: Math.cos(rad) * d.dist,
                    y: Math.sin(rad) * d.dist,
                    scale: 0,
                    opacity: 0,
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.42, ease: LUXURY_EASE }}
                  style={{ backgroundColor: d.color }}
                  className="absolute w-1 h-1 rounded-full"
                />
              );
            })}
          </span>
        )}
      </AnimatePresence>

      {/* SVG Liquid-Fill Heart */}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={`${iconSize} relative z-10 overflow-visible`}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <motion.rect
              x="0"
              width="24"
              height="24"
              initial={false}
              animate={{ y: active ? 0 : 24 }}
              transition={
                reducedMotion
                  ? { duration: 0.01 }
                  : { duration: 0.36, ease: LUXURY_EASE }
              }
            />
          </clipPath>
        </defs>

        {/* Liquid filled shape */}
        <path
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          fill="#064E3B"
          clipPath={`url(#${clipId})`}
        />

        {/* Refined outline with subtle champagne gold glow when active */}
        <path
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          stroke={active ? '#D4AF37' : 'currentColor'}
          strokeWidth={active ? '1.8' : '1.6'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </motion.button>
  );
};

/* ==========================================================================
 * 10. STAGGER REVEAL (Viewport-triggered editorial entrance)
 * ========================================================================== */

interface StaggerGridProps {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  delay?: number;
}

export const StaggerGrid: React.FC<StaggerGridProps> = ({
  children,
  className = '',
  stagger = 0.045,
  delay = 0,
}) => {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: Math.min(0.08, stagger),
            delayChildren: delay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface StaggerItemProps {
  children: React.ReactNode;
  className?: string;
}

export const StaggerItem: React.FC<StaggerItemProps> = ({ children, className = '' }) => {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 14 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.38, ease: LUXURY_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

