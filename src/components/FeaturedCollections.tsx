import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { collections } from '../data/collections';

export const FeaturedCollections: React.FC = () => {
  return (
    <section className="py-16 sm:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C5A45A]">
            Seasonal Editions
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#0B0B0B] mt-2 text-balance">
            Curated VELMORA Collections
          </h2>
          <p className="text-sm text-[#777777] mt-3 leading-relaxed">
            Every fabric reflects our dedication to refined Pakistani tailoring, timeless silhouettes, and modern everyday grace.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {collections.map((col) => {
            const linkHref = col.categoryFilter
              ? `/shop?category=${col.categoryFilter}`
              : col.genderFilter && col.genderFilter !== 'all'
                ? `/shop?gender=${col.genderFilter}`
                : `/shop?collection=${col.id}`;

            return (
              <div
                key={col.id}
                className="group relative flex flex-col border border-[#E6E3DA] overflow-hidden bg-[#F8F7F2] hover:border-[#064E3B]/45 transition-colors"
              >
                <div className="relative aspect-16/10 w-full overflow-hidden">
                  <img
                    src={col.image}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/ladies_bin_saeed.jpg';
                    }}
                    alt={col.title}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#022C22]/80 via-[#022C22]/20 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 text-white">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
                      {col.subtitle}
                    </span>
                    <h3 className="font-serif text-xl font-normal mt-0.5 text-white">
                      {col.title}
                    </h3>
                  </div>
                </div>

                <div className="p-5 flex flex-col flex-1 justify-between gap-4 bg-white">
                  <p className="text-xs sm:text-sm text-[#777777] leading-relaxed">
                    {col.description}
                  </p>

                  <Link
                    to={linkHref}
                    className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.16em] uppercase text-[#064E3B] hover:text-[#C5A45A] transition-colors pt-3 border-t border-[#E6E3DA]"
                  >
                    <span>Explore Collection</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
