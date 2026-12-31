import React, { useState } from 'react';
import { formatPKR } from '../utils/currency';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  fallbackSrc,
  alt = 'VELMORA',
  className = '',
  ...props
}) => {
  const [currentSrc, setCurrentSrc] = useState<string | undefined>(src);
  const [hasError, setHasError] = useState(false);

  const defaultFallback = fallbackSrc || '/images/ladies_bin_saeed.jpg';

  const handleError = () => {
    if (currentSrc !== defaultFallback) {
      setCurrentSrc(defaultFallback);
    } else {
      setHasError(true);
    }
  };

  if (hasError || !currentSrc) {
    return (
      <div
        className={`bg-gradient-to-br from-[#064E3B] to-[#022C22] text-[#F8F7F2] flex flex-col items-center justify-center p-4 text-center ${className}`}
      >
        <span className="font-serif text-sm tracking-[0.26em] uppercase text-[#D4AF37]">
          VELMORA
        </span>
        <span className="text-[11px] text-[#F8F7F2]/75 mt-1 line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
      {...props}
    />
  );
};

// Keep helper exported cleanly
export { formatPKR };
