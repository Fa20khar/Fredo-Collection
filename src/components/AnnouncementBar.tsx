import React from 'react';
import { Phone, Globe } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { getVisibleTickerItems } from '../data/tickerDefaults';
import { SquashTrigger } from './motion/MotionPrimitives';
import { NewsTickerStrip } from './NewsTickerStrip';

export const AnnouncementBar: React.FC = () => {
  const { config } = useStore();
  const { language, toggleLanguage, isUrdu } = useLanguage();

  const hasActiveTicker = getVisibleTickerItems(config.ticker).length > 0;

  return (
    <div className="bg-[#022C22] text-[#FFFFFF] text-xs font-medium border-b border-[#D4AF37]/30 overflow-x-clip">
      <div className="max-w-7xl mx-auto flex items-stretch justify-between min-h-[36px] pl-2 sm:pl-4 pr-2 sm:pr-4 gap-2 sm:gap-4">
        {/* Direct Phone Contacts (desktop/tablet) */}
        <div className="hidden sm:flex items-center gap-2 text-white/85 shrink-0 py-1.5">
          <Phone className="w-3 h-3 text-[#D4AF37] shrink-0" />
          <a
            href={`tel:${config.phoneDisplay}`}
            className="tracking-wide hover:text-[#D4AF37] transition-colors whitespace-nowrap tabular-nums"
          >
            {config.phoneDisplay}
          </a>
          {config.secondaryPhoneDisplay && (
            <>
              <span className="hidden lg:inline text-[#D4AF37]/40">|</span>
              <a
                href={`tel:${config.secondaryPhoneDisplay}`}
                className="hidden lg:inline tracking-wide hover:text-[#D4AF37] transition-colors whitespace-nowrap tabular-nums"
              >
                {config.secondaryPhoneDisplay}
              </a>
            </>
          )}
        </div>

        {/* Center News Channel Style Scrolling Ticker */}
        <div
          className={`flex-1 min-w-0 flex items-stretch ${
            hasActiveTicker ? 'sm:border-x border-[#D4AF37]/20 bg-[#022C22]' : ''
          }`}
        >
          {hasActiveTicker ? (
            <NewsTickerStrip ticker={config.ticker} isUrdu={isUrdu} />
          ) : (
            <div className="flex-1" aria-hidden="true" />
          )}
        </div>

        {/* Language Toggle */}
        <div className="flex items-center shrink-0 py-1">
          <SquashTrigger
            squashKey={language}
            onClick={toggleLanguage}
            aria-label={language === 'en' ? 'Switch language to Urdu' : 'Switch language to English'}
            className="flex items-center gap-1.5 text-white/85 hover:text-[#D4AF37] text-xs cursor-pointer tracking-wider font-medium transition-colors px-2 py-1 rounded-sm hover:bg-white/5 whitespace-nowrap"
            title="Switch Language"
          >
            <Globe className="w-3 h-3 text-[#D4AF37] shrink-0" />
            <span>{language === 'en' ? 'اردو' : 'English'}</span>
          </SquashTrigger>
        </div>
      </div>
    </div>
  );
};
