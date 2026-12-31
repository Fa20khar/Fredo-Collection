import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, RotateCcw } from 'lucide-react';
import { Product } from '../data/products';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { formatPKR } from '../utils/currency';

export const Shop: React.FC = () => {
  const { products } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const maxCatalogPrice = useMemo(() => {
    const highest = Math.max(6000, ...products.map((p) => p.price));
    return Math.ceil(highest / 500) * 500;
  }, [products]);

  const initialGender = (searchParams.get('gender') as 'ladies' | 'gents') || 'all';
  const initialCategory = searchParams.get('category') || 'all';
  const initialSearch = searchParams.get('search') || '';
  const initialFilter = searchParams.get('filter') || '';

  const [selectedGender, setSelectedGender] = useState<'all' | 'ladies' | 'gents'>(initialGender);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [activeFilter, setActiveFilter] = useState<string>(initialFilter);
  const [sortBy, setSortBy] = useState<
    'featured' | 'price-low' | 'price-high' | 'newest' | 'name-asc' | 'name-desc' | 'discount'
  >('featured');
  const [priceMax, setPriceMax] = useState<number>(maxCatalogPrice);
  const [selectedSize, setSelectedSize] = useState<string>('all');
  const [onlyInStock, setOnlyInStock] = useState<boolean>(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  useEffect(() => {
    setPriceMax((prev) => (prev < maxCatalogPrice ? maxCatalogPrice : prev));
  }, [maxCatalogPrice]);

  useEffect(() => {
    const g = searchParams.get('gender') as 'ladies' | 'gents' | null;
    setSelectedGender(g === 'ladies' || g === 'gents' ? g : 'all');

    const c = searchParams.get('category');
    setSelectedCategory(c || 'all');

    const s = searchParams.get('search');
    if (s !== null) setSearchQuery(s);

    const f = searchParams.get('filter') || '';
    setActiveFilter(f);
    if (f === 'new') setSortBy('newest');
    if (f === 'sale') setSortBy('discount');
  }, [searchParams]);

  // Only show categories that exist in actual inventory
  const availableCategories = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>();
    products
      .filter((p) => selectedGender === 'all' || p.gender === selectedGender)
      .forEach((p) => {
        const cur = map.get(p.category);
        if (cur) {
          cur.count += 1;
        } else {
          map.set(p.category, { id: p.category, name: p.categoryName, count: 1 });
        }
      });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [products, selectedGender]);

  const allSizes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.availableSizes.forEach((s) => set.add(s)));
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (selectedGender !== 'all' && p.gender !== selectedGender) return false;
        if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
        if (activeFilter === 'sale' && !p.onSale) return false;
        if (activeFilter === 'new' && !p.isNew) return false;
        if (activeFilter === 'bestsellers' && !(p.isBestSeller || p.isFeatured)) return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matches =
            p.name.toLowerCase().includes(q) ||
            p.fabric.toLowerCase().includes(q) ||
            p.categoryName.toLowerCase().includes(q) ||
            (p.sku || '').toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q);
          if (!matches) return false;
        }

        if (p.price > priceMax) return false;
        if (selectedSize !== 'all' && !p.availableSizes.includes(selectedSize)) return false;
        if (onlyInStock && !p.inStock) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-low') return a.price - b.price;
        if (sortBy === 'price-high') return b.price - a.price;
        if (sortBy === 'newest') return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
        if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
        if (sortBy === 'name-desc') return b.name.localeCompare(a.name);
        if (sortBy === 'discount') {
          const discA = a.originalPrice ? (a.originalPrice - a.price) / a.originalPrice : 0;
          const discB = b.originalPrice ? (b.originalPrice - b.price) / b.originalPrice : 0;
          return discB - discA;
        }
        return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
      });
  }, [
    products,
    selectedGender,
    selectedCategory,
    activeFilter,
    searchQuery,
    sortBy,
    priceMax,
    selectedSize,
    onlyInStock,
  ]);

  const handleResetFilters = () => {
    setSelectedGender('all');
    setSelectedCategory('all');
    setActiveFilter('');
    setSearchQuery('');
    setPriceMax(maxCatalogPrice);
    setSelectedSize('all');
    setOnlyInStock(false);
    setSortBy('featured');
    setSearchParams({});
  };

  const activeFiltersCount =
    (selectedGender !== 'all' ? 1 : 0) +
    (selectedCategory !== 'all' ? 1 : 0) +
    (activeFilter ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0) +
    (priceMax < maxCatalogPrice ? 1 : 0) +
    (selectedSize !== 'all' ? 1 : 0) +
    (onlyInStock ? 1 : 0);

  const pageTitle =
    activeFilter === 'bestsellers'
      ? 'Best Sellers'
      : activeFilter === 'new'
        ? 'New Arrivals'
        : activeFilter === 'sale'
          ? 'Sale Collection'
          : selectedGender === 'ladies'
            ? "Women's Collection"
            : selectedGender === 'gents'
              ? "Men's Collection"
              : 'All Collections';

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-[#F8F7F2] border-b border-[#E6E3DA] py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] uppercase font-semibold tracking-[0.22em] text-[#C5A45A]">
            VELMORA Catalogue
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#0B0B0B] mt-2">
            {pageTitle}
          </h1>
          <p className="text-sm text-[#777777] mt-2 max-w-xl">
            Timeless men&apos;s and women&apos;s fashion crafted for everyday confidence. All prices shown in PKR.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pb-5 border-b border-[#E6E3DA]">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#777777] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, SKU, fabrics..."
              className="w-full pl-9 pr-9 py-2.5 text-xs sm:text-sm border border-[#E6E3DA] focus:outline-none focus:border-[#064E3B] bg-[#F8F7F2]/50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777777] hover:text-[#0B0B0B] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 justify-between sm:justify-end">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
              className="lg:hidden px-3.5 py-2 border border-[#E6E3DA] text-xs font-semibold text-[#0B0B0B] flex items-center gap-2 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#064E3B]" />
              <span>Filters {activeFiltersCount > 0 ? `(${activeFiltersCount})` : ''}</span>
            </button>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#777777] whitespace-nowrap hidden sm:inline">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-3 py-2 border border-[#E6E3DA] bg-white text-[#0B0B0B] text-xs font-medium focus:outline-none focus:border-[#064E3B] cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="newest">New Arrivals</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="discount">Highest Discount</option>
                <option value="name-asc">Name: A to Z</option>
                <option value="name-desc">Name: Z to A</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 pt-8">
          {/* Sidebar */}
          <aside
            className={`space-y-7 ${
              mobileFiltersOpen
                ? 'block p-5 bg-[#F8F7F2] border border-[#E6E3DA] mb-6 lg:mb-0 lg:p-0 lg:bg-transparent lg:border-none'
                : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E6E3DA]">
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0B0B0B]">
                Filters
              </span>
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs text-[#064E3B] hover:text-[#C5A45A] flex items-center gap-1 font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {/* Department */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#777777] mb-2.5">
                Department
              </p>
              <div className="grid grid-cols-3 gap-1 bg-[#F8F7F2] p-1 border border-[#E6E3DA]">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'gents', label: 'Men' },
                    { id: 'ladies', label: 'Women' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setSelectedGender(g.id);
                      setSelectedCategory('all');
                    }}
                    className={`py-2 text-xs font-medium transition-colors cursor-pointer ${
                      selectedGender === g.id
                        ? 'bg-[#064E3B] text-white'
                        : 'text-[#0B0B0B] hover:bg-white'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamic Inventory Categories */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#777777] mb-2.5">
                Category
              </p>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between transition-colors cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-[#064E3B] text-white font-medium'
                      : 'text-[#0B0B0B] hover:bg-[#F8F7F2]'
                  }`}
                >
                  <span>All Categories</span>
                  <span className="text-[10px] opacity-75 tabular-nums">
                    {products.filter((p) => selectedGender === 'all' || p.gender === selectedGender).length}
                  </span>
                </button>
                {availableCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between transition-colors cursor-pointer ${
                      selectedCategory === cat.id
                        ? 'bg-[#064E3B] text-white font-medium'
                        : 'text-[#0B0B0B] hover:bg-[#F8F7F2]'
                    }`}
                  >
                    <span className="truncate pr-2">{cat.name}</span>
                    <span className="text-[10px] opacity-75 tabular-nums">{cat.count}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range */}
            <div>
              <div className="flex justify-between items-center text-[11px] font-semibold uppercase tracking-[0.14em] text-[#777777] mb-2.5">
                <span>Max Price</span>
                <span className="text-[#064E3B] tabular-nums">{formatPKR(priceMax)}</span>
              </div>
              <input
                type="range"
                min="2000"
                max={maxCatalogPrice}
                step="250"
                value={priceMax}
                onChange={(e) => setPriceMax(Number(e.target.value))}
                className="w-full accent-[#064E3B] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[#777777] mt-1 tabular-nums">
                <span>{formatPKR(2000)}</span>
                <span>{formatPKR(maxCatalogPrice)}</span>
              </div>
            </div>

            {/* Size */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#777777] mb-2.5">
                Size
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedSize('all')}
                  className={`px-2.5 py-1.5 text-xs border transition-colors cursor-pointer ${
                    selectedSize === 'all'
                      ? 'border-[#064E3B] bg-[#064E3B] text-white'
                      : 'border-[#E6E3DA] bg-white text-[#0B0B0B] hover:border-[#064E3B]'
                  }`}
                >
                  All
                </button>
                {allSizes.slice(0, 8).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`px-2.5 py-1.5 text-xs border transition-colors cursor-pointer ${
                      selectedSize === sz
                        ? 'border-[#064E3B] bg-[#064E3B] text-white'
                        : 'border-[#E6E3DA] bg-white text-[#0B0B0B] hover:border-[#064E3B]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#E6E3DA]">
              <label className="flex items-center gap-2 text-xs text-[#0B0B0B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => setOnlyInStock(e.target.checked)}
                  className="accent-[#064E3B]"
                />
                <span>In stock only</span>
              </label>
            </div>

            <div className="lg:hidden pt-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full py-2.5 bg-[#064E3B] text-white text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
              >
                Show {filteredProducts.length} Items
              </button>
            </div>
          </aside>

          {/* Product Grid */}
          <main className="lg:col-span-3">
            <div className="text-xs text-[#777777] mb-5 tabular-nums">
              Showing <span className="text-[#0B0B0B] font-semibold">{filteredProducts.length}</span> of{' '}
              {products.length} items
            </div>

            {filteredProducts.length === 0 ? (
              <div className="py-20 text-center bg-[#F8F7F2] border border-[#E6E3DA] p-8">
                <Search className="w-8 h-8 text-[#777777] mx-auto mb-3 stroke-[1.4]" />
                <h3 className="font-serif text-2xl text-[#0B0B0B]">No Matching Items</h3>
                <p className="text-sm text-[#777777] mt-1 max-w-md mx-auto">
                  Try clearing filters or searching with another term.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-5 px-6 py-2.5 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onQuickView={setQuickViewProduct}
                  />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      <QuickViewModal
        product={quickViewProduct}
        isOpen={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
};
