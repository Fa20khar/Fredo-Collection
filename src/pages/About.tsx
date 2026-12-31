import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Scissors, Palette, HeartHandshake } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from '../components/BrandLogo';
import { imageAssets } from '../data/imageAssets';

export const About: React.FC = () => {
  const { config } = useStore();

  useEffect(() => {
    document.title = `About | ${config.brandName}`;
    window.scrollTo(0, 0);
  }, [config.brandName]);

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <div className="relative bg-[#022C22] text-white py-20 sm:py-28 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src={imageAssets.atelier.src}
            onError={(e) => {
              (e.target as HTMLImageElement).src = imageAssets.hero.src;
            }}
            alt={imageAssets.atelier.alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#022C22] via-[#022C22]/75 to-[#022C22]/85" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <div className="flex justify-center">
            <BrandLogo variant="emblem" size="lg" showTagline />
          </div>
          <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight text-white leading-tight text-balance">
            MORE THAN FASHION. IT&apos;S AN IDENTITY.
          </h1>
          <p className="text-base sm:text-lg text-white/80 max-w-2xl mx-auto leading-relaxed font-light">
            At {config.brandName}, we believe true style goes beyond trends. Discover modern designs,
            timeless elegance, and everyday fashion.
          </p>
        </div>
      </div>

      {/* Philosophy */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div className="space-y-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C5A45A]">
              Our Philosophy
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#0B0B0B] leading-tight">
              Refined Craft For Everyday Confidence
            </h2>
            <div className="space-y-4 text-sm sm:text-base text-[#777777] leading-relaxed">
              <p>
                {config.brandName} brings together contemporary silhouettes and heritage Pakistani
                fabrics for men and women. Every collection is thoughtfully curated for lasting
                comfort, poised presentation, and effortless versatility.
              </p>
              <p>
                From embroidered Dhanak winter ensembles and pure wool shawls to crisp textured
                kurta shalwar and waistcoats, our garments are priced transparently in PKR and
                delivered nationwide across Pakistan.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="overflow-hidden aspect-3/4 border border-[#E6E3DA]">
              <img
                src="/images/ladies_bin_saeed.jpg"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/images/ladies_mother_care.jpg';
                }}
                alt="VELMORA Women's Collection"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="overflow-hidden aspect-3/4 border border-[#E6E3DA] mt-8">
              <img
                src="/images/gents_wool_shadar.jpg"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/images/gents_asli_sona.jpg';
                }}
                alt="VELMORA Men's Collection"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Pillars */}
        <div className="mt-20 pt-16 border-t border-[#E6E3DA] grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-7 bg-[#F8F7F2] border border-[#E6E3DA] space-y-3">
            <Scissors className="w-5 h-5 text-[#C5A45A] stroke-[1.6]" />
            <h3 className="font-serif text-xl text-[#0B0B0B]">Thoughtful Tailoring</h3>
            <p className="text-sm text-[#777777] leading-relaxed">
              Balanced silhouettes and generous unstitched cuts tailored to Pakistani sizing standards.
            </p>
          </div>
          <div className="p-7 bg-[#F8F7F2] border border-[#E6E3DA] space-y-3">
            <Palette className="w-5 h-5 text-[#C5A45A] stroke-[1.6]" />
            <h3 className="font-serif text-xl text-[#0B0B0B]">Enduring Palette</h3>
            <p className="text-sm text-[#777777] leading-relaxed">
              Timeless emerald tones, warm champagne accents, deep neutrals, and refined seasonal shades.
            </p>
          </div>
          <div className="p-7 bg-[#F8F7F2] border border-[#E6E3DA] space-y-3">
            <HeartHandshake className="w-5 h-5 text-[#C5A45A] stroke-[1.6]" />
            <h3 className="font-serif text-xl text-[#0B0B0B]">Direct Client Care</h3>
            <p className="text-sm text-[#777777] leading-relaxed">
              Personal sizing guidance and order coordination across Pakistan via WhatsApp and phone.
            </p>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-20 p-10 sm:p-14 bg-[#064E3B] text-white text-center space-y-5 border border-[#D4AF37]/25">
          <h3 className="font-serif text-3xl font-normal">
            Discover the {config.brandName} Collection
          </h3>
          <p className="text-sm text-white/80 max-w-lg mx-auto">
            Explore our latest pieces for men and women, or contact our team directly for assistance.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/shop"
              className="px-7 py-3 bg-[#D4AF37] hover:bg-[#C5A45A] text-[#022C22] font-semibold text-xs tracking-[0.16em] uppercase transition-colors"
            >
              Shop Collection
            </Link>
            <Link
              to="/contact"
              className="px-7 py-3 border border-white/50 hover:border-[#D4AF37] text-white font-semibold text-xs tracking-[0.16em] uppercase transition-colors"
            >
              Get in Touch
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
