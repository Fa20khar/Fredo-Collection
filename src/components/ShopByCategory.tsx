import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useVelocityTilt } from '../hooks/useMotionPrefs';
import { ShimmerImage, StaggerGrid, StaggerItem } from './motion/MotionPrimitives';

const EDITORIAL_CATEGORIES = [
  {
    title: "Men's Collection",
    subtitle: 'Tailored kurtas, waistcoats & wool shawls',
    image: '/images/gents_asli_sona.jpg',
    fallback: '/images/gents_wool_shadar.jpg',
    href: '/shop?gender=gents',
  },
  {
    title: "Women's Collection",
    subtitle: 'Embroidered suits, unstitched prints & shawls',
    image: '/images/ladies_bin_saeed.jpg',
    fallback: '/images/ladies_mother_care.jpg',
    href: '/shop?gender=ladies',
  },
  {
    title: 'New Arrivals',
    subtitle: 'Latest seasonal releases for men and women',
    image: '/images/ladies_essa_unstitched.jpg',
    fallback: '/images/ladies_unstitched_textiles.jpg',
    href: '/shop?filter=new',
  },
  {
    title: 'Best Sellers',
    subtitle: 'Popular seasonal suits and shawls',
    image: '/images/gents_wool_shadar.jpg',
    fallback: '/images/gents_asli_sona.jpg',
    href: '/shop?filter=bestsellers',
  },
];

const CategoryTiltCard: React.FC<{ item: (typeof EDITORIAL_CATEGORIES)[number] }> = ({ item }) => {
  const { ref, tiltHandlers } = useVelocityTilt<HTMLAnchorElement>({
    maxTilt: 3.8,
    perspective: 1000,
    scale: 1.006,
  });

  return (
    <Link
      ref={ref}
      {...tiltHandlers}
      to={item.href}
      className="fx-card-bevel group flex flex-col bg-white border border-[#E6E3DA] hover:border-[#064E3B]/50 transition-colors overflow-hidden will-change-transform"
    >
      <div className="relative aspect-3/4 w-full overflow-hidden bg-[#F8F7F2]">
        <ShimmerImage
          src={item.image}
          fallbackSrc={item.fallback}
          alt={item.title}
          loading="lazy"
          wrapperClassName="w-full h-full"
          className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#022C22]/75 via-transparent to-transparent pointer-events-none" />
        <div className="absolute bottom-5 left-5 right-5 text-white pointer-events-none">
          <h3 className="font-serif text-xl font-normal text-white">{item.title}</h3>
          <p className="text-xs text-white/80 mt-1 line-clamp-1">{item.subtitle}</p>
        </div>
      </div>
      <div className="px-5 py-3.5 flex items-center justify-between text-[11px] font-semibold tracking-[0.16em] uppercase text-[#064E3B] group-hover:text-[#C5A45A] transition-colors">
        <span>Explore</span>
        <ArrowRight className="fx-arrow-icon fx-arrow-group-icon w-3.5 h-3.5" />
      </div>
    </Link>
  );
};

export const ShopByCategory: React.FC = () => {
  return (
    <section className="py-16 sm:py-24 bg-[#F8F7F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10 border-b border-[#E6E3DA]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C5A45A]">
              Explore By Category
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#0B0B0B] mt-2">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/shop"
            className="fx-arrow-slide inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] uppercase text-[#064E3B] hover:text-[#C5A45A] transition-colors shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="fx-arrow-icon w-3.5 h-3.5" />
          </Link>
        </div>

        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-10">
          {EDITORIAL_CATEGORIES.map((item) => (
            <StaggerItem key={item.title}>
              <CategoryTiltCard item={item} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </section>
  );
};
