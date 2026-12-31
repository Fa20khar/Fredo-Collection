import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Eye, ShoppingBag } from 'lucide-react';
import { Product } from '../data/products';
import { formatPKR } from '../utils/currency';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onQuickView }) => {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const inWishlist = isInWishlist(product.id);

  const handleAddToBag = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const defaultSize = product.availableSizes[0] || 'Standard';
    const defaultColor = product.availableColors[0];
    addToCart(product, defaultSize, defaultColor, 1);
  };

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  const handleQuickViewClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onQuickView) onQuickView(product);
  };

  return (
    <article className="group relative flex flex-col bg-white border border-[#E6E3DA] hover:border-[#064E3B]/45 transition-colors overflow-hidden">
      {/* Product Image */}
      <div className="relative aspect-3/4 w-full overflow-hidden bg-[#F8F7F2]">
        <Link to={`/product/${product.id}`} className="block w-full h-full">
          <img
            src={product.images[0]}
            onError={(e) => {
              const fallback =
                product.gender === 'ladies'
                  ? '/images/ladies_bin_saeed.jpg'
                  : '/images/gents_wool_shadar.jpg';
              (e.target as HTMLImageElement).src = fallback;
            }}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-104"
          />
        </Link>

        {/* Minimal Editorial Tags */}
        <div className="absolute top-3 left-3 flex flex-col gap-1 z-10 pointer-events-none">
          {product.onSale && (
            <span className="text-[10px] font-semibold tracking-[0.16em] uppercase px-2.5 py-1 bg-[#9B1C1C] text-white">
              Sale
            </span>
          )}
          {!product.onSale && product.isNew && (
            <span className="text-[10px] font-semibold tracking-[0.16em] uppercase px-2.5 py-1 bg-[#064E3B] text-white">
              New
            </span>
          )}
        </div>

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={handleWishlistToggle}
          aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-3 right-3 p-2 transition-colors z-10 cursor-pointer ${
            inWishlist
              ? 'bg-white text-[#9B1C1C]'
              : 'bg-white/85 text-[#0B0B0B] hover:text-[#9B1C1C] hover:bg-white'
          }`}
        >
          <Heart className={`w-4 h-4 stroke-[1.6] ${inWishlist ? 'fill-current' : ''}`} />
        </button>

        {/* Desktop Quick Actions */}
        <div className="absolute inset-x-3 bottom-3 hidden sm:flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
          {onQuickView && (
            <button
              type="button"
              onClick={handleQuickViewClick}
              className="py-2.5 px-3 bg-white/95 hover:bg-white text-[#0B0B0B] text-[10px] font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              aria-label="Quick view"
            >
              <Eye className="w-3.5 h-3.5 text-[#064E3B]" />
              <span>View</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleAddToBag}
            className="flex-1 py-2.5 px-3 bg-[#064E3B] hover:bg-[#022C22] text-white text-[10px] font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Add to Bag</span>
          </button>
        </div>
      </div>

      {/* Details */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="text-[10px] tracking-[0.16em] uppercase text-[#777777] font-medium flex items-center gap-1.5">
            <span>{product.gender === 'gents' ? 'Men' : 'Women'}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{product.categoryName}</span>
          </div>

          <Link
            to={`/product/${product.id}`}
            className="mt-1.5 block font-serif text-base font-normal text-[#0B0B0B] hover:text-[#064E3B] transition-colors line-clamp-2 leading-snug"
          >
            {product.name}
          </Link>
        </div>

        <div className="pt-3 border-t border-[#E6E3DA] space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-sm font-semibold text-[#064E3B] tabular-nums">
                {formatPKR(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-xs text-[#777777] line-through tabular-nums">
                  {formatPKR(product.originalPrice)}
                </span>
              )}
            </div>
          </div>

          {/* Available sizes preview */}
          <p className="text-[11px] text-[#777777] truncate">
            {product.availableSizes.slice(0, 3).join(' · ')}
            {product.availableSizes.length > 3 ? ` +${product.availableSizes.length - 3}` : ''}
          </p>

          {/* Mobile Add to Bag */}
          <button
            type="button"
            onClick={handleAddToBag}
            className="sm:hidden w-full py-2.5 px-3 bg-[#064E3B] hover:bg-[#022C22] text-white text-[10px] font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Add to Bag</span>
          </button>
        </div>
      </div>
    </article>
  );
};
