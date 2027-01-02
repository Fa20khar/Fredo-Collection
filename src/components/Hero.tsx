import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { imageAssets } from '../data/imageAssets';
import { MagneticElement } from './motion/MagneticButton';

export const Hero: React.FC = () => {
  const { config } = useStore();

  return (
    <section className="relative w-full overflow-hidden bg-[#022C22] text-white">
      {/* Background Image with Scrim */}
      <div className="absolute inset-0 z-0">
        <img
          src={imageAssets.hero.src}
          onError={(e) => {
            const img = e.currentTarget;
            if (img.dataset.fallbackApplied) return;
            img.dataset.fallbackApplied = '1';
            img.src = imageAssets.hero.fallback;
          }}
          alt={`${config.brandName} men's and women's clothing collection`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-45 transition-transform duration-1000 ease-out"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#022C22]/95 via-[#022C22]/75 to-transparent sm:to-black/30" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-36 flex flex-col justify-center min-h-[560px] lg:min-h-[620px]">
        <div className="max-w-2xl space-y-6">
          <p className="text-xs font-semibold tracking-[0.22em] text-[#D4AF37] uppercase">
            {config.tagline}
          </p>

          <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-white leading-[1.14] text-balance">
            Seasonal Suits, Kurtas &amp; Shawls for Pakistan
          </h1>

          <p className="text-base sm:text-lg text-white/85 font-normal leading-relaxed max-w-xl">
            Browse men&apos;s and women&apos;s stitched and unstitched clothing at{' '}
            {config.brandName}. Clear PKR pricing, Cash on Delivery, and direct WhatsApp ordering.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <MagneticElement maxOffset={7} strength={0.28}>
              <Link
                to="/shop?gender=ladies"
                className="fx-btn-gold fx-shimmer-sweep fx-arrow-slide inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#D4AF37] text-[#022C22] font-semibold text-xs tracking-[0.16em] uppercase hover:bg-[#C5A45A] whitespace-nowrap"
              >
                <span>Shop Women</span>
                <ArrowRight className="w-4 h-4 fx-arrow-icon" />
              </Link>
            </MagneticElement>

            <MagneticElement maxOffset={6} strength={0.24}>
              <Link
                to="/shop?gender=gents"
                className="fx-btn-hero-secondary fx-shimmer-sweep fx-arrow-slide inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs tracking-[0.16em] uppercase border border-white/35 whitespace-nowrap"
              >
                <span>Shop Men</span>
                <ArrowRight className="w-4 h-4 fx-arrow-icon" />
              </Link>
            </MagneticElement>
          </div>

          {/* Unboxed factual highlights */}
          <div className="pt-6 border-t border-white/15 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/80">
            <span>Stitched &amp; unstitched options</span>
            <span aria-hidden="true" className="text-[#D4AF37]">·</span>
            <span>Nationwide delivery</span>
            <span aria-hidden="true" className="text-[#D4AF37]">·</span>
            <span>Cash on Delivery &amp; WhatsApp ordering</span>
          </div>
        </div>
      </div>
    </section>
  );
};
