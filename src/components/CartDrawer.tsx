import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, Trash2, ShoppingBag, ArrowRight, MessageCircle, Truck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../utils/currency';
import { getColorHex, isLightColor } from '../utils/colors';
import { useReducedMotion } from '../hooks/useMotionPrefs';
import { ShimmerImage } from './motion/MotionPrimitives';
import { WhatsAppOrderModal } from './WhatsAppOrderModal';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isDrawerOpen,
    closeDrawer,
    removeFromCart,
    updateQuantity,
    totalItemsCount,
    subtotal,
    deliveryFee,
    totalPrice,
    freeShippingRemaining,
    getMaxStockForItem,
  } = useCart();

  const { config } = useStore();
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isDrawerOpen || orderModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDrawerOpen, orderModalOpen, closeDrawer]);

  return (
    <>
      <AnimatePresence>
        {isDrawerOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0.01 : 0.22 }}
              className="fixed inset-0 bg-black/55 backdrop-blur-xs"
              onClick={closeDrawer}
            />

            <div className="fixed inset-y-0 right-0 max-w-full flex pl-8 sm:pl-10">
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label="Shopping bag"
                initial={reducedMotion ? { opacity: 0 } : { x: '100%' }}
                animate={reducedMotion ? { opacity: 1 } : { x: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { x: '100%' }}
                transition={{ duration: reducedMotion ? 0.01 : 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="w-screen max-w-md bg-white flex flex-col justify-between border-l border-[#E6E3DA]"
              >
            {/* Header */}
            <div className="p-5 border-b border-[#E6E3DA] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4.5 h-4.5 text-[#064E3B]" />
                <h3 className="font-serif text-lg text-[#0B0B0B]">
                  Shopping Bag ({totalItemsCount})
                </h3>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                className="fx-btn-tactile p-2 text-[#6B7280] hover:text-[#0B0B0B] cursor-pointer"
                aria-label="Close bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Delivery Progress */}
            {deliveryFee !== null && config.freeDeliveryThreshold > 0 && (
              <div className="bg-[#F8F7F2] px-5 py-3 border-b border-[#E6E3DA]">
                <div className="flex items-center gap-2 text-xs text-[#0B0B0B]">
                  <Truck className="w-4 h-4 text-[#C5A45A] shrink-0" />
                  {deliveryFee === 0 && subtotal > 0 ? (
                    <span className="text-[#064E3B] font-medium">
                      You qualify for complimentary nationwide delivery.
                    </span>
                  ) : (
                    <span>
                      Add{' '}
                      <strong className="font-semibold tabular-nums">
                        {formatPKR(freeShippingRemaining)}
                      </strong>{' '}
                      more for{' '}
                      <strong className="text-[#064E3B]">Free Delivery</strong>
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-5 divide-y divide-[#E6E3DA]">
              {cart.length === 0 ? (
                <div className="py-20 text-center space-y-4">
                  <div className="w-14 h-14 bg-[#F8F7F2] flex items-center justify-center mx-auto text-[#6B7280]">
                    <ShoppingBag className="w-7 h-7 stroke-[1.4]" />
                  </div>
                  <div>
                    <h4 className="font-serif text-xl text-[#0B0B0B]">
                      Your bag is empty
                    </h4>
                    <p className="text-xs text-[#6B7280] mt-1 max-w-xs mx-auto">
                      Explore our men&apos;s and women&apos;s collections crafted for everyday elegance.
                    </p>
                  </div>
                  <Link
                    to="/shop"
                    onClick={closeDrawer}
                    className="fx-btn-primary fx-shimmer-sweep fx-arrow-slide inline-flex items-center gap-2 px-6 py-3 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-medium tracking-[0.16em] uppercase"
                  >
                    <span>Continue Shopping</span>
                    <ArrowRight className="fx-arrow-icon w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                cart.map((item) => {
                  const maxStock = getMaxStockForItem(item.productId);
                  const swatchHex = item.color ? getColorHex(item.color) : '';
                  const lightSwatch = swatchHex ? isLightColor(swatchHex) : false;

                  return (
                    <div key={item.cartItemId} className="py-4 first:pt-0 last:pb-0 flex gap-3.5">
                      <Link
                        to={`/product/${item.productId}`}
                        onClick={closeDrawer}
                        className="shrink-0"
                      >
                        <ShimmerImage
                          src={item.image}
                          alt={item.name}
                          wrapperClassName="w-18 h-24 bg-[#F8F7F2]"
                          className="w-full h-full object-cover object-top"
                        />
                      </Link>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/product/${item.productId}`}
                              onClick={closeDrawer}
                              className="text-sm font-medium text-[#0B0B0B] hover:text-[#064E3B] line-clamp-2 leading-snug"
                            >
                              {item.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.cartItemId)}
                              className="fx-btn-tactile text-[#6B7280] hover:text-[#9B1C1C] p-1 cursor-pointer shrink-0"
                              aria-label={`Remove ${item.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="text-xs text-[#6B7280] mt-1 flex items-center gap-1.5 flex-wrap">
                            <span>{item.size}</span>
                            {item.color && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <span
                                    className={`w-2.5 h-2.5 rounded-full inline-block ${
                                      lightSwatch ? 'border border-[#0B0B0B]/25' : ''
                                    }`}
                                    style={{ backgroundColor: swatchHex }}
                                  />
                                  <span>{item.color}</span>
                                </span>
                              </>
                            )}
                          </div>
                          <div className="text-[11px] text-[#6B7280] mt-0.5 tabular-nums">
                            {formatPKR(item.price)} each
                          </div>
                        </div>

                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center border border-[#E6E3DA] bg-[#F8F7F2]">
                            <button
                              type="button"
                              disabled={item.quantity <= 1}
                              onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                              className="fx-btn-tactile w-8 h-8 text-xs text-[#0B0B0B] hover:bg-[#E6E3DA] disabled:opacity-40 cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              −
                            </button>
                            <span className="w-7 text-center text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={typeof maxStock === 'number' && item.quantity >= maxStock}
                              onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                              className="fx-btn-tactile w-8 h-8 text-xs text-[#0B0B0B] hover:bg-[#E6E3DA] disabled:opacity-40 cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>

                          <span className="text-sm font-semibold text-[#064E3B] tabular-nums">
                            {formatPKR(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <div className="p-5 border-t border-[#E6E3DA] bg-[#F8F7F2] space-y-4">
                <div className="space-y-2 text-xs text-[#6B7280]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="tabular-nums font-medium text-[#0B0B0B]">
                      {formatPKR(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Delivery</span>
                    <span className="tabular-nums font-medium text-[#0B0B0B] text-right">
                      {deliveryFee === null
                        ? 'Confirmed on WhatsApp'
                        : deliveryFee === 0
                          ? 'FREE'
                          : formatPKR(deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold text-[#0B0B0B] pt-2 border-t border-[#E6E3DA]">
                    <span>{totalPrice === null ? 'Subtotal (excl. delivery)' : 'Estimated Total'}</span>
                    <span className="text-[#064E3B] tabular-nums">
                      {formatPKR(totalPrice === null ? subtotal : totalPrice)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setOrderModalOpen(true)}
                    className="fx-btn-primary fx-shimmer-sweep w-full min-h-[46px] px-4 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 text-[#D4AF37]" />
                    <span>Order via WhatsApp</span>
                  </button>

                  <Link
                    to="/cart"
                    onClick={closeDrawer}
                    className="fx-btn-secondary fx-shimmer-sweep fx-arrow-slide w-full min-h-[42px] px-4 bg-white hover:bg-[#064E3B]/5 text-[#064E3B] border border-[#064E3B] text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2"
                  >
                    <span>View Bag &amp; Full Checkout</span>
                    <ArrowRight className="fx-arrow-icon w-3.5 h-3.5" />
                  </Link>
                </div>

                <p className="text-[11px] text-center text-[#6B7280]">
                  {deliveryFee === null
                    ? 'Delivery charges will be confirmed on WhatsApp.'
                    : 'Final city-specific delivery charges confirmed before dispatch.'}
                </p>
              </div>
            )}
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      <WhatsAppOrderModal
        isOpen={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
      />
    </>
  );
};
