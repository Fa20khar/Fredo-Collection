import React from 'react';
import { Link } from 'react-router-dom';

export const FAVRIXA_LOGO_SRC = '/assets/aistudio/FAVRIXA_Gold_Hanger_Emblem_22062e0b.png';

interface BrandLogoProps {
  variant?: 'navbar' | 'footer' | 'emblem' | 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showTagline?: boolean;
  linkToHome?: boolean;
}

/**
 * FAVRIXA Official Gold Hanger Emblem & Wordmark (clickable to home by default).
 * Uses seamless blend on light surfaces and a refined ivory plaque on dark emerald surfaces
 * so the metallic gold artwork stays crisp and legible everywhere.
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
      ? 'h-20 sm:h-24 w-auto'
      : variant === 'footer'
        ? 'h-16 sm:h-18 w-auto'
        : {
            sm: 'h-9 w-auto',
            md: 'h-11 sm:h-12 w-auto',
            lg: 'h-13 sm:h-15 w-auto',
          }[size];

  const handleHomeClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const content = (
    <span className={`inline-flex flex-col items-start shrink-0 ${className}`}>
      <span
        className={
          isDarkSurface
            ? 'inline-flex items-center justify-center bg-[#FFFFFF] px-3 py-1.5 border border-[#D4AF37]/50'
            : 'inline-flex items-center justify-center'
        }
      >
        <img
          src={FAVRIXA_LOGO_SRC}
          onError={(e) => {
            const img = e.currentTarget;
            if (img.dataset.fallbackApplied) return;
            img.dataset.fallbackApplied = '1';
            img.src = '/assets/aistudio/Velmora_Emerald_Gold_Emblem_decec63c.png';
          }}
          alt="FAVRIXA — Wear Your Elegance."
          className={`${imgHeightClass} object-contain ${
            isDarkSurface ? '' : 'mix-blend-multiply'
          }`}
        />
      </span>
      {showTagline && (
        <span
          className={`text-[9px] tracking-[0.26em] uppercase font-medium mt-1.5 whitespace-nowrap ${
            isDarkSurface ? 'text-[#F8F7F2]/80' : 'text-[#6B7280]'
          } ${variant === 'emblem' ? 'self-center' : ''}`}
        >
          Wear Your Elegance.
        </span>
      )}
    </span>
  );

  if (linkToHome) {
    return (
      <Link
        to="/"
        onClick={handleHomeClick}
        className="inline-flex items-center cursor-pointer transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#064E3B] whitespace-nowrap shrink-0"
        aria-label="FAVRIXA — Go to Home page"
        title="FAVRIXA Home"
      >
        {content}
      </Link>
    );
  }

  return content;
};
