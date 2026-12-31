import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Shield, Truck, MessageCircle, Ruler } from 'lucide-react';
import { Hero } from '../components/Hero';
import { ShopByCategory } from '../components/ShopByCategory';
import { FeaturedCollections } from '../components/FeaturedCollections';
import { ProductCard } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { NewsletterSection } from '../components/NewsletterSection';
import { BrandLogo } from '../components/BrandLogo';
import { Product } from '../data/products';
import { useStore } from '../context/StoreContext';
import { imageAssets } from '../data/imageAssets';

export const Home: React.FC = () => {
  const { products } = useStore();
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [homeCategory, setHomeCategory] = useState<
    'all' | 'gents' | 'ladies' | 'new' | 'bestsellers' | 'sale'
  >('all');
  const [homeSort, setHomeSort] = useState<'featured' | 'price-low' | 'price-high' | 'newest'>(
    'featured'
  );

  const displayedProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (homeCategory === 'gents') return p.gender === 'gents';
        if (homeCategory === 'ladies') return p.gender === 'ladies';
        if (homeCategory === 'new') return p.isNew;
        if (homeCategory === 'bestsellers') return Boolean(p.isBestSeller || p.isFeatured);
        if (homeCategory === 'sale') return p.onSale;
        return true;
      })
      .sort((a, b) => {
        if (homeSort === 'price-low') return a.price - b.price;
        if (homeSort === 'price-high') return b.price - a.price;
        if (homeSort === 'newest') return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
        return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
      })
      .slice(0, 8);
  }, [products, homeCategory, homeSort]);

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <Hero />

      {/* Minimal Editorial Value Strip */}
      <section className="border-b border-[#E6E3DA] bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-center gap-3">
              <Truck className="w-4.5 h-4.5 text-[#C5A45A] shrink-0 stroke-[1.6]" />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0B0B0B]">
                  Nationwide Delivery
                </h4>
                <p className="text-[11px] text-[#777777]">Across Pakistan</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Shield className="w-4.5 h-4.5 text-[#C5A45A] shrink-0 stroke-[1.6]" />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0B0B0B]">
                  Quality Fabrics
                </h4>
                <p className="text-[11px] text-[#777777]">Selected seasonal weaves</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Ruler className="w-4.5 h-4.5 text-[#C5A45A] shrink-0 stroke-[1.6]" />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0B0B0B]">
                  Men &amp; Women
                </h4>
                <p className="text-[11px] text-[#777777]">Stitched &amp; unstitched</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MessageCircle className="w-4.5 h-4.5 text-[#C5A45A] shrink-0 stroke-[1.6]" />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0B0B0B]">
                  WhatsApp Concierge
                </h4>
                <p className="text-[11px] text-[#777777]">Direct order assistance</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Section: Men, Women, New Arrivals, Best Sellers */}
      <ShopByCategory />

      {/* Product Collection Section */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C5A45A]">
                Curated Catalog
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#0B0B0B] mt-2 text-balance">
                DISCOVER THE VELMORA COLLECTION
              </h2>
            </div>

            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] uppercase text-[#064E3B] hover:text-[#C5A45A] transition-colors shrink-0"
            >
              <span>Shop All ({products.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Filter Tabs & Sort */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 mb-8 border-b border-[#E6E3DA]">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'gents', label: 'Men' },
                  { id: 'ladies', label: 'Women' },
                  { id: 'new', label: 'New Arrivals' },
                  { id: 'bestsellers', label: 'Best Sellers' },
                  { id: 'sale', label: 'Sale' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHomeCategory(tab.id)}
                  className={`px-4 py-2 text-[11px] font-semibold tracking-[0.14em] uppercase border transition-colors cursor-pointer ${
                    homeCategory === tab.id
                      ? 'bg-[#064E3B] text-white border-[#064E3B]'
                      : 'bg-white text-[#0B0B0B] border-[#E6E3DA] hover:border-[#064E3B]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs self-end md:self-auto">
              <span className="text-[#777777] whitespace-nowrap">Sort by:</span>
              <select
                value={homeSort}
                onChange={(e) => setHomeSort(e.target.value as typeof homeSort)}
                className="px-3 py-2 border border-[#E6E3DA] bg-white text-[#0B0B0B] text-xs font-medium focus:outline-none focus:border-[#064E3B] cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="newest">Newest First</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {displayedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>

          {displayedProducts.length === 0 && (
            <div className="py-16 text-center bg-[#F8F7F2] border border-[#E6E3DA]">
              <p className="text-sm text-[#777777]">No pieces match this selection.</p>
              <button
                type="button"
                onClick={() => setHomeCategory('all')}
                className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#064E3B] underline cursor-pointer"
              >
                Show All Items
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Curated Collections */}
      <FeaturedCollections />

      {/* Brand Story Section */}
      <section className="py-16 sm:py-24 bg-[#F8F7F2] border-t border-[#E6E3DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div className="relative aspect-4/3 overflow-hidden border border-[#E6E3DA] bg-[#022C22]">
              <img
                src={imageAssets.atelier.src}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = imageAssets.atelier.fallback;
                }}
                alt={imageAssets.atelier.alt}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-6">
              <BrandLogo variant="light" size="md" showTagline />
              <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#0B0B0B] leading-tight text-balance">
                MORE THAN FASHION. IT&apos;S AN IDENTITY.
              </h2>
              <p className="text-sm sm:text-base text-[#777777] leading-relaxed max-w-xl">
                At VELMORA, we believe true style goes beyond trends. Discover modern designs,
                timeless elegance, and everyday fashion.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  to="/about"
                  className="px-7 py-3 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-semibold tracking-[0.16em] uppercase transition-colors"
                >
                  Our Story
                </Link>
                <Link
                  to="/contact"
                  className="px-7 py-3 bg-white hover:bg-[#F8F7F2] text-[#0B0B0B] border border-[#E6E3DA] hover:border-[#064E3B] text-xs font-semibold tracking-[0.16em] uppercase transition-colors"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <NewsletterSection />

      <QuickViewModal
        product={quickViewProduct}
        isOpen={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
};
