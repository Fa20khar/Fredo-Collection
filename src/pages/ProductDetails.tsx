import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShoppingBag,
  MessageCircle,
  Truck,
  ShieldCheck,
  RotateCcw,
  Check,
  ChevronRight,
  Ruler,
  MoreHorizontal,
  Link2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product } from '../data/products';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { formatPKR } from '../utils/currency';
import { getColorHex, isLightColor } from '../utils/colors';
import { generateProductInquiryUrl, openWhatsAppSafely } from '../utils/whatsapp';
import { ProductCard } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { ProductGallery } from '../components/ProductGallery';
import {
  AnimatedTabPill,
  AnimatedButton,
  LiquidWishlistButton,
  OriginAwareMenu,
  StaggerGrid,
  StaggerItem,
} from '../components/motion/MotionPrimitives';
import { useFlyToCart } from '../components/motion/FlyToCartLayer';
import { SmoothCarousel } from '../components/motion/SmoothCarousel';
import { useReducedMotion } from '../hooks/useMotionPrefs';

const RECENTLY_VIEWED_KEY = 'velmora_recently_viewed_v1';

export const ProductDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { products, config } = useStore();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { showToast } = useToast();
  const { flyToCart } = useFlyToCart();

  const product = products.find((p) => p.id === id);

  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [validationError, setValidationError] = useState('');
  const [activeTab, setActiveTab] = useState<'description' | 'care' | 'delivery'>('description');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [justAdded, setJustAdded] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (!product) return;

    document.title = `${product.name} | ${config.brandName}`;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute(
        'content',
        `${product.name} — ${formatPKR(product.price)}. ${product.description.slice(0, 130)}`
      );
    }

    setSelectedSize(product.availableSizes.length === 1 ? product.availableSizes[0] : product.availableSizes[0] || '');
    setSelectedColor(product.availableColors[0] || '');
    setGalleryIndex(0);
    setQuantity(1);
    setValidationError('');
    setJustAdded(false);

    // Track recently viewed in localStorage
    try {
      const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      const list = Array.isArray(parsed)
        ? parsed.filter((pid): pid is string => typeof pid === 'string' && pid !== product.id)
        : [];
      const updated = [product.id, ...list].slice(0, 5);
      localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated));
      setRecentIds(list.slice(0, 4));
    } catch {
      setRecentIds([]);
    }
  }, [id, product, config.brandName]);

  if (!product) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center bg-white">
        <h2 className="font-serif text-3xl text-[#0B0B0B]">Item Not Found</h2>
        <p className="text-sm text-[#6B7280] mt-2">
          This piece is not currently available in our catalog.
        </p>
        <Link
          to="/shop"
          className="fx-btn-primary fx-shimmer-sweep mt-6 px-6 py-3 bg-[#064E3B] text-white text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#022C22]"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const inWishlist = isInWishlist(product.id);
  const hasStockNumber = typeof product.stockQuantity === 'number';
  const stockCount = hasStockNumber ? Math.max(0, product.stockQuantity!) : (product.inStock ? undefined : 0);
  const isOutOfStock = stockCount === 0;
  const maxQty = typeof stockCount === 'number' && stockCount > 0 ? stockCount : undefined;

  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const feeConfigured =
    typeof config.estimatedDeliveryFee === 'number' &&
    Number.isFinite(config.estimatedDeliveryFee) &&
    config.estimatedDeliveryFee >= 0;

  const handleSelectColor = (color: string) => {
    setSelectedColor(color);
    setValidationError('');
    if (product.colorImages && typeof product.colorImages[color] === 'number') {
      const idx = product.colorImages[color];
      if (idx >= 0 && idx < product.images.length) {
        setGalleryIndex(idx);
      }
    }
  };

  const handleAddToCart = () => {
    if (isOutOfStock) {
      setValidationError('This item is currently out of stock.');
      showToast('This item is currently out of stock.', 'error');
      return;
    }
    if (product.availableSizes.length > 0 && !selectedSize) {
      setValidationError('Please select a size before adding to bag.');
      showToast('Please select a size first.', 'error');
      return;
    }
    if (product.availableColors.length > 0 && !selectedColor) {
      setValidationError('Please select a color before adding to bag.');
      showToast('Please select a color first.', 'error');
      return;
    }
    if (quantity < 1 || (maxQty && quantity > maxQty)) {
      setValidationError(`Please select a quantity between 1 and ${maxQty || 1}.`);
      return;
    }

    setValidationError('');
    const ok = addToCart(product, selectedSize || 'Standard', selectedColor, quantity);
    if (ok) {
      const activeImg = product.images[galleryIndex] || product.images[0] || '';
      const galleryEl = document.querySelector<HTMLElement>('[data-product-gallery="true"]');
      flyToCart(galleryEl, activeImg);
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1800);
    }
  };

  const handleWhatsAppInquiry = () => {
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

  const handleCopyProductLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Product link copied to clipboard.');
    } catch {
      showToast('Could not copy link automatically.', 'error');
    }
  };

  const relatedProducts = products
    .filter((p) => p.id !== product.id && (p.category === product.category || p.gender === product.gender))
    .slice(0, 4);

  const recentlyViewed = recentIds
    .map((rid) => products.find((p) => p.id === rid))
    .filter((p): p is Product => Boolean(p && p.id !== product.id))
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-white pb-20 lg:pb-0">
      {/* Breadcrumb */}
      <div className="border-b border-[#E6E3DA] bg-[#F8F7F2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <nav className="flex items-center gap-2 text-xs text-[#6B7280] overflow-x-auto whitespace-nowrap">
            <Link to="/" className="hover:text-[#0B0B0B]">Home</Link>
            <ChevronRight className="w-3 h-3 shrink-0" />
            <Link to="/shop" className="hover:text-[#0B0B0B]">Shop</Link>
            <ChevronRight className="w-3 h-3 shrink-0" />
            <Link to={`/shop?gender=${product.gender}`} className="hover:text-[#0B0B0B]">
              {product.gender === 'gents' ? 'Men' : 'Women'}
            </Link>
            <ChevronRight className="w-3 h-3 shrink-0" />
            <span className="text-[#0B0B0B] font-medium truncate max-w-xs">{product.name}</span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Gallery (vertical thumbnails on desktop, horizontal on mobile) */}
          <div className="lg:col-span-7 lg:sticky lg:top-24" data-product-gallery="true">
            <ProductGallery
              images={product.images}
              productName={product.name}
              onSale={product.onSale || discountPercent > 0}
              discountPercent={discountPercent}
              gender={product.gender}
              activeIndex={galleryIndex}
              onIndexChange={setGalleryIndex}
            />
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            <div>
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#6B7280] font-medium flex-wrap">
                <span className="text-[#C5A45A] font-semibold">
                  {product.gender === 'gents' ? "Men's Collection" : "Women's Collection"}
                </span>
                <span aria-hidden="true">·</span>
                <span>{product.categoryName}</span>
                {product.sku && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">SKU {product.sku}</span>
                  </>
                )}
              </div>

              <div className="flex items-start justify-between gap-3 mt-2">
                <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#0B0B0B] leading-tight text-balance">
                  {product.name}
                </h1>
                <OriginAwareMenu
                  align="end"
                  title="Product Actions"
                  items={[
                    {
                      id: 'copy-link',
                      label: 'Copy Product Link',
                      description: 'Share this piece with friends or family',
                      icon: <Link2 className="w-3.5 h-3.5" />,
                      onSelect: handleCopyProductLink,
                    },
                    {
                      id: 'size-guide',
                      label: 'Open Size Guide',
                      description: 'Measurements & fit tips',
                      icon: <Ruler className="w-3.5 h-3.5" />,
                      onSelect: () => setIsSizeGuideOpen(true),
                    },
                    {
                      id: 'wa-ask',
                      label: 'Ask on WhatsApp',
                      description: 'Direct fabric or sizing inquiry',
                      icon: <MessageCircle className="w-3.5 h-3.5" />,
                      onSelect: handleWhatsAppInquiry,
                    },
                  ]}
                  trigger={({ isOpen, ...buttonProps }) => (
                    <button
                      {...buttonProps}
                      aria-expanded={isOpen}
                      type="button"
                      aria-label="More product actions"
                      className="fx-btn-tactile p-2 border border-[#E6E3DA] hover:border-[#064E3B] text-[#6B7280] hover:text-[#064E3B] transition-colors shrink-0 cursor-pointer"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  )}
                />
              </div>

              <div className="mt-4 flex items-baseline gap-3 flex-wrap">
                <span className="text-2xl sm:text-3xl font-semibold text-[#064E3B] tabular-nums">
                  {formatPKR(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <>
                    <span className="text-base text-[#6B7280] line-through tabular-nums">
                      {formatPKR(product.originalPrice)}
                    </span>
                    <span className="text-xs font-semibold text-[#9B1C1C] tracking-[0.06em] uppercase tabular-nums">
                      Save {discountPercent}%
                    </span>
                  </>
                )}
              </div>

              <p className="mt-3 text-xs font-medium flex items-center gap-2">
                <span className={isOutOfStock ? 'text-[#9B1C1C]' : 'text-[#064E3B]'}>
                  {isOutOfStock
                    ? 'Out of Stock'
                    : typeof stockCount === 'number'
                      ? `In Stock · ${stockCount} available`
                      : 'In Stock'}
                </span>
              </p>
            </div>

            <p className="text-sm text-[#6B7280] leading-relaxed">
              {product.description}
            </p>

            {/* Color Swatches */}
            {product.availableColors.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-[#E6E3DA]">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#6B7280]">
                    Color: <strong className="text-[#0B0B0B] font-semibold">{selectedColor}</strong>
                  </span>
                </div>
                <div className="flex flex-wrap gap-3">
                  {product.availableColors.map((color) => {
                    const hex = getColorHex(color);
                    const light = isLightColor(hex);
                    const active = selectedColor === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => handleSelectColor(color)}
                        aria-label={`Select color ${color}`}
                        aria-pressed={active}
                        title={color}
                        className={`fx-btn-tactile group flex items-center gap-2.5 min-h-[42px] px-3 py-1.5 border transition-colors cursor-pointer ${
                          active
                            ? 'border-[#064E3B] bg-[#F8F7F2]'
                            : 'border-[#E6E3DA] bg-white hover:border-[#064E3B]/60'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center ${
                            light ? 'border border-[#0B0B0B]/25' : ''
                          } ${active ? 'ring-2 ring-offset-1 ring-[#064E3B]' : ''}`}
                          style={{ backgroundColor: hex }}
                        >
                          {active && (
                            <Check className={`w-3 h-3 stroke-[2.5] ${light ? 'text-[#0B0B0B]' : 'text-white'}`} />
                          )}
                        </span>
                        <span className={`text-xs ${active ? 'font-semibold text-[#064E3B]' : 'text-[#0B0B0B]'}`}>
                          {color}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sizes */}
            {product.availableSizes.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-[#E6E3DA]">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#6B7280]">
                    Size: <strong className="text-[#064E3B]">{selectedSize || 'Select a size'}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#064E3B] hover:text-[#C5A45A] underline underline-offset-4 cursor-pointer min-h-[36px]"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>Size Guide</span>
                  </button>
                </div>

                {validationError && (
                  <p role="alert" className="text-[#9B1C1C] font-medium text-xs">
                    {validationError}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  {product.availableSizes.map((size) => {
                    const active = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => {
                          setSelectedSize(size);
                          setValidationError('');
                        }}
                        aria-pressed={active}
                        className={`fx-btn-tactile min-h-[44px] min-w-[48px] px-4 py-2.5 text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'border-[#064E3B] bg-[#064E3B] text-white'
                            : 'border-[#E6E3DA] bg-white text-[#0B0B0B] hover:border-[#064E3B]'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity & Primary Actions */}
            <div className="space-y-3 pt-2 border-t border-[#E6E3DA]">
              <div className="flex items-center justify-between text-xs text-[#6B7280]">
                <span>Quantity</span>
                {typeof maxQty === 'number' && (
                  <span className="tabular-nums">Max {maxQty} available</span>
                )}
              </div>

              <div className="flex items-stretch gap-3">
                <div className="flex items-center border border-[#E6E3DA] bg-[#F8F7F2] shrink-0">
                  <button
                    type="button"
                    disabled={quantity <= 1 || isOutOfStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="fx-btn-tactile w-11 h-12 text-base text-[#0B0B0B] hover:bg-[#E6E3DA] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="w-10 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={isOutOfStock || (typeof maxQty === 'number' && quantity >= maxQty)}
                    onClick={() =>
                      setQuantity((q) => (typeof maxQty === 'number' ? Math.min(maxQty, q + 1) : q + 1))
                    }
                    className="fx-btn-tactile w-11 h-12 text-base text-[#0B0B0B] hover:bg-[#E6E3DA] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                <AnimatedButton
                  type="button"
                  status={justAdded ? 'success' : 'idle'}
                  successLabel="Added to Bag"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                  icon={<ShoppingBag className="w-4 h-4" />}
                  className="fx-btn-primary fx-shimmer-sweep flex-1 min-h-[48px] px-5 bg-[#064E3B] hover:bg-[#022C22] disabled:bg-neutral-300 text-white text-xs font-semibold tracking-[0.16em] uppercase"
                >
                  {isOutOfStock ? 'Out of Stock' : 'Add to Bag'}
                </AnimatedButton>

                <LiquidWishlistButton
                  active={inWishlist}
                  onToggle={() => toggleWishlist(product.id)}
                  ariaLabel={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
                  size="lg"
                  className={`w-12 min-h-[48px] border shrink-0 ${
                    inWishlist ? 'border-[#D4AF37]/70 bg-[#F8F7F2]' : 'border-[#E6E3DA]'
                  }`}
                />
              </div>

              <button
                type="button"
                onClick={handleWhatsAppInquiry}
                className="fx-btn-secondary fx-shimmer-sweep w-full min-h-[46px] px-4 border border-[#064E3B] text-[#064E3B] hover:bg-[#064E3B]/5 text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Inquire on WhatsApp</span>
              </button>
            </div>

            {/* Key Specifications */}
            <div className="bg-[#F8F7F2] p-4 border border-[#E6E3DA] space-y-2 text-xs">
              <div className="flex justify-between gap-4">
                <span className="text-[#6B7280]">Fabric</span>
                <span className="font-medium text-[#0B0B0B] text-right">{product.fabric}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6B7280]">Pieces</span>
                <span className="font-medium text-[#0B0B0B] text-right">{product.pieces}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6B7280]">Item ID</span>
                <span className="font-medium text-[#0B0B0B] tabular-nums">{product.id}</span>
              </div>
            </div>

            {/* Delivery & Trust Highlights */}
            <div className="space-y-2.5 text-xs text-[#6B7280]">
              <div className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-[#C5A45A] shrink-0 mt-0.5" />
                <span>
                  {feeConfigured ? (
                    <>
                      Standard delivery: <strong className="text-[#0B0B0B] tabular-nums">{formatPKR(config.estimatedDeliveryFee)}</strong>
                      {config.freeDeliveryThreshold > 0
                        ? ` (Free above ${formatPKR(config.freeDeliveryThreshold)})`
                        : ''}
                    </>
                  ) : (
                    'Delivery charges will be confirmed on WhatsApp.'
                  )}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#C5A45A] shrink-0 mt-0.5" />
                <span>Order easily via WhatsApp with Cash on Delivery across Pakistan</span>
              </div>
              <div className="flex items-start gap-2.5">
                <RotateCcw className="w-4 h-4 text-[#C5A45A] shrink-0 mt-0.5" />
                <span>7-day exchange window for unworn items with original tags intact</span>
              </div>
            </div>

            {/* Tabs */}
            <div className="pt-5 border-t border-[#E6E3DA]">
              <AnimatedTabPill
                layoutId="product-info-tabs"
                ariaLabel="Product information tabs"
                variant="underline"
                activeTab={activeTab}
                onChange={(t) => setActiveTab(t)}
                tabs={[
                  { id: 'description', label: 'Details' },
                  { id: 'care', label: 'Fabric & Care' },
                  { id: 'delivery', label: 'Delivery' },
                ]}
              />

              <div className="pt-4 text-sm text-[#6B7280] leading-relaxed min-h-[72px]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeTab}
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
                    animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: reducedMotion ? 0.01 : 0.16 }}
                  >
                    {activeTab === 'description' && <p>{product.description}</p>}
                    {activeTab === 'care' && (
                      <ul className="space-y-1.5 list-disc list-inside">
                        {product.careInstructions.map((inst, i) => (
                          <li key={i}>{inst}</li>
                        ))}
                      </ul>
                    )}
                    {activeTab === 'delivery' && (
                      <div className="space-y-2 text-xs sm:text-sm">
                        <p>Estimated nationwide delivery: <strong className="text-[#0B0B0B]">{config.deliveryEstimatedDays}</strong>.</p>
                        <p>Dispatch method: {config.deliveryMethod}.</p>
                        <p>
                          {feeConfigured
                            ? `Flat delivery fee is ${formatPKR(config.estimatedDeliveryFee)}${config.freeDeliveryThreshold > 0 ? ` (free over ${formatPKR(config.freeDeliveryThreshold)})` : ''}. City-specific charges, if any, are confirmed before dispatch.`
                            : 'Delivery charges will be confirmed on WhatsApp before your order is dispatched.'}
                        </p>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        {/* Related Pieces */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 sm:mt-20 pt-12 border-t border-[#E6E3DA]">
            <div className="flex items-center justify-between mb-8 gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C5A45A]">
                  Complete The Look
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#0B0B0B] mt-1">
                  Related Pieces
                </h2>
              </div>
              <Link
                to={`/shop?gender=${product.gender}`}
                className="text-xs font-semibold uppercase tracking-[0.14em] text-[#064E3B] hover:text-[#C5A45A] whitespace-nowrap shrink-0"
              >
                View All
              </Link>
            </div>
            <SmoothCarousel ariaLabel="Related pieces">
              {relatedProducts.map((rel) => (
                <div
                  key={rel.id}
                  className="snap-start shrink-0 w-[68%] sm:w-[44%] md:w-[calc(25%-1.125rem)]"
                >
                  <ProductCard product={rel} onQuickView={setQuickViewProduct} />
                </div>
              ))}
            </SmoothCarousel>
          </section>
        )}

        {/* Recently Viewed */}
        {recentlyViewed.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#E6E3DA]">
            <div className="mb-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C5A45A]">
                Your Browsing History
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#0B0B0B] mt-1">
                Recently Viewed
              </h2>
            </div>
            <StaggerGrid className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {recentlyViewed.map((item) => (
                <StaggerItem key={item.id}>
                  <ProductCard product={item} onQuickView={setQuickViewProduct} />
                </StaggerItem>
              ))}
            </StaggerGrid>
          </section>
        )}
      </div>

      {/* Compact Sticky Mobile Buy Bar (under 15% mobile height cap) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E6E3DA] px-4 py-2.5 flex items-center justify-between gap-3 no-print">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#064E3B] tabular-nums leading-tight">
            {formatPKR(product.price)}
          </p>
          <p className="text-[11px] text-[#6B7280] truncate">
            {selectedSize || 'Choose size'}
            {selectedColor ? ` · ${selectedColor}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={isOutOfStock}
          className="fx-btn-primary fx-shimmer-sweep px-5 min-h-[44px] bg-[#064E3B] hover:bg-[#022C22] disabled:bg-neutral-300 text-white text-xs font-semibold tracking-[0.14em] uppercase flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>{isOutOfStock ? 'Sold Out' : 'Add to Bag'}</span>
        </button>
      </div>

      <QuickViewModal
        product={quickViewProduct}
        isOpen={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
        defaultGender={product.gender}
      />
    </div>
  );
};
