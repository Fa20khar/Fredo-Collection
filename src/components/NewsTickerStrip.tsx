import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play } from 'lucide-react';
import {
  TickerConfig,
  TickerItem,
  clampTickerSpeed,
  getVisibleTickerItems,
  isExternalTickerUrl,
  isSafeTickerUrl,
} from '../data/tickerDefaults';

interface NewsTickerStripProps {
  ticker: TickerConfig;
  isUrdu?: boolean;
  className?: string;
}

const DIAMOND_SEPARATOR = '◆';

/**
 * Reusable news-channel style horizontal scrolling headline strip.
 * Renders two identical half-tracks translating 0% -> -50% for a seamless,
 * gapless right-to-left loop. Respects prefers-reduced-motion via CSS.
 */
export const NewsTickerStrip: React.FC<NewsTickerStripProps> = ({
  ticker,
  isUrdu = false,
  className = '',
}) => {
  const [isPaused, setIsPaused] = useState(false);

  const activeItems = useMemo(() => getVisibleTickerItems(ticker), [ticker]);

  if (!ticker.enabled || activeItems.length === 0) {
    return null;
  }

  // Repeat short headline lists inside each half-track so wide viewports never show gaps.
  const repeatsPerHalf = activeItems.length === 1 ? 3 : activeItems.length === 2 ? 2 : 1;
  const halfTrackItems: Array<{ item: TickerItem; repeatIndex: number }> = [];
  for (let r = 0; r < repeatsPerHalf; r += 1) {
    for (const item of activeItems) {
      halfTrackItems.push({ item, repeatIndex: r });
    }
  }

  const durationSeconds = clampTickerSpeed(ticker.speedSeconds);
  const trackStyle = {
    '--velmora-ticker-duration': `${durationSeconds}s`,
  } as React.CSSProperties;

  const renderHeadlineContent = (item: TickerItem, isClone: boolean) => {
    const label = isUrdu && item.textUr ? item.textUr : item.text;
    const hasSafeLink = isSafeTickerUrl(item.linkUrl);
    const dir = isUrdu && item.textUr ? 'rtl' : 'ltr';

    const contentClasses =
      'inline-flex items-center whitespace-nowrap tracking-[0.04em] text-[11px] sm:text-xs font-medium text-[#FFFFFF] transition-colors';

    if (hasSafeLink && item.linkUrl) {
      if (isExternalTickerUrl(item.linkUrl)) {
        return (
          <a
            href={item.linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={isClone ? -1 : undefined}
            dir={dir}
            className={`${contentClasses} hover:text-[#D4AF37] underline-offset-4 hover:underline`}
          >
            {label}
          </a>
        );
      }

      return (
        <Link
          to={item.linkUrl}
          tabIndex={isClone ? -1 : undefined}
          dir={dir}
          className={`${contentClasses} hover:text-[#D4AF37] underline-offset-4 hover:underline`}
        >
          {label}
        </Link>
      );
    }

    return (
      <span dir={dir} className={contentClasses}>
        {label}
      </span>
    );
  };

  const renderHalfTrack = (isClone: boolean) => (
    <div
      className={`flex items-center shrink-0 ${isClone ? 'velmora-ticker-clone' : ''}`}
      aria-hidden={isClone ? true : undefined}
    >
      {halfTrackItems.map(({ item, repeatIndex }) => (
        <span
          key={`${isClone ? 'clone' : 'main'}-${item.id}-${repeatIndex}`}
          className="inline-flex items-center shrink-0"
        >
          {renderHeadlineContent(item, isClone)}
          <span
            aria-hidden="true"
            className="mx-4 sm:mx-6 text-[9px] text-[#D4AF37] select-none"
          >
            {DIAMOND_SEPARATOR}
          </span>
        </span>
      ))}
    </div>
  );

  return (
    <div
      dir="ltr"
      data-pause-on-hover={ticker.pauseOnHover ? 'true' : 'false'}
      className={`velmora-ticker-container flex items-center min-w-0 flex-1 overflow-hidden h-full ${className}`}
      role="region"
      aria-label="Store announcements ticker"
    >
      {ticker.showLabel && ticker.labelText && (
        <div className="shrink-0 flex items-center h-full bg-[#064E3B] border-r border-[#D4AF37]/40 px-2.5 sm:px-3">
          <span className="text-[10px] font-semibold tracking-[0.16em] uppercase text-[#D4AF37] whitespace-nowrap select-none">
            {ticker.labelText}
          </span>
        </div>
      )}

      <div
        className="velmora-ticker-viewport flex-1 min-w-0 py-2"
        onClick={(e) => {
          // Allow touch/click on empty ticker space (not links) to toggle pause cleanly on mobile
          if ((e.target as HTMLElement).closest('a')) return;
          setIsPaused((prev) => !prev);
        }}
      >
        <div
          style={trackStyle}
          className={`velmora-ticker-track ${isPaused ? 'is-paused' : ''}`}
        >
          {renderHalfTrack(false)}
          {renderHalfTrack(true)}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setIsPaused((prev) => !prev)}
        aria-pressed={isPaused}
        aria-label={isPaused ? 'Resume scrolling headlines' : 'Pause scrolling headlines'}
        title={isPaused ? 'Resume headlines' : 'Pause headlines'}
        className="shrink-0 inline-flex items-center justify-center w-7 h-7 sm:w-6 sm:h-6 mr-1 text-[#D4AF37]/80 hover:text-[#D4AF37] hover:bg-white/5 transition-colors cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37]"
      >
        {isPaused ? (
          <Play className="w-3 h-3 fill-current" />
        ) : (
          <Pause className="w-3 h-3 fill-current" />
        )}
      </button>
    </div>
  );
};
