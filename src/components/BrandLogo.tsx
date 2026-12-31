import React from 'react';
import { Link } from 'react-router-dom';

export const VELMORA_LOGO_SRC = '/assets/aistudio/Velmora_Emerald_Gold_Emblem_decec63c.png';

interface BrandLogoProps {
  variant?: 'navbar' | 'footer' | 'emblem' | 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showTagline?: boolean;
  linkToHome?: boolean;
}

/**
 * VELMORA Official Emerald & Gold Emblem Logo (clickable to home by default)
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'navbar',
  size = 'md',
  className = '',
  showTagline = false,
  linkToHome = true,
}) => {
  const isDarkSurface = variant === 'footer' || variant === 'dark' || variant === 'emblem';

  const imgHeightClass =
    variant === 'emblem'
      ? 'h-24 sm:h-28 w-auto'
      : variant === 'footer'
        ? 'h-18 sm:h-20 w-auto'
        : {
            sm: 'h-9 w-auto',
            md: 'h-11 sm:h-12 w-auto',
            lg: 'h-14 sm:h-16 w-auto',
          }[size];

  const handleHomeClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const content = (
    <span className={`inline-flex items-center gap-3 shrink-0 ${className}`}>
      <img
        src={VELMORA_LOGO_SRC}
        onError={(e) => {
          (e.target as HTMLImageElement).src = '/images/velmora_logo.jpg';
        }}
        alt="VELMORA — Wear Your Elegance."
        className={`${imgHeightClass} aspect-3/2 object-contain rounded-[2px] border transition-opacity ${
          isDarkSurface
            ? 'border-[#D4AF37]/30'
            : 'border-[#D4AF37]/50 shadow-xs'
        }`}
      />
      {variant !== 'emblem' && variant !== 'footer' && (
        <span className="hidden sm:flex flex-col items-start leading-none">
          <span
            className={`font-serif font-semibold uppercase whitespace-nowrap shrink-0 tracking-[0.24em] ${
              size === 'sm'
                ? 'text-base'
                : size === 'lg'
                  ? 'text-2xl'
                  : 'text-lg sm:text-xl'
            } ${isDarkSurface ? 'text-[#D4AF37]' : 'text-[#022C22]'}`}
          >
            VELMORA
          </span>
          {showTagline && (
            <span
              className={`text-[9px] tracking-[0.26em] uppercase font-medium mt-1 whitespace-nowrap ${
                isDarkSurface ? 'text-[#F8F7F2]/75' : 'text-[#6B7280]'
              }`}
            >
              Wear Your Elegance.
            </span>
          )}
        </span>
      )}
    </span>
  );

  if (linkToHome) {
    return (
      <Link
        to="/"
        onClick={handleHomeClick}
        className="inline-flex items-center cursor-pointer transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#064E3B] rounded-xs whitespace-nowrap shrink-0"
        aria-label="VELMORA — Go to Home page"
        title="VELMORA Home"
      >
        {content}
      </Link>
    );
  }

  return content;
};
