import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { collections } from '../data/collections';
import { useStore } from '../context/StoreContext';
import { useVelocityTilt } from '../hooks/useMotionPrefs';
import { ShimmerImage, StaggerGrid, StaggerItem } from './motion/MotionPrimitives';

const CollectionTiltCard: React.FC<{ col: (typeof collections)[number] }> = ({ col }) => {
  const { ref, tiltHandlers } = useVelocityTilt<HTMLDivElement>({
    maxTilt: 3.5,
    perspective: 1000,
    scale: 1.005,
  });

  const linkHref = col.categoryFilter
    ? `/shop?category=${col.categoryFilter}`
    : col.genderFilter && col.genderFilter !== 'all'
      ? `/shop?gender=${col.genderFilter}`
      : `/shop?collection=${col.id}`;

  return (
    <div
      ref={ref}
      {...tiltHandlers}
      className="group relative flex flex-col border border-[#E6E3DA] overflow-hidden bg-[#F8F7F2] hover:border-[#064E3B]/45 transition-colors will-change-transform"
    >
      <div className="relative aspect-16/10 w-full overflow-hidden">
        <ShimmerImage
          src={col.image}
          fallbackSrc="/images/ladies_bin_saeed.jpg"
          alt={col.title}
          loading="lazy"
          wrapperClassName="w-full h-full"
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#022C22]/80 via-[#022C22]/20 to-transparent pointer-events-none" />
        <div className="absolute bottom-4 left-5 right-5 text-white pointer-events-none">
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
            {col.subtitle}
          </span>
          <h3 className="font-serif text-xl font-normal mt-0.5 text-white">{col.title}</h3>
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1 justify-between gap-4 bg-white">
        <p className="text-xs sm:text-sm text-[#777777] leading-relaxed">{col.description}</p>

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
};

export const FeaturedCollections: React.FC = () => {
  const { config } = useStore();

  return (
    <section className="py-16 sm:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C5A45A]">
            Seasonal Editions
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#0B0B0B] mt-2 text-balance">
            {config.brandName} Collections
          </h2>
          <p className="text-sm text-[#777777] mt-3 leading-relaxed">
            Browse winter wool shawls, embroidered Dhanak suits, cotton kurta shalwar, and unstitched prints.
          </p>
        </div>

        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {collections.map((col) => (
            <StaggerItem key={col.id}>
              <CollectionTiltCard col={col} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </section>
  );
};
