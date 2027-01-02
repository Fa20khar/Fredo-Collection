import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { X, ShoppingBag, MessageCircle, ArrowRight, Ruler, ZoomIn } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product } from '../data/products';
import { formatPKR } from '../utils/currency';
import { getColorHex, isLightColor } from '../utils/colors';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { generateProductInquiryUrl, openWhatsAppSafely } from '../utils/whatsapp';
import { SizeGuideModal } from './SizeGuideModal';
import { LiquidWishlistButton, AnimatedButton } from './motion/MotionPrimitives';
import { useFlyToCart } from './motion/FlyToCartLayer';
import { useReducedMotion } from '../hooks/useMotionPrefs';

interface QuickViewModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({ product, isOpen, onClose }) => {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { config } = useStore();
  const { showToast } = useToast();
  const { flyToCart } = useFlyToCart();

  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [validationError, setValidationError] = useState('');
  const [justAdded, setJustAdded] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [isImageHovered, setIsImageHovered] = useState(false);
  const [imageZoomPos, setImageZoomPos] = useState({ x: 50, y: 50 });
  const [imgLoaded, setImgLoaded] = useState(false);
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const mainImgRef = useRef<HTMLImageElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (product) {
      setSelectedSize(product.availableSizes[0] || '');
      setSelectedColor(product.availableColors[0] || '');
      setQuantity(1);
      setSelectedImageIndex(0);
      setValidationError('');
      setJustAdded(false);
    }
  }, [product]);

  const activeImgSrc = product ? product.images[selectedImageIndex] || product.images[0] : '';
  useEffect(() => {
    if (
      mainImgRef.current &&
      mainImgRef.current.complete &&
      mainImgRef.current.naturalWidth > 0 &&
      mainImgRef.current.getAttribute('src') === activeImgSrc
    ) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [activeImgSrc, isOpen]);

  useEffect(() => {
    if (!isOpen || isSizeGuideOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSizeGuideOpen, onClose]);

  const inWishlist = product ? isInWishlist(product.id) : false;
  const hasStockNumber = product && typeof product.stockQuantity === 'number';
  const stockCount = product
    ? hasStockNumber
      ? Math.max(0, product.stockQuantity!)
      : product.inStock
        ? undefined
        : 0
    : 0;
  const isOutOfStock = stockCount === 0;
  const maxQty = typeof stockCount === 'number' && stockCount > 0 ? stockCount : undefined;
  const discountPercent =
    product && product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const handleSelectColor = (color: string) => {
    if (!product) return;
    setSelectedColor(color);
    setValidationError('');
    if (product.colorImages && typeof product.colorImages[color] === 'number') {
      const idx = product.colorImages[color];
      if (idx >= 0 && idx < product.images.length) {
        setSelectedImageIndex(idx);
      }
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    if (isOutOfStock) {
      setValidationError('This item is currently out of stock.');
      return;
    }
    if (product.availableSizes.length > 0 && !selectedSize) {
      setValidationError('Please select a size before adding to bag.');
      return;
    }
    setValidationError('');
    const ok = addToCart(product, selectedSize || 'Standard', selectedColor, quantity);
    if (ok) {
      flyToCart(imageContainerRef.current, activeImgSrc);
      setJustAdded(true);
      window.setTimeout(() => {
        setJustAdded(false);
        onClose();
      }, 650);
    }
  };

  const handleWhatsAppInquiry = () => {
    if (!product) return;
    const url = generateProductInquiryUrl(
      product.name,
      product.price,
      selectedSize,
      selectedColor,
      config.whatsappNumber,
      product.sku || product.id
    );
    const { opened } = openWhatsAppSafely(url);
    if (!opened) {
      showToast('Popup blocked — allow popups or use the floating WhatsApp button.', 'error');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && product && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.2 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          onClick={onClose}
        />

        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view: ${product.name}`}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-3xl bg-white border border-[#E6E3DA] overflow-hidden z-10 my-8"
        >
        <button
          type="button"
          onClick={onClose}
          className="fx-btn-tactile absolute top-3.5 right-3.5 z-20 p-2 bg-white/95 hover:bg-[#F8F7F2] text-[#0B0B0B] cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Image */}
          <div className="bg-[#F8F7F2] p-5 flex flex-col justify-between">
            <div
              ref={imageContainerRef}
              onMouseMove={(e) => {
                if (!imageContainerRef.current) return;
                const rect = imageContainerRef.current.getBoundingClientRect();
                const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                setImageZoomPos({ x, y });
              }}
              onMouseEnter={() => setIsImageHovered(true)}
              onMouseLeave={() => setIsImageHovered(false)}
              className="relative aspect-3/4 overflow-hidden bg-white cursor-crosshair select-none"
            >
              {!imgLoaded && (
                <div aria-hidden="true" className="absolute inset-0 velmora-shimmer pointer-events-none" />
              )}
              <img
                ref={mainImgRef}
                src={activeImgSrc}
                onLoad={() => setImgLoaded(true)}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallbackApplied) {
                    img.dataset.fallbackApplied = '1';
                    img.src =
                      product.gender === 'ladies'
                        ? '/images/ladies_bin_saeed.jpg'
                        : '/images/gents_wool_shadar.jpg';
                  }
                  setImgLoaded(true);
                }}
                alt={product.name}
                referrerPolicy="no-referrer"
                style={{
                  transformOrigin: `${imageZoomPos.x}% ${imageZoomPos.y}%`,
                  transform: isImageHovered ? 'scale(2.2)' : 'scale(1)',
                  transition: isImageHovered
                    ? 'transform 0.08s ease-out, opacity 0.25s ease-out'
                    : 'transform 0.25s ease-out, opacity 0.25s ease-out',
                }}
                className={`w-full h-full object-cover object-top pointer-events-none ${
                  imgLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
              {discountPercent > 0 && (
                <span className="absolute top-3 left-3 text-[10px] font-semibold px-2 py-0.5 bg-[#9B1C1C] text-white uppercase tracking-[0.12em]">
                  Save {discountPercent}%
                </span>
              )}
              <div
                className={`absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium pointer-events-none ${
                  isImageHovered ? 'bg-[#064E3B]/90 text-white' : 'bg-black/55 text-white/95'
                }`}
              >
                <ZoomIn className="w-3 h-3 text-[#D4AF37]" />
                <span>{isImageHovered ? '2.2x Zoom' : 'Hover to zoom'}</span>
              </div>
            </div>

            {product.images.length > 1 && (
              <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`relative w-14 h-16 overflow-hidden border-2 shrink-0 cursor-pointer ${
                      selectedImageIndex === idx ? 'border-[#064E3B]' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} thumb ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="p-6 sm:p-7 flex flex-col justify-between max-h-[82vh] overflow-y-auto">
            <div className="space-y-4">
              <div>
                <div className="text-[10px] uppercase tracking-[0.16em] text-[#6B7280] font-medium">
                  {product.gender === 'gents' ? 'Men' : 'Women'} · {product.categoryName}
                  {product.sku ? ` · ${product.sku}` : ''}
                </div>
                <h3 className="font-serif text-2xl font-normal text-[#0B0B0B] mt-1 leading-snug">
                  {product.name}
                </h3>
                <div className="mt-2 flex items-baseline gap-3 flex-wrap">
                  <span className="text-xl font-semibold text-[#064E3B] tabular-nums">
                    {formatPKR(product.price)}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-sm text-[#6B7280] line-through tabular-nums">
                      {formatPKR(product.originalPrice)}
                    </span>
                  )}
                </div>
              </div>

              <div className="text-xs text-[#6B7280] space-y-1 py-3 border-y border-[#E6E3DA]">
                <div><strong className="text-[#0B0B0B]">Fabric:</strong> {product.fabric}</div>
                <div><strong className="text-[#0B0B0B]">Pieces:</strong> {product.pieces}</div>
              </div>

              {/* Color swatches */}
              {product.availableColors.length > 0 && (
                <div>
                  <div className="text-xs text-[#6B7280] mb-2">
                    Color: <span className="font-semibold text-[#0B0B0B]">{selectedColor}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.availableColors.map((color) => {
                      const hex = getColorHex(color);
                      const light = isLightColor(hex);
                      const active = selectedColor === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => handleSelectColor(color)}
                          aria-pressed={active}
                          className={`fx-btn-tactile inline-flex items-center gap-2 px-2.5 py-1.5 text-xs border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#064E3B] bg-[#F8F7F2] font-semibold text-[#064E3B]'
                              : 'border-[#E6E3DA] text-[#0B0B0B] hover:border-[#064E3B]/60'
                          }`}
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded-full shrink-0 ${
                              light ? 'border border-[#0B0B0B]/25' : ''
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                          <span>{color}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sizes */}
              {product.availableSizes.length > 0 && (
                <div>
                  <div className="flex items-center justify-between text-xs text-[#6B7280] mb-2">
                    <span>Size: <strong className="text-[#064E3B]">{selectedSize || 'Choose'}</strong></span>
                    <button
                      type="button"
                      onClick={() => setIsSizeGuideOpen(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#064E3B] hover:text-[#C5A45A] underline cursor-pointer"
                    >
                      <Ruler className="w-3 h-3" />
                      <span>Size Guide</span>
                    </button>
                  </div>
                  {validationError && (
                    <div role="alert" className="text-[#9B1C1C] font-medium text-xs mb-2">
                      {validationError}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {product.availableSizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => {
                          setSelectedSize(size);
                          setValidationError('');
                        }}
                        className={`fx-btn-tactile min-h-[38px] px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                          selectedSize === size
                            ? 'border-[#064E3B] bg-[#064E3B] text-white'
                            : 'border-[#E6E3DA] bg-white text-[#0B0B0B] hover:border-[#064E3B]'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Qty */}
              <div className="flex items-center gap-3">
                <span className="text-xs text-[#6B7280]">Quantity:</span>
                <div className="flex items-center border border-[#E6E3DA] bg-[#F8F7F2]">
                  <button
                    type="button"
                    disabled={quantity <= 1 || isOutOfStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="fx-btn-tactile w-9 h-9 text-[#0B0B0B] hover:bg-[#E6E3DA] disabled:opacity-40 cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="w-9 text-center text-xs font-semibold tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    disabled={isOutOfStock || (typeof maxQty === 'number' && quantity >= maxQty)}
                    onClick={() =>
                      setQuantity((q) => (typeof maxQty === 'number' ? Math.min(maxQty, q + 1) : q + 1))
                    }
                    className="fx-btn-tactile w-9 h-9 text-[#0B0B0B] hover:bg-[#E6E3DA] disabled:opacity-40 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-5 mt-5 border-t border-[#E6E3DA] space-y-2.5">
              <div className="flex items-center gap-2.5">
                <AnimatedButton
                  type="button"
                  status={justAdded ? 'success' : 'idle'}
                  successLabel="Added to Bag"
                  onClick={handleAddToCart}
                  disabled={justAdded || isOutOfStock}
                  icon={<ShoppingBag className="w-4 h-4" />}
                  className="fx-btn-primary fx-shimmer-sweep flex-1 min-h-[44px] px-4 bg-[#064E3B] hover:bg-[#022C22] disabled:bg-neutral-300 text-white text-xs font-semibold tracking-[0.16em] uppercase"
                >
                  {isOutOfStock ? 'Out of Stock' : 'Add to Bag'}
                </AnimatedButton>

                <LiquidWishlistButton
                  active={inWishlist}
                  onToggle={() => toggleWishlist(product.id)}
                  ariaLabel={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
                  size="lg"
                  className={`w-11 h-11 border shrink-0 ${
                    inWishlist ? 'border-[#D4AF37]/70 bg-[#F8F7F2]' : 'border-[#E6E3DA]'
                  }`}
                />
              </div>

              <button
                type="button"
                onClick={handleWhatsAppInquiry}
                className="fx-btn-secondary fx-shimmer-sweep w-full min-h-[42px] px-4 border border-[#064E3B] text-[#064E3B] hover:bg-[#064E3B]/5 text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Inquiry</span>
              </button>

              <div className="text-center pt-1">
                <Link
                  to={`/product/${product.id}`}
                  onClick={onClose}
                  className="fx-arrow-slide inline-flex items-center gap-1 text-xs text-[#064E3B] hover:text-[#C5A45A] font-medium"
                >
                  <span>View full details</span>
                  <ArrowRight className="fx-arrow-icon w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
        defaultGender={product.gender}
      />
      </div>
      )}
    </AnimatePresence>
  );
};
