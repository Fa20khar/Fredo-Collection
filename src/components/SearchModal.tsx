import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Search, X, ArrowRight } from 'lucide-react';
import { Product } from '../data/products';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../utils/currency';
import { useReducedMotion } from '../hooks/useMotionPrefs';
import { ShimmerImage } from './motion/MotionPrimitives';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LUXURY_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose }) => {
  const { products } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (isOpen) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 50);
      return () => window.clearTimeout(id);
    }
    setQuery('');
    setResults([]);
    setActiveIndex(-1);
    return undefined;
  }, [isOpen]);

  useEffect(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      setResults([]);
      setActiveIndex(-1);
      return;
    }

    const filtered = products.filter(
      (p) =>
        p.name.toLowerCase().includes(trimmed) ||
        p.categoryName.toLowerCase().includes(trimmed) ||
        p.fabric.toLowerCase().includes(trimmed) ||
        p.description.toLowerCase().includes(trimmed) ||
        p.gender.toLowerCase().includes(trimmed) ||
        (p.sku || '').toLowerCase().includes(trimmed)
    );

    setResults(filtered.slice(0, 6));
    setActiveIndex(-1);
  }, [query, products]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown' && results.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp' && results.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === 'Enter') {
      if (activeIndex >= 0 && results[activeIndex]) {
        navigate(`/product/${results[activeIndex].id}`);
        onClose();
      } else if (query.trim()) {
        navigate(`/shop?search=${encodeURIComponent(query.trim())}`);
        onClose();
      }
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.2 }}
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={onClose}
          />

          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.98 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.22, ease: LUXURY_EASE }}
            className="relative w-full max-w-2xl bg-white border border-[#E6E3DA] overflow-hidden z-10"
          >
            <div className="p-4 border-b border-[#E6E3DA] flex items-center gap-3">
              <Search className="w-4.5 h-4.5 text-[#064E3B]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search by name, SKU, fabric, or category..."
                className="w-full text-sm focus:outline-none text-[#0B0B0B] placeholder:text-[#777777]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-[#777777] hover:text-[#0B0B0B] p-1 cursor-pointer"
                  aria-label="Clear"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="text-[#777777] hover:text-[#0B0B0B] p-1 border-l border-[#E6E3DA] pl-3 text-[11px] tracking-wider uppercase cursor-pointer"
              >
                Esc
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-4">
              {query.trim() === '' ? (
                <div className="py-8 text-center text-sm text-[#777777]">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0B0B0B] mb-3">
                    Popular Searches
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {['Kurta', 'Dhanak', 'Velvet Shawl', 'Wool Shadar', 'Waistcoat'].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setQuery(tag)}
                        className="text-xs px-3 py-1.5 rounded-full bg-[#F8F7F2] hover:bg-[#064E3B] hover:text-white text-[#0B0B0B] transition-colors cursor-pointer"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              ) : results.length > 0 ? (
                <div className="space-y-3">
                  <div className="text-[11px] text-[#777777] uppercase tracking-[0.14em] px-2">
                    Matching Items ({results.length})
                  </div>
                  <div className="divide-y divide-[#E6E3DA]">
                    {results.map((product, idx) => (
                      <button
                        key={product.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => {
                          navigate(`/product/${product.id}`);
                          onClose();
                        }}
                        className={`w-full text-left flex items-center gap-4 py-2.5 px-2 cursor-pointer transition-colors ${
                          activeIndex === idx ? 'bg-[#F8F7F2]' : 'hover:bg-[#F8F7F2]'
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
                          wrapperClassName="w-12 h-16 bg-[#F8F7F2] shrink-0"
                          className="w-full h-full object-cover object-top"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-[10px] text-[#777777] uppercase tracking-[0.14em]">
                            {product.gender === 'gents' ? 'Men' : 'Women'} · {product.categoryName}
                          </div>
                          <div className="text-sm font-medium text-[#0B0B0B] truncate">
                            {product.name}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-semibold text-[#064E3B] tabular-nums">
                            {formatPKR(product.price)}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        navigate(`/shop?search=${encodeURIComponent(query.trim())}`);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#064E3B] hover:text-[#C5A45A] py-2 cursor-pointer"
                    >
                      <span>View all results</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-[#777777] text-sm">
                  <p className="font-serif text-lg text-[#0B0B0B] mb-1">No items found</p>
                  <p>No pieces matched &ldquo;{query}&rdquo;.</p>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/shop');
                      onClose();
                    }}
                    className="mt-4 px-5 py-2.5 text-xs font-semibold tracking-[0.14em] uppercase bg-[#064E3B] text-white hover:bg-[#022C22] cursor-pointer"
                  >
                    Browse Collection
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
