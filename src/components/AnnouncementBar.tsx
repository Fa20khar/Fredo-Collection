import React from 'react';
import { Phone, Globe } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { SquashTrigger } from './motion/MotionPrimitives';

export const AnnouncementBar: React.FC = () => {
  const { config } = useStore();
  const { language, toggleLanguage, isUrdu } = useLanguage();

  return (
    <div className="bg-[#022C22] text-[#F8F7F2] text-xs font-medium py-2 px-4 border-b border-[#D4AF37]/20">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
        {/* Direct Phone Contacts */}
        <div className="hidden sm:flex items-center gap-2 text-white/80">
          <Phone className="w-3 h-3 text-[#D4AF37] shrink-0" />
          <a
            href={`tel:${config.phoneDisplay}`}
            className="tracking-wide hover:text-[#D4AF37] transition-colors whitespace-nowrap tabular-nums"
          >
            {config.phoneDisplay}
          </a>
          {config.secondaryPhoneDisplay && (
            <>
              <span className="text-white/30">|</span>
              <a
                href={`tel:${config.secondaryPhoneDisplay}`}
                className="tracking-wide hover:text-[#D4AF37] transition-colors whitespace-nowrap tabular-nums"
              >
                {config.secondaryPhoneDisplay}
              </a>
            </>
          )}
        </div>

        {/* Center Announcement */}
        <div className="text-center tracking-[0.04em] font-normal flex-1">
          <span>{isUrdu ? config.announcement.ur : config.announcement.en}</span>
        </div>

        {/* Language Toggle (ready for optional Urdu support) */}
        <div className="flex items-center gap-3">
          <SquashTrigger
            squashKey={language}
            onClick={toggleLanguage}
            aria-label={language === 'en' ? 'Switch language to Urdu' : 'Switch language to English'}
            className="flex items-center gap-1.5 text-white/80 hover:text-[#D4AF37] text-xs cursor-pointer tracking-wider font-medium transition-colors px-2 py-0.5 rounded-full hover:bg-white/5"
            title="Switch Language"
          >
            <Globe className="w-3 h-3 text-[#D4AF37]" />
            <span>{language === 'en' ? 'اردو' : 'English'}</span>
          </SquashTrigger>
        </div>
      </div>
    </div>
  );
};
