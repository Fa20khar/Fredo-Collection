import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Heart, ShoppingBag, Menu, X, ArrowUpRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useStore } from '../context/StoreContext';
import { SearchModal } from './SearchModal';
import { BrandLogo } from './BrandLogo';

export const Navbar: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  const { totalItemsCount, openDrawer } = useCart();
  const { wishlistCount } = useWishlist();
  const { config } = useStore();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  // Clean 5-link primary navigation to keep single-row top bar uncrowded
  const primaryNavLinks = [
    { label: 'Home', path: '/' },
    { label: 'Men', path: '/shop?gender=gents' },
    { label: 'Women', path: '/shop?gender=ladies' },
    { label: 'New Arrivals', path: '/shop?filter=new' },
    { label: 'Contact', path: '/contact' },
  ];

  // Extended links available in mobile drawer
  const mobileNavLinks = [
    ...primaryNavLinks,
    { label: 'Best Sellers', path: '/shop?filter=bestsellers' },
    { label: 'Sale', path: '/shop?filter=sale' },
    { label: 'About Us', path: '/about' },
    { label: 'Support & FAQs', path: '/support' },
  ];

  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && (location.pathname + location.search) === path) return true;
    return false;
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 bg-white/95 backdrop-blur-md ${
          isScrolled
            ? 'border-b border-[#E6E3DA] py-3'
            : 'border-b border-[#E6E3DA]/70 py-4'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-[#0B0B0B] hover:text-[#064E3B] transition-colors cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <BrandLogo size="md" variant="navbar" />
          </div>

          {/* Zone 2: Concise Primary Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-8 text-xs font-medium tracking-[0.14em] uppercase text-[#0B0B0B]"
          >
            {primaryNavLinks.map((link) => {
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
                    <span className="absolute bottom-0 left-0 right-0 h-px bg-[#D4AF37]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Search, Wishlist, Bag */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="p-2 text-[#0B0B0B] hover:text-[#064E3B] transition-colors cursor-pointer"
              aria-label="Search collection"
              title="Search"
            >
              <Search className="w-4.5 h-4.5 stroke-[1.75]" />
            </button>

            <Link
              to="/wishlist"
              className="relative p-2 text-[#0B0B0B] hover:text-[#064E3B] transition-colors"
              aria-label={`Wishlist with ${wishlistCount} items`}
              title="Wishlist"
            >
              <Heart className="w-4.5 h-4.5 stroke-[1.75]" />
              {wishlistCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-[#D4AF37] text-[#022C22] text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              className="relative p-2 text-[#0B0B0B] hover:text-[#064E3B] transition-colors cursor-pointer"
              aria-label={`Shopping bag with ${totalItemsCount} items`}
              title="Shopping Bag"
            >
              <ShoppingBag className="w-4.5 h-4.5 stroke-[1.75]" />
              {totalItemsCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-[#064E3B] text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                  {totalItemsCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-full max-w-xs bg-white z-50 flex flex-col justify-between border-r border-[#E6E3DA]">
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

              <div className="py-4 px-3 space-y-0.5">
                {mobileNavLinks.map((link) => (
                  <Link
                    key={link.label}
                    to={link.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block px-4 py-3 text-xs tracking-[0.14em] uppercase transition-colors ${
                      isActive(link.path)
                        ? 'bg-[#F8F7F2] text-[#064E3B] font-semibold border-l-2 border-[#D4AF37]'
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
                className="flex items-center justify-between w-full py-2.5 px-4 bg-[#064E3B] text-white text-xs font-medium tracking-[0.14em] uppercase hover:bg-[#022C22] transition-colors"
              >
                <span>Chat on WhatsApp</span>
                <ArrowUpRight className="w-4 h-4 text-[#D4AF37]" />
              </a>
              <div className="text-[11px] text-center text-[#777777] space-y-0.5 tabular-nums">
                <div>{config.allPhonesDisplay}</div>
                <div className="break-all">{config.email}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      <SearchModal isOpen={searchModalOpen} onClose={() => setSearchModalOpen(false)} />
    </>
  );
};
