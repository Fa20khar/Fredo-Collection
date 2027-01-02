import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Heart,
  ShoppingBag,
  Menu,
  X,
  ArrowUpRight,
  ArrowRight,
  ChevronDown,
  Sparkles,
  Tag,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../utils/currency';
import { useSearchExpand } from '../hooks/useSearchExpand';
import { useReducedMotion } from '../hooks/useMotionPrefs';
import { OriginAwareMenu, ShimmerImage } from './motion/MotionPrimitives';
import { useFlyToCart } from './motion/FlyToCartLayer';
import { BrandLogo } from './BrandLogo';

const POPULAR_TAGS = ['Kurta', 'Dhanak', 'Velvet Shawl', 'Wool Shadar', 'Waistcoat'];
const LUXURY_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const Navbar: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { totalItemsCount, openDrawer } = useCart();
  const { wishlistCount } = useWishlist();
  const { config, products } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const { cartPulseKey } = useFlyToCart();

  const [pendingQuery, setPendingQuery] = useState('');

  const searchResults = useMemo(() => {
    const trimmed = pendingQuery.trim().toLowerCase();
    if (!trimmed) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(trimmed) ||
          p.categoryName.toLowerCase().includes(trimmed) ||
          p.fabric.toLowerCase().includes(trimmed) ||
          p.description.toLowerCase().includes(trimmed) ||
          p.gender.toLowerCase().includes(trimmed) ||
          (p.sku || '').toLowerCase().includes(trimmed)
      )
      .slice(0, 6);
  }, [pendingQuery, products]);

  const handleSelectResult = useCallback(
    (index: number) => {
      const target = searchResults[index];
      if (!target) return;
      navigate(`/product/${target.id}`);
      search.close(false);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searchResults, navigate]
  );

  const handleSubmitQuery = useCallback(() => {
    const trimmed = pendingQuery.trim();
    if (!trimmed) return;
    navigate(`/shop?search=${encodeURIComponent(trimmed)}`);
    search.close(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuery, navigate]);

  const search = useSearchExpand({
    itemCount: searchResults.length,
    onSelectIndex: handleSelectResult,
    onSubmitQuery: handleSubmitQuery,
  });

  // Sync query to memoized product filter
  useEffect(() => {
    setPendingQuery(search.query);
  }, [search.query]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    search.close(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search]);

  const primaryNavLinks = [
    { label: 'Home', path: '/' },
    { label: 'Men', path: '/shop?gender=gents' },
    { label: 'Women', path: '/shop?gender=ladies' },
    { label: 'Contact', path: '/contact' },
  ];

  const collectionsMenuItems = [
    {
      id: 'all',
      label: 'All Collections',
      description: `Browse the complete ${config.brandName} catalog`,
      icon: <ShoppingBag className="w-3.5 h-3.5" />,
      onSelect: () => navigate('/shop'),
    },
    {
      id: 'new',
      label: 'New Arrivals',
      description: 'Fresh seasonal weaves & silhouettes',
      icon: <Sparkles className="w-3.5 h-3.5" />,
      onSelect: () => navigate('/shop?filter=new'),
    },
    {
      id: 'sale',
      label: 'Sale Edit',
      description: 'Selected seasonal markdowns in PKR',
      icon: <Tag className="w-3.5 h-3.5" />,
      onSelect: () => navigate('/shop?filter=sale'),
    },
    {
      id: 'about',
      label: 'Our Story',
      description: `About ${config.brandName}`,
      icon: <BookOpen className="w-3.5 h-3.5" />,
      onSelect: () => navigate('/about'),
    },
    {
      id: 'support',
      label: 'Support & FAQs',
      description: 'Delivery, sizing & exchange guidance',
      icon: <HelpCircle className="w-3.5 h-3.5" />,
      onSelect: () => navigate('/support'),
    },
  ];

  const mobileNavLinks = [
    { label: 'Home', path: '/' },
    { label: 'Men', path: '/shop?gender=gents' },
    { label: 'Women', path: '/shop?gender=ladies' },
    { label: 'New Arrivals', path: '/shop?filter=new' },
    { label: 'Best Sellers', path: '/shop?filter=bestsellers' },
    { label: 'Sale', path: '/shop?filter=sale' },
    { label: 'About Us', path: '/about' },
    { label: 'Support & FAQs', path: '/support' },
    { label: 'Contact', path: '/contact' },
  ];

  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname + location.search === path) return true;
    return false;
  };

  const renderSearchResults = (compact = false) => (
    <div className={compact ? 'max-h-[60vh] overflow-y-auto p-3.5' : 'max-h-[58vh] overflow-y-auto p-3.5'}>
      {search.query.trim() === '' ? (
        <div className="py-3 space-y-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6B7280] px-1">
            Popular Searches
          </p>
          <div className="flex flex-wrap gap-1.5">
            {POPULAR_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => search.setQuery(tag)}
                className="fx-btn-tactile text-xs px-3 py-1.5 rounded-full bg-[#F8F7F2] hover:bg-[#064E3B] hover:text-white text-[#0B0B0B] border border-[#E6E3DA]/80 shadow-[inset_0_1.1px_0_rgba(255,255,255,0.9)] transition-colors cursor-pointer"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      ) : searchResults.length > 0 ? (
        <div className="space-y-2">
          <div className="text-[10px] text-[#6B7280] uppercase tracking-[0.16em] px-1.5">
            Matching Items ({searchResults.length})
          </div>
          <div role="listbox" aria-label="Search suggestions" className="divide-y divide-[#E6E3DA]">
            {searchResults.map((product, idx) => {
              const highlighted = search.activeIndex === idx;
              return (
                <button
                  key={product.id}
                  type="button"
                  role="option"
                  aria-selected={highlighted}
                  onMouseEnter={() => search.setActiveIndex(idx)}
                  onClick={() => {
                    navigate(`/product/${product.id}`);
                    search.close(false);
                  }}
                  className={`w-full text-left flex items-center gap-3 py-2.5 px-2 transition-colors cursor-pointer ${
                    highlighted ? 'bg-[#F8F7F2]' : 'hover:bg-[#F8F7F2]/80'
                  }`}
                >
                  <ShimmerImage
                    src={product.images[0]}
                    fallbackSrc={
                      product.gender === 'ladies'
                        ? '/images/ladies_bin_saeed.jpg'
                        : '/images/gents_wool_shadar.jpg'
                    }
                    alt={product.name}
                    wrapperClassName="w-11 h-14 bg-[#F8F7F2] shrink-0"
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] text-[#6B7280] uppercase tracking-[0.14em]">
                      {product.gender === 'gents' ? 'Men' : 'Women'} · {product.categoryName}
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-[#0B0B0B] truncate">
                      {product.name}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs sm:text-sm font-semibold text-[#064E3B] tabular-nums">
                      {formatPKR(product.price)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="pt-1.5 text-center border-t border-[#E6E3DA]">
            <button
              type="button"
              onClick={handleSubmitQuery}
              className="fx-arrow-slide inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] uppercase text-[#064E3B] hover:text-[#C5A45A] py-2 cursor-pointer"
            >
              <span>View all results</span>
              <ArrowRight className="w-3.5 h-3.5 fx-arrow-icon" />
            </button>
          </div>
        </div>
      ) : (
        <div className="py-8 text-center text-[#6B7280] text-xs sm:text-sm space-y-2">
          <p className="font-serif text-base text-[#0B0B0B]">No items found</p>
          <p>No pieces matched &ldquo;{search.query}&rdquo;.</p>
          <button
            type="button"
            onClick={() => {
              navigate('/shop');
              search.close(false);
            }}
            className="fx-btn-primary fx-shimmer-sweep mt-2 px-4 py-2 text-[11px] font-semibold tracking-[0.14em] uppercase bg-[#064E3B] text-white hover:bg-[#022C22] cursor-pointer"
          >
            Browse Collection
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 bg-white/95 backdrop-blur-md ${
          isScrolled
            ? 'border-b border-[#E6E3DA] py-3'
            : 'border-b border-[#E6E3DA]/70 py-4'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="fx-btn-nav lg:hidden p-2 -ml-1.5 text-[#0B0B0B] hover:text-[#064E3B] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <BrandLogo size="md" variant="navbar" />
          </div>

          {/* Zone 2: Concise Primary Navigation + Origin-Aware Collections Menu */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-xs font-medium tracking-[0.14em] uppercase text-[#0B0B0B]"
          >
            <Link
              to="/"
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                isActive('/') ? 'text-[#064E3B] font-semibold' : 'hover:text-[#064E3B]'
              }`}
            >
              Home
              {isActive('/') && (
                <motion.span
                  layoutId="navbar-active-underline"
                  transition={
                    reducedMotion
                      ? { duration: 0.01 }
                      : { type: 'spring', stiffness: 420, damping: 32 }
                  }
                  className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#D4AF37]"
                />
              )}
            </Link>

            <OriginAwareMenu
              title={`Explore ${config.brandName}`}
              items={collectionsMenuItems}
              trigger={({ isOpen, ...buttonProps }) => (
                <button
                  {...buttonProps}
                  type="button"
                  className={`relative py-1 whitespace-nowrap shrink-0 inline-flex items-center gap-1 uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                    isOpen || location.pathname === '/shop'
                      ? 'text-[#064E3B] font-semibold'
                      : 'hover:text-[#064E3B]'
                  }`}
                >
                  <span>Collections</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#D4AF37]' : ''
                    }`}
                  />
                  {location.pathname === '/shop' && !primaryNavLinks.slice(1).some((l) => isActive(l.path)) && (
                    <motion.span
                      layoutId="navbar-active-underline"
                      transition={
                        reducedMotion
                          ? { duration: 0.01 }
                          : { type: 'spring', stiffness: 420, damping: 32 }
                      }
                      className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#D4AF37]"
                    />
                  )}
                </button>
              )}
            />

            {primaryNavLinks.slice(1).map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.label}
                  to={link.path}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    active ? 'text-[#064E3B] font-semibold' : 'hover:text-[#064E3B]'
                  }`}
                >
                  {link.label}
                  {active && (
                    <motion.span
                      layoutId="navbar-active-underline"
                      transition={
                        reducedMotion
                          ? { duration: 0.01 }
                          : { type: 'spring', stiffness: 420, damping: 32 }
                      }
                      className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#D4AF37]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Expanding Search, Wishlist, Bag */}
          <div ref={search.containerRef} className="relative flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Desktop Inline Expanding Search */}
            <div className="hidden sm:flex items-center relative">
              <AnimatePresence initial={false} mode="wait">
                {search.isOpen ? (
                  <motion.div
                    key="expanded-search"
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scaleX: 0.25 }}
                    animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scaleX: 1 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scaleX: 0.25 }}
                    transition={{ duration: reducedMotion ? 0.01 : 0.26, ease: LUXURY_EASE }}
                    style={{ transformOrigin: 'right center' }}
                    className="relative flex items-center w-64 md:w-72 rounded-full border border-[#064E3B] bg-[#F8F7F2]/80 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#D4AF37]/40 transition-colors px-3 py-1.5"
                  >
                    <Search className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
                    <input
                      ref={search.inputRef}
                      type="text"
                      role="combobox"
                      aria-expanded={search.isOpen}
                      aria-label={`Search ${config.brandName} collection`}
                      value={search.query}
                      onChange={(e) => search.setQuery(e.target.value)}
                      onKeyDown={search.handleInputKeyDown}
                      placeholder="Search kurtas, shawls, SKU..."
                      className="flex-1 min-w-0 bg-transparent text-xs text-[#0B0B0B] placeholder:text-[#6B7280] px-2 focus:outline-none"
                    />
                    {search.query && (
                      <button
                        type="button"
                        onClick={search.clear}
                        aria-label="Clear search query"
                        className="p-0.5 text-[#6B7280] hover:text-[#0B0B0B] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => search.close(true)}
                      aria-label="Close search"
                      className="ml-1 pl-1.5 border-l border-[#E6E3DA] text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] hover:text-[#064E3B] cursor-pointer"
                    >
                      Esc
                    </button>
                  </motion.div>
                ) : (
                  <motion.button
                    key="search-trigger"
                    ref={search.triggerRef}
                    type="button"
                    onClick={search.open}
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0.7 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: reducedMotion ? 0.01 : 0.16 }}
                    className="fx-btn-nav p-2 text-[#0B0B0B] hover:text-[#064E3B] cursor-pointer"
                    aria-label="Search collection"
                    title="Search"
                  >
                    <Search className="w-4.5 h-4.5 stroke-[1.75]" />
                  </motion.button>
                )}
              </AnimatePresence>

              {/* Desktop Results Popover */}
              <AnimatePresence>
                {search.isOpen && (
                  <motion.div
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                    animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: reducedMotion ? 0.01 : 0.2, ease: LUXURY_EASE }}
                    style={{ transformOrigin: 'top right' }}
                    className="absolute right-0 top-full mt-2.5 w-80 sm:w-96 bg-white border border-[#E6E3DA] shadow-[0_20px_48px_-16px_rgba(2,44,34,0.25)] z-50 overflow-hidden"
                  >
                    {renderSearchResults(false)}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile Search Toggle */}
            <button
              type="button"
              onClick={search.toggle}
              className="fx-btn-nav sm:hidden p-2 text-[#0B0B0B] hover:text-[#064E3B] cursor-pointer"
              aria-label={search.isOpen ? 'Close search' : 'Search collection'}
              aria-expanded={search.isOpen}
            >
              {search.isOpen ? (
                <X className="w-4.5 h-4.5 stroke-[1.75] text-[#064E3B]" />
              ) : (
                <Search className="w-4.5 h-4.5 stroke-[1.75]" />
              )}
            </button>

            <Link
              to="/wishlist"
              className="fx-btn-nav relative p-2 text-[#0B0B0B] hover:text-[#064E3B]"
              aria-label={`Wishlist with ${wishlistCount} items`}
              title="Wishlist"
            >
              <Heart className="w-4.5 h-4.5 stroke-[1.75]" />
              {wishlistCount > 0 && (
                <motion.span
                  key={wishlistCount}
                  initial={reducedMotion ? false : { scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                  className="absolute top-0.5 right-0.5 w-4 h-4 bg-[#D4AF37] text-[#022C22] text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums"
                >
                  {wishlistCount}
                </motion.span>
              )}
            </Link>

            <motion.button
              key={`cart-btn-${cartPulseKey}`}
              type="button"
              data-cart-target="true"
              onClick={openDrawer}
              initial={reducedMotion || cartPulseKey === 0 ? false : { scale: 1 }}
              animate={
                reducedMotion || cartPulseKey === 0
                  ? undefined
                  : { scale: [1, 1.2, 0.94, 1] }
              }
              transition={{ duration: 0.34, ease: LUXURY_EASE }}
              className="fx-btn-nav relative p-2 text-[#0B0B0B] hover:text-[#064E3B] cursor-pointer"
              aria-label={`Shopping bag with ${totalItemsCount} items`}
              title="Shopping Bag"
            >
              <ShoppingBag className="w-4.5 h-4.5 stroke-[1.75]" />
              {totalItemsCount > 0 && (
                <motion.span
                  key={totalItemsCount}
                  initial={reducedMotion ? false : { scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                  className="absolute top-0.5 right-0.5 w-4 h-4 bg-[#064E3B] text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums"
                >
                  {totalItemsCount}
                </motion.span>
              )}
            </motion.button>
          </div>
        </div>

        {/* Mobile Full-Width Expandable Search Panel */}
        <AnimatePresence>
          {search.isOpen && (
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: reducedMotion ? 0.01 : 0.24, ease: LUXURY_EASE }}
              className="sm:hidden overflow-hidden border-t border-[#E6E3DA] bg-white mt-3"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3">
                <div className="flex items-center gap-2 rounded-full border border-[#064E3B] bg-[#F8F7F2]/80 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#D4AF37]/40 px-3.5 py-2">
                  <Search className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
                  <input
                    type="text"
                    value={search.query}
                    onChange={(e) => search.setQuery(e.target.value)}
                    onKeyDown={search.handleInputKeyDown}
                    autoFocus
                    placeholder="Search kurtas, shawls, SKU..."
                    aria-label={`Search ${config.brandName} collection`}
                    className="flex-1 min-w-0 bg-transparent text-sm text-[#0B0B0B] placeholder:text-[#6B7280] focus:outline-none"
                  />
                  {search.query && (
                    <button
                      type="button"
                      onClick={search.clear}
                      aria-label="Clear search"
                      className="p-1 text-[#6B7280] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => search.close(false)}
                    aria-label="Close search panel"
                    className="pl-2 border-l border-[#E6E3DA] text-[11px] font-semibold uppercase tracking-wider text-[#064E3B] cursor-pointer shrink-0"
                  >
                    Close
                  </button>
                </div>
              </div>
              {renderSearchResults(true)}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0.01 : 0.22 }}
              className="fixed inset-0 bg-black/55 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { x: '-100%' }}
              animate={reducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { x: '-100%' }}
              transition={{ duration: reducedMotion ? 0.01 : 0.28, ease: LUXURY_EASE }}
              className="fixed inset-y-0 left-0 w-full max-w-xs bg-white z-50 flex flex-col justify-between border-r border-[#E6E3DA]"
            >
              <div>
                <div className="p-5 flex items-center justify-between border-b border-[#E6E3DA]">
                  <div onClick={() => setMobileMenuOpen(false)}>
                    <BrandLogo size="sm" variant="navbar" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 text-[#777777] hover:text-[#0B0B0B] cursor-pointer"
                    aria-label="Close menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="py-4 px-3 space-y-0.5 max-h-[65vh] overflow-y-auto">
                  {mobileNavLinks.map((link) => (
                    <Link
                      key={link.label}
                      to={link.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`block px-4 py-3 text-xs tracking-[0.14em] uppercase transition-colors ${
                        isActive(link.path)
                          ? 'bg-[#F8F7F2] text-[#064E3B] font-semibold'
                          : 'text-[#0B0B0B] hover:bg-[#F8F7F2]'
                      }`}
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="p-5 border-t border-[#E6E3DA] bg-[#F8F7F2] space-y-3">
                <div className="text-[11px] uppercase tracking-[0.14em] text-[#777777]">
                  Client Care &amp; WhatsApp
                </div>
                <a
                  href={`https://wa.me/${config.whatsappNumber.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fx-btn-primary fx-shimmer-sweep fx-arrow-slide flex items-center justify-between w-full py-2.5 px-4 bg-[#064E3B] text-white text-xs font-medium tracking-[0.14em] uppercase hover:bg-[#022C22]"
                >
                  <span>Chat on WhatsApp</span>
                  <ArrowUpRight className="w-4 h-4 text-[#D4AF37] fx-arrow-icon fx-arrow-diag" />
                </a>
                <div className="text-[11px] text-center text-[#777777] space-y-0.5 tabular-nums">
                  <div>{config.allPhonesDisplay}</div>
                  <div className="break-all">{config.email}</div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
