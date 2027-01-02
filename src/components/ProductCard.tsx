import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Eye, ShoppingBag, Images } from 'lucide-react';
import { Product } from '../data/products';
import { formatPKR } from '../utils/currency';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useVelocityTilt } from '../hooks/useMotionPrefs';
import {
  LiquidWishlistButton,
  ShimmerImage,
  AnimatedButton,
  ButtonStatus,
} from './motion/MotionPrimitives';
import { useFlyToCart } from './motion/FlyToCartLayer';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onQuickView }) => {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { flyToCart } = useFlyToCart();
  const inWishlist = isInWishlist(product.id);
  const { ref: cardRef, tiltHandlers } = useVelocityTilt<HTMLElement>({
    maxTilt: 4.2,
    perspective: 960,
    scale: 1.006,
  });
  const imageWrapRef = useRef<HTMLDivElement>(null);
  const [bagStatus, setBagStatus] = useState<ButtonStatus>('idle');
  const [showAltMobile, setShowAltMobile] = useState(false);

  const fallbackImg =
    product.gender === 'ladies'
      ? '/images/ladies_bin_saeed.jpg'
      : '/images/gents_wool_shadar.jpg';

  const hasAltImage = product.images.length > 1 && product.images[1] !== product.images[0];
  const altImage = hasAltImage ? product.images[1] : undefined;

  const handleAddToBag = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const defaultSize = product.availableSizes[0] || 'Standard';
    const defaultColor = product.availableColors[0];
    const ok = addToCart(product, defaultSize, defaultColor, 1);
    if (ok) {
      flyToCart(imageWrapRef.current, product.images[0] || fallbackImg);
    }
    setBagStatus(ok ? 'success' : 'error');
    window.setTimeout(() => setBagStatus('idle'), 950);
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

  const handleToggleAltMobile = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowAltMobile((prev) => !prev);
  };

  return (
    <article
      ref={cardRef}
      {...tiltHandlers}
      className="fx-card-bevel group relative flex flex-col bg-white border border-[#E6E3DA] hover:border-[#064E3B]/45 transition-colors overflow-hidden will-change-transform"
    >
      {/* Product Image with shimmer handoff and alternate photo reveal */}
      <div
        ref={imageWrapRef}
        className="relative aspect-3/4 w-full overflow-hidden bg-[#F8F7F2]"
      >
        <Link to={`/product/${product.id}`} className="block relative w-full h-full">
          <ShimmerImage
            src={product.images[0]}
            fallbackSrc={fallbackImg}
            alt={product.name}
            loading="lazy"
            wrapperClassName="w-full h-full"
            className={`w-full h-full object-cover object-top transition-all duration-700 ease-out group-hover:scale-104 ${
              altImage ? 'group-hover:opacity-0' : ''
            } ${showAltMobile && altImage ? 'opacity-0' : 'opacity-100'}`}
          />
          {altImage && (
            <img
              src={altImage}
              alt={`${product.name} alternate view`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
              className={`absolute inset-0 w-full h-full object-cover object-top transition-all duration-500 ease-out pointer-events-none group-hover:scale-104 ${
                showAltMobile
                  ? 'opacity-100'
                  : 'opacity-0 group-hover:opacity-100'
              }`}
            />
          )}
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

        {/* Mobile touch-friendly alternate image toggle */}
        {altImage && (
          <button
            type="button"
            onClick={handleToggleAltMobile}
            aria-label={showAltMobile ? 'Show primary photo' : 'Show alternate photo'}
            aria-pressed={showAltMobile}
            className="fx-btn-tactile sm:hidden absolute bottom-2.5 end-2.5 z-10 inline-flex items-center gap-1 px-2 py-1 bg-white/90 text-[#0B0B0B] text-[10px] font-semibold tabular-nums border border-[#E6E3DA] cursor-pointer"
          >
            <Images className="w-3 h-3 text-[#064E3B]" />
            <span>{showAltMobile ? '2/2' : '1/2'}</span>
          </button>
        )}

        {/* Liquid Heart Wishlist Toggle */}
        <LiquidWishlistButton
          active={inWishlist}
          onToggle={handleWishlistToggle}
          ariaLabel={inWishlist ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          size="md"
          className={`absolute top-3 right-3 p-2 z-10 transition-colors ${
            inWishlist ? 'bg-white shadow-xs' : 'bg-white/88 hover:bg-white'
          }`}
        />

        {/* Desktop Quick Actions */}
        <div className="absolute inset-x-3 bottom-3 hidden sm:flex items-center gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200 z-10">
          {onQuickView && (
            <button
              type="button"
              onClick={handleQuickViewClick}
              className="fx-btn-secondary fx-shimmer-sweep py-2.5 px-3 bg-white/95 hover:bg-white text-[#0B0B0B] text-[10px] font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-1.5 cursor-pointer"
              aria-label={`Quick view ${product.name}`}
            >
              <Eye className="w-3.5 h-3.5 text-[#064E3B]" />
              <span>View</span>
            </button>
          )}
          <AnimatedButton
            type="button"
            status={bagStatus}
            successLabel="Added"
            errorLabel="Limit"
            onClick={handleAddToBag}
            icon={<ShoppingBag className="w-3.5 h-3.5" />}
            className="fx-btn-primary fx-shimmer-sweep flex-1 py-2.5 px-3 bg-[#064E3B] hover:bg-[#022C22] text-white text-[10px] font-semibold tracking-[0.14em] uppercase"
          >
            Add to Bag
          </AnimatedButton>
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
          <AnimatedButton
            type="button"
            status={bagStatus}
            successLabel="Added"
            errorLabel="Limit"
            onClick={handleAddToBag}
            icon={<ShoppingBag className="w-3.5 h-3.5" />}
            className="fx-btn-primary fx-shimmer-sweep sm:hidden w-full py-2.5 px-3 bg-[#064E3B] hover:bg-[#022C22] text-white text-[10px] font-semibold tracking-[0.14em] uppercase"
          >
            Add to Bag
          </AnimatedButton>
        </div>
      </div>
    </article>
  );
};
