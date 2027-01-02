import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  MapPin,
  Phone,
  User,
  MessageCircle,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  Copy,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore, Order } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { formatPKR, roundPKR } from '../utils/currency';
import { getColorHex, isLightColor } from '../utils/colors';
import { useReducedMotion } from '../hooks/useMotionPrefs';
import { AnimatedButton, ButtonStatus } from './motion/MotionPrimitives';
import {
  buildWhatsAppOrderMessage,
  generateWhatsAppOrderUrl,
  openWhatsAppSafely,
} from '../utils/whatsapp';
import {
  PAKISTAN_PROVINCES,
  PAKISTAN_MAJOR_CITIES,
  isValidPakistanPhone,
  normalizePakistanPhone,
} from '../utils/pakistan';

interface WhatsAppOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ModalStep = 'details' | 'review' | 'opened';

const ACTIVE_ORDER_KEY = 'favrixa_active_prepared_order_v1';

export const WhatsAppOrderModal: React.FC<WhatsAppOrderModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { cart, subtotal, clearCart, closeDrawer } = useCart();
  const { orders, config, createOrder, updateOrder, getShippingFee } = useStore();
  const { showToast } = useToast();

  const [step, setStep] = useState<ModalStep>('details');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [province, setProvince] = useState<string>(PAKISTAN_PROVINCES[0]);
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [popupBlocked, setPopupBlocked] = useState(false);
  const [copyStatus, setCopyStatus] = useState<ButtonStatus>('idle');
  const [savedOrder, setSavedOrder] = useState<Order | null>(null);
  const savingRef = useRef(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    try {
      const activeId = localStorage.getItem(ACTIVE_ORDER_KEY);
      if (activeId) {
        const found = orders.find((o) => o.orderNumber === activeId);
        if (found) {
          setSavedOrder(found);
          setCustomerName((prev) => prev || found.customer.fullName || '');
          setCustomerPhone((prev) => prev || found.customer.phone || '');
          if (found.customer.province) setProvince(found.customer.province);
          setCity((prev) => prev || found.customer.city || '');
          setAddress((prev) => prev || found.customer.streetAddress || '');
          setNotes((prev) => prev || found.customer.deliveryInstructions || found.notes || '');
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [isOpen, orders]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStep('details');
        setPopupBlocked(false);
        setCopyStatus('idle');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const roundedSubtotal = roundPKR(subtotal);
  const feeConfigured =
    typeof config.estimatedDeliveryFee === 'number' &&
    Number.isFinite(config.estimatedDeliveryFee) &&
    config.estimatedDeliveryFee >= 0;

  const liveDeliveryFee: number | null =
    roundedSubtotal <= 0
      ? 0
      : config.freeDeliveryThreshold > 0 && roundedSubtotal >= config.freeDeliveryThreshold
        ? 0
        : feeConfigured
          ? roundPKR(getShippingFee(roundedSubtotal, city))
          : null;

  const liveTotal: number | null = liveDeliveryFee === null ? null : roundPKR(roundedSubtotal + liveDeliveryFee);

  const orderDetails = useMemo(
    () => ({
      brandName: config.brandName,
      orderNumber: savedOrder?.orderNumber,
      orderDate: savedOrder?.createdAt,
      orderStatus: savedOrder?.orderStatus || 'prepared',
      customerName: customerName.trim(),
      customerPhone: normalizePakistanPhone(customerPhone),
      province,
      city: city.trim(),
      address: address.trim(),
      paymentMethodLabel: 'Cash on Delivery (COD)',
      notes: notes.trim(),
      includePdfReminder: Boolean(savedOrder),
      items: cart.map((i) => ({
        productId: i.sku || i.productId,
        name: i.name,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
        unitPrice: i.price,
      })),
      subtotal: roundedSubtotal,
      deliveryFee: liveDeliveryFee,
      total: liveTotal,
    }),
    [config.brandName, savedOrder, customerName, customerPhone, province, city, address, notes, cart, roundedSubtotal, liveDeliveryFee, liveTotal]
  );

  const messagePreview = useMemo(() => buildWhatsAppOrderMessage(orderDetails), [orderDetails]);
  const waUrl = useMemo(
    () => generateWhatsAppOrderUrl(orderDetails, config.whatsappNumber),
    [orderDetails, config.whatsappNumber]
  );

  const ensureOrderSaved = (): Order | null => {
    const payload = {
      customer: {
        fullName: customerName.trim(),
        phone: normalizePakistanPhone(customerPhone),
        email: savedOrder?.customer.email || '',
        province,
        city: city.trim(),
        area: savedOrder?.customer.area || '',
        streetAddress: address.trim(),
        houseNo: savedOrder?.customer.houseNo || '',
        postalCode: savedOrder?.customer.postalCode,
        deliveryInstructions: notes.trim() || undefined,
      },
      items: cart.map((i) => ({
        productId: i.productId,
        sku: i.sku,
        name: i.name,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
        unitPrice: i.price,
        image: i.image,
      })),
      subtotal: roundedSubtotal,
      discount: 0,
      deliveryFee: liveDeliveryFee ?? 0,
      total: liveTotal ?? roundedSubtotal,
      paymentMethod: 'cod' as const,
      notes: notes.trim() || undefined,
    };

    if (savedOrder) {
      updateOrder(savedOrder.id, payload);
      const updated: Order = { ...savedOrder, ...payload };
      setSavedOrder(updated);
      try {
        localStorage.setItem(ACTIVE_ORDER_KEY, updated.orderNumber);
      } catch {
        // ignore
      }
      return updated;
    }
    if (savingRef.current || cart.length === 0) return null;
    savingRef.current = true;
    try {
      const created = createOrder(payload);
      setSavedOrder(created);
      try {
        localStorage.setItem(ACTIVE_ORDER_KEY, created.orderNumber);
      } catch {
        // ignore
      }
      return created;
    } finally {
      savingRef.current = false;
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!customerName.trim()) {
      errs.customerName = 'Please enter your full name.';
    }
    if (!isValidPakistanPhone(customerPhone)) {
      errs.customerPhone = 'Enter a valid Pakistani mobile (03XXXXXXXXX, +923XXXXXXXXX, or 923XXXXXXXXX).';
    }
    if (!city.trim()) {
      errs.city = 'Please enter or select your city.';
    }
    if (!address.trim() || address.trim().length < 6) {
      errs.address = 'Please enter your complete delivery address (house #, street, area).';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleReviewStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      showToast('Please fix the highlighted delivery details.', 'error');
      return;
    }
    const order = ensureOrderSaved();
    setPopupBlocked(false);
    setStep('review');
    showToast(
      order
        ? `Order ${order.orderNumber} ready to review.`
        : 'Your WhatsApp order message is ready to review.',
      'info'
    );
  };

  const handleOpenWhatsApp = () => {
    const order = ensureOrderSaved();
    const nextStatus =
      order && order.orderStatus === 'prepared' ? 'whatsapp_opened' : order?.orderStatus || 'whatsapp_opened';
    const freshUrl = order
      ? generateWhatsAppOrderUrl(
          {
            ...orderDetails,
            orderNumber: order.orderNumber,
            orderDate: order.createdAt,
            orderStatus: nextStatus,
            includePdfReminder: true,
          },
          config.whatsappNumber
        )
      : waUrl;
    const { opened } = openWhatsAppSafely(freshUrl);
    setPopupBlocked(!opened);
    setStep('opened');
    if (opened && order && order.orderStatus === 'prepared') {
      updateOrder(order.id, { orderStatus: 'whatsapp_opened' });
      setSavedOrder({ ...order, orderStatus: 'whatsapp_opened' });
    }
    if (opened) {
      showToast('WhatsApp opened. Please press SEND in WhatsApp to submit your order.', 'info');
    } else {
      showToast('Popup blocked — use the button below or copy your order message.', 'error');
    }
  };

  const handleCopyMessage = async () => {
    setCopyStatus('loading');
    try {
      await navigator.clipboard.writeText(messagePreview);
      setCopyStatus('success');
      showToast('Order message copied to clipboard.');
      window.setTimeout(() => setCopyStatus('idle'), 2000);
    } catch {
      setCopyStatus('error');
      showToast('Could not copy automatically. Please select the text and copy manually.', 'error');
      window.setTimeout(() => setCopyStatus('idle'), 2200);
    }
  };

  const handleResetAndClose = () => {
    setStep('details');
    setPopupBlocked(false);
    setCopyStatus('idle');
    onClose();
  };

  const handleClearBagAndDone = () => {
    try {
      localStorage.removeItem(ACTIVE_ORDER_KEY);
    } catch {
      // ignore
    }
    setSavedOrder(null);
    clearCart();
    setStep('details');
    setPopupBlocked(false);
    setCopyStatus('idle');
    onClose();
    closeDrawer();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.2 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={handleResetAndClose}
          />

          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-2xl bg-white border border-[#E6E3DA] overflow-hidden z-10 my-4 sm:my-8"
            role="dialog"
            aria-modal="true"
            aria-label="Order via WhatsApp"
          >
        {/* Header */}
        <div className="bg-[#022C22] text-white p-4 sm:p-5 flex items-center justify-between border-b border-[#D4AF37]/30">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              onClick={() => {
                handleResetAndClose();
                closeDrawer();
              }}
              aria-label={`${config.brandName} Home`}
              className="shrink-0 hover:opacity-90 transition-opacity bg-white px-2 py-1 border border-[#D4AF37]/50 inline-flex items-center"
            >
              <img
                src="/assets/aistudio/FAVRIXA_Gold_Hanger_Emblem_22062e0b.png"
                alt={config.brandName}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.dataset.fallbackApplied) return;
                  img.dataset.fallbackApplied = '1';
                  img.src = '/assets/aistudio/Velmora_Emerald_Gold_Emblem_decec63c.png';
                }}
                className="h-8 w-auto object-contain"
              />
            </Link>
            <div className="min-w-0">
              <h3 className="font-serif text-lg sm:text-xl text-white truncate">
                Order via WhatsApp
              </h3>
              <p className="text-[11px] text-white/75 tabular-nums truncate">
                {config.brandName} · {config.phoneDisplay}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="fx-btn-tactile p-2 text-white/80 hover:text-white cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean Step Indicator */}
        <div className="grid grid-cols-3 border-b border-[#E6E3DA] bg-[#F8F7F2] text-[11px] font-semibold uppercase tracking-[0.12em]">
          {([
            { id: 'details', label: '1. Details' },
            { id: 'review', label: '2. Review' },
            { id: 'opened', label: '3. Send' },
          ] as const).map((s) => {
            const active = step === s.id;
            return (
              <div
                key={s.id}
                className={`py-2.5 text-center border-b-2 transition-colors ${
                  active
                    ? 'border-[#064E3B] text-[#064E3B] bg-white'
                    : 'border-transparent text-[#6B7280]'
                }`}
              >
                {s.label}
              </div>
            );
          })}
        </div>

        <div className="p-4 sm:p-6 max-h-[75vh] overflow-y-auto">
          {step === 'details' && (
            <form onSubmit={handleReviewStep} className="space-y-5">
              {/* Compact bag summary */}
              <div className="bg-[#F8F7F2] p-4 border border-[#E6E3DA] space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.14em] text-[#064E3B]">
                  <span>Your Bag ({cart.reduce((a, b) => a + b.quantity, 0)} Items)</span>
                  <button
                    type="button"
                    onClick={handleResetAndClose}
                    className="underline text-[#6B7280] hover:text-[#064E3B] normal-case tracking-normal cursor-pointer"
                  >
                    Edit Cart
                  </button>
                </div>
                <div className="max-h-28 overflow-y-auto divide-y divide-[#E6E3DA] text-xs">
                  {cart.map((item) => (
                    <div key={item.cartItemId} className="py-1.5 flex justify-between gap-2">
                      <span className="truncate text-[#0B0B0B]">
                        {item.name} · {item.size}
                        {item.color ? ` · ${item.color}` : ''} × {item.quantity}
                      </span>
                      <span className="tabular-nums font-medium shrink-0 text-[#064E3B]">
                        {formatPKR(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-[#E6E3DA] flex justify-between text-xs font-semibold text-[#0B0B0B]">
                  <span>{liveTotal === null ? 'Subtotal (delivery on WhatsApp)' : 'Estimated Total'}</span>
                  <span className="text-[#064E3B] tabular-nums">
                    {liveTotal === null ? formatPKR(subtotal) : formatPKR(liveTotal)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] mb-1">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#6B7280] absolute left-3 top-3" />
                    <input
                      type="text"
                      autoComplete="name"
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (errors.customerName) setErrors({ ...errors, customerName: '' });
                      }}
                      placeholder="Full name"
                      className="w-full min-h-[42px] text-sm pl-9 pr-3 py-2 border border-[#E6E3DA] focus:outline-none focus:border-[#064E3B]"
                    />
                  </div>
                  {errors.customerName && (
                    <p className="text-[11px] text-[#9B1C1C] mt-1">{errors.customerName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] mb-1">
                    WhatsApp / Mobile Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#6B7280] absolute left-3 top-3" />
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        if (errors.customerPhone) setErrors({ ...errors, customerPhone: '' });
                      }}
                      placeholder="03XXXXXXXXX or +923XXXXXXXXX"
                      className="w-full min-h-[42px] text-sm pl-9 pr-3 py-2 border border-[#E6E3DA] tabular-nums focus:outline-none focus:border-[#064E3B]"
                    />
                  </div>
                  {errors.customerPhone && (
                    <p className="text-[11px] text-[#9B1C1C] mt-1">{errors.customerPhone}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] mb-1">
                    Province
                  </label>
                  <select
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="w-full min-h-[42px] text-sm px-3 py-2 border border-[#E6E3DA] bg-white focus:outline-none focus:border-[#064E3B]"
                  >
                    {PAKISTAN_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] mb-1">
                    City *
                  </label>
                  <input
                    list="wa-pakistan-cities"
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      if (errors.city) setErrors({ ...errors, city: '' });
                    }}
                    placeholder="Select or type any city"
                    className="w-full min-h-[42px] text-sm px-3 py-2 border border-[#E6E3DA] focus:outline-none focus:border-[#064E3B]"
                  />
                  <datalist id="wa-pakistan-cities">
                    {PAKISTAN_MAJOR_CITIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                  {errors.city && (
                    <p className="text-[11px] text-[#9B1C1C] mt-1">{errors.city}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] mb-1">
                    Complete Delivery Address *
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#6B7280] absolute left-3 top-3" />
                    <input
                      type="text"
                      autoComplete="street-address"
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        if (errors.address) setErrors({ ...errors, address: '' });
                      }}
                      placeholder="House / Flat #, Street, Area & Nearby Landmark"
                      className="w-full min-h-[42px] text-sm pl-9 pr-3 py-2 border border-[#E6E3DA] focus:outline-none focus:border-[#064E3B]"
                    />
                  </div>
                  {errors.address && (
                    <p className="text-[11px] text-[#9B1C1C] mt-1">{errors.address}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] mb-1">
                    Additional Order Instructions (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferred delivery hours, sizing notes, or landmark"
                    className="w-full text-sm p-2.5 border border-[#E6E3DA] focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[#E6E3DA]">
                <button
                  type="submit"
                  className="fx-btn-primary fx-shimmer-sweep fx-arrow-slide w-full min-h-[48px] px-4 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Review Order &amp; Message</span>
                  <ArrowRight className="fx-arrow-icon w-4 h-4 text-[#D4AF37]" />
                </button>
                <div className="flex items-center justify-center gap-2 text-[11px] text-[#6B7280] mt-2.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#064E3B]" />
                  <span>Payment Method: Cash on Delivery (no account required)</span>
                </div>
              </div>
            </form>
          )}

          {step === 'review' && (
            <div className="space-y-5">
              {/* Mandatory honest notice BEFORE opening WhatsApp */}
              <div className="p-4 bg-[#F8F7F2] border border-[#D4AF37]/60 text-xs text-[#0B0B0B] leading-relaxed">
                <p className="font-semibold text-[#064E3B] mb-1">Before you proceed</p>
                <p>
                  Your order details are ready! WhatsApp will open with your order message. Please press{' '}
                  <strong>SEND</strong> in WhatsApp to submit your order. Our team will contact you to confirm
                  availability and delivery.
                </p>
              </div>

              {/* Customer Details Review */}
              <div className="border border-[#E6E3DA] p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between border-b border-[#E6E3DA] pb-2">
                  <span className="font-semibold uppercase tracking-[0.14em] text-[#064E3B]">
                    Customer Details
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep('details')}
                    className="inline-flex items-center gap-1 text-[#064E3B] hover:underline font-medium cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    Edit Details
                  </button>
                </div>
                <p><span className="text-[#6B7280]">Name:</span> <strong className="text-[#0B0B0B]">{orderDetails.customerName}</strong></p>
                <p className="tabular-nums"><span className="text-[#6B7280]">Phone:</span> <strong className="text-[#0B0B0B]">{orderDetails.customerPhone}</strong></p>
                <p><span className="text-[#6B7280]">City:</span> {orderDetails.city}, {orderDetails.province}</p>
                <p><span className="text-[#6B7280]">Address:</span> {orderDetails.address}</p>
                {orderDetails.notes && (
                  <p><span className="text-[#6B7280]">Instructions:</span> {orderDetails.notes}</p>
                )}
              </div>

              {/* Items Review */}
              <div className="border border-[#E6E3DA] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b border-[#E6E3DA] pb-2">
                  <span className="font-semibold uppercase tracking-[0.14em] text-[#064E3B]">
                    Order Summary
                  </span>
                  <button
                    type="button"
                    onClick={handleResetAndClose}
                    className="text-[#064E3B] hover:underline font-medium cursor-pointer"
                  >
                    Edit Cart
                  </button>
                </div>
                <div className="divide-y divide-[#E6E3DA]">
                  {cart.map((item) => {
                    const hex = item.color ? getColorHex(item.color) : '';
                    return (
                      <div key={item.cartItemId} className="py-2 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium text-[#0B0B0B]">{item.name}</p>
                          <p className="text-[#6B7280] mt-0.5 flex items-center gap-1.5 flex-wrap">
                            <span>{item.size}</span>
                            {item.color && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <span
                                    className={`w-2.5 h-2.5 rounded-full inline-block ${
                                      isLightColor(hex) ? 'border border-[#0B0B0B]/25' : ''
                                    }`}
                                    style={{ backgroundColor: hex }}
                                  />
                                  {item.color}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {item.quantity} × {formatPKR(item.price)}
                            </span>
                          </p>
                        </div>
                        <span className="font-semibold text-[#064E3B] tabular-nums shrink-0">
                          {formatPKR(item.price * item.quantity)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="pt-2 border-t border-[#E6E3DA] space-y-1.5">
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Subtotal</span>
                    <span className="tabular-nums text-[#0B0B0B]">{formatPKR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#6B7280] gap-2">
                    <span>Delivery Charges</span>
                    <span className="tabular-nums text-[#0B0B0B] text-right">
                      {liveDeliveryFee === null
                        ? 'Will be confirmed on WhatsApp'
                        : liveDeliveryFee === 0
                          ? 'FREE'
                          : formatPKR(liveDeliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#E6E3DA] text-sm font-semibold text-[#0B0B0B]">
                    <span>{liveTotal === null ? 'Total (excl. delivery)' : 'Total'}</span>
                    <span className="tabular-nums text-[#064E3B]">
                      {formatPKR(liveTotal === null ? subtotal : liveTotal)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Message Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                    WhatsApp Message Preview
                  </span>
                  <AnimatedButton
                    type="button"
                    status={copyStatus}
                    loadingLabel="Copying..."
                    successLabel="Copied"
                    errorLabel="Retry"
                    onClick={handleCopyMessage}
                    icon={<Copy className="w-3.5 h-3.5" />}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#064E3B] hover:underline px-2 py-1"
                  >
                    Copy Message
                  </AnimatedButton>
                </div>
                <pre className="p-3 bg-[#F8F7F2] border border-[#E6E3DA] text-[11px] text-[#0B0B0B] whitespace-pre-wrap font-sans max-h-40 overflow-y-auto leading-relaxed">
                  {messagePreview}
                </pre>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="fx-btn-secondary fx-shimmer-sweep fx-arrow-slide sm:w-auto min-h-[46px] px-5 border border-[#E6E3DA] hover:border-[#064E3B] text-[#0B0B0B] text-xs font-semibold tracking-[0.12em] uppercase flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="fx-arrow-left w-3.5 h-3.5" />
                  Edit Details
                </button>
                <button
                  type="button"
                  onClick={handleOpenWhatsApp}
                  className="fx-btn-primary fx-shimmer-sweep flex-1 min-h-[48px] px-5 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 text-[#D4AF37]" />
                  <span>Open WhatsApp &amp; Send</span>
                </button>
              </div>
            </div>
          )}

          {step === 'opened' && (
            <div className="py-4 text-center space-y-4">
              {popupBlocked ? (
                <AlertTriangle className="w-11 h-11 text-[#9B1C1C] mx-auto stroke-[1.5]" />
              ) : (
                <MessageCircle className="w-11 h-11 text-[#064E3B] mx-auto stroke-[1.5]" />
              )}

              <h4 className="font-serif text-2xl text-[#0B0B0B]">
                {popupBlocked ? 'Tap Below to Open WhatsApp' : 'Action Required in WhatsApp'}
              </h4>

              <p className="text-sm text-[#6B7280] max-w-md mx-auto leading-relaxed">
                {popupBlocked
                  ? 'Your browser blocked the automatic popup. Tap the button below to open WhatsApp directly with your prefilled order message, or copy the message.'
                  : 'Your order is NOT submitted yet. Please press SEND inside WhatsApp so our team receives your message and can confirm availability and delivery.'}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fx-btn-primary fx-shimmer-sweep fx-arrow-slide w-full sm:w-auto min-h-[46px] px-6 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2"
                >
                  <ExternalLink className="fx-arrow-diag w-4 h-4 text-[#D4AF37]" />
                  <span>Open WhatsApp</span>
                </a>
                <AnimatedButton
                  type="button"
                  status={copyStatus}
                  loadingLabel="Copying..."
                  successLabel="Message Copied"
                  errorLabel="Copy Failed"
                  onClick={handleCopyMessage}
                  icon={<Copy className="w-4 h-4" />}
                  className="fx-btn-secondary fx-shimmer-sweep w-full sm:w-auto min-h-[46px] px-5 border border-[#064E3B] text-[#064E3B] hover:bg-[#064E3B]/5 text-xs font-semibold tracking-[0.14em] uppercase"
                >
                  Copy Message
                </AnimatedButton>
              </div>

              <div className="pt-4 border-t border-[#E6E3DA] flex flex-col sm:flex-row items-center justify-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="text-[#064E3B] hover:underline font-medium cursor-pointer"
                >
                  Keep Bag &amp; Continue Shopping
                </button>
                <span className="hidden sm:inline text-[#E6E3DA]" aria-hidden="true">|</span>
                <button
                  type="button"
                  onClick={handleClearBagAndDone}
                  className="text-[#6B7280] hover:text-[#9B1C1C] hover:underline font-medium cursor-pointer"
                >
                  I Sent My Message — Clear Bag
                </button>
              </div>
            </div>
          )}
        </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
