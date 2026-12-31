import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { Product } from '../data/products';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../utils/currency';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose }) => {
  const { products } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setResults([]);
    }
  }, [isOpen]);

  useEffect(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      setResults([]);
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
  }, [query, products]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'Enter' && query.trim()) {
      navigate(`/shop?search=${encodeURIComponent(query.trim())}`);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
      <div className="fixed inset-0 bg-black/55 backdrop-blur-xs" onClick={onClose} />

      <div className="relative w-full max-w-2xl bg-white border border-[#E6E3DA] overflow-hidden z-10">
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
                    className="text-xs px-3 py-1.5 bg-[#F8F7F2] hover:bg-[#E6E3DA] text-[#0B0B0B] transition-colors cursor-pointer"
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
                {results.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => {
                      navigate(`/product/${product.id}`);
                      onClose();
                    }}
                    className="w-full text-left flex items-center gap-4 py-2.5 px-2 hover:bg-[#F8F7F2] cursor-pointer transition-colors"
                  >
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-16 object-cover bg-[#F8F7F2] shrink-0"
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
      </div>
    </div>
  );
};
