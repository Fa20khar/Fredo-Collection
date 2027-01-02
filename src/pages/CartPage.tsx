import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2,
  ShoppingBag,
  ArrowRight,
  ArrowLeft,
  Truck,
  MessageCircle,
  ShieldCheck,
  Tag,
  Copy,
  Check,
  AlertTriangle,
  ExternalLink,
  FileDown,
  Info,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useCart } from '../context/CartContext';
import { useStore, PaymentMethodId, Order } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { formatPKR, roundPKR } from '../utils/currency';
import { isBankTransferConfigured } from '../data/config';
import { downloadOrderPdfInvoice, getInvoiceFilename } from '../utils/pdfInvoice';
import { getColorHex, isLightColor } from '../utils/colors';
import {
  HoldToConfirm,
  AnimatedButton,
  ButtonStatus,
  ShimmerImage,
} from '../components/motion/MotionPrimitives';
import { useReducedMotion } from '../hooks/useMotionPrefs';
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
  isValidEmail,
} from '../utils/pakistan';

type CheckoutStep = 'details' | 'review' | 'ready';

const ACTIVE_ORDER_KEY = 'favrixa_active_prepared_order_v1';

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    cart,
    removeFromCart,
    updateQuantity,
    clearCart,
    subtotal,
    freeShippingRemaining,
    getMaxStockForItem,
  } = useCart();
  const { orders, config, createOrder, updateOrder, getShippingFee } = useStore();
  const { showToast } = useToast();

  // Stepped WhatsApp Checkout
  const [step, setStep] = useState<CheckoutStep>('details');
  const [popupBlocked, setPopupBlocked] = useState(false);
  const [copyStatus, setCopyStatus] = useState<ButtonStatus>('idle');
  const [orderIdCopied, setOrderIdCopied] = useState(false);
  const [savedOrder, setSavedOrder] = useState<Order | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const savingOrderRef = React.useRef(false);
  const restoredDraftRef = React.useRef(false);
  const reducedMotion = useReducedMotion();

  // Customer Delivery Information
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [province, setProvince] = useState<string>(PAKISTAN_PROVINCES[0]);
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [houseNo, setHouseNo] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');

  // Promo code
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoMessage, setPromoMessage] = useState('');

  // Payment method (COD primary; Bank Transfer manual only; JazzCash/Easypaisa disabled)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('cod');
  const [paymentReference, setPaymentReference] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    document.title = `Shopping Bag & Checkout | ${config.brandName}`;
  }, [config.brandName]);

  // Restore active prepared order after page refresh so Order ID stays identical
  useEffect(() => {
    if (restoredDraftRef.current || cart.length === 0) return;
    restoredDraftRef.current = true;
    try {
      const activeId = localStorage.getItem(ACTIVE_ORDER_KEY);
      if (!activeId) return;
      const existing = orders.find((o) => o.orderNumber === activeId);
      if (!existing) {
        localStorage.removeItem(ACTIVE_ORDER_KEY);
        return;
      }
      setSavedOrder(existing);
      if (!fullName) setFullName(existing.customer.fullName || '');
      if (!phone) setPhone(existing.customer.phone || '');
      if (!email) setEmail(existing.customer.email || '');
      if (existing.customer.province) setProvince(existing.customer.province);
      if (!city) setCity(existing.customer.city || '');
      if (!area) setArea(existing.customer.area || '');
      if (!streetAddress) setStreetAddress(existing.customer.streetAddress || '');
      if (!houseNo) setHouseNo(existing.customer.houseNo || '');
      if (!postalCode) setPostalCode(existing.customer.postalCode || '');
      if (!deliveryInstructions) {
        setDeliveryInstructions(existing.customer.deliveryInstructions || existing.notes || '');
      }
      if (existing.promoCode && !appliedPromo) {
        setAppliedPromo(existing.promoCode);
        setPromoInput(existing.promoCode);
      }
      setPaymentMethod(existing.paymentMethod);
      if (existing.paymentReference) setPaymentReference(existing.paymentReference);
    } catch {
      // ignore storage errors
    }
  }, [orders, cart.length]);

  const roundedSubtotal = roundPKR(subtotal);
  const discountAmount =
    appliedPromo === 'FAVRIXA10' || appliedPromo === 'VELMORA10'
      ? roundPKR(roundedSubtotal * 0.1)
      : 0;
  const discountedSubtotal = Math.max(0, roundedSubtotal - discountAmount);

  const feeConfigured =
    typeof config.estimatedDeliveryFee === 'number' &&
    Number.isFinite(config.estimatedDeliveryFee) &&
    config.estimatedDeliveryFee >= 0;

  const liveDeliveryFee: number | null =
    discountedSubtotal <= 0
      ? 0
      : config.freeDeliveryThreshold > 0 && discountedSubtotal >= config.freeDeliveryThreshold
        ? 0
        : feeConfigured
          ? roundPKR(getShippingFee(discountedSubtotal, city))
          : null;

  const grandTotal: number | null =
    liveDeliveryFee === null ? null : roundPKR(discountedSubtotal + liveDeliveryFee);

  const bankIsConfigured = isBankTransferConfigured(config.bankDetails);

  const selectedMethodLabel =
    config.paymentMethods.find((m) => m.id === paymentMethod)?.label || 'Cash on Delivery';

  const orderPayload = useMemo(
    () => ({
      brandName: config.brandName,
      orderNumber: savedOrder?.orderNumber,
      orderDate: savedOrder?.createdAt,
      orderStatus: savedOrder?.orderStatus || 'prepared',
      customerName: fullName.trim(),
      customerPhone: normalizePakistanPhone(phone),
      province,
      city: city.trim(),
      area: area.trim() || undefined,
      address: streetAddress.trim(),
      houseNo: houseNo.trim() || undefined,
      postalCode: postalCode.trim() || undefined,
      paymentMethodLabel: selectedMethodLabel,
      paymentReference: paymentMethod === 'bank_transfer' ? paymentReference.trim() || undefined : undefined,
      promoCode: appliedPromo || undefined,
      discount: discountAmount,
      notes: deliveryInstructions.trim() || undefined,
      includePdfReminder: Boolean(savedOrder),
      items: cart.map((i) => ({
        productId: i.sku || i.productId,
        name: i.name,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
        unitPrice: i.price,
      })),
      subtotal,
      deliveryFee: liveDeliveryFee,
      total: grandTotal,
    }),
    [
      config.brandName,
      savedOrder,
      fullName,
      phone,
      province,
      city,
      area,
      streetAddress,
      houseNo,
      postalCode,
      selectedMethodLabel,
      paymentMethod,
      paymentReference,
      appliedPromo,
      discountAmount,
      deliveryInstructions,
      cart,
      subtotal,
      liveDeliveryFee,
      grandTotal,
    ]
  );

  const messagePreview = useMemo(() => buildWhatsAppOrderMessage(orderPayload), [orderPayload]);
  const waUrl = useMemo(
    () => generateWhatsAppOrderUrl(orderPayload, config.whatsappNumber),
    [orderPayload, config.whatsappNumber]
  );

  // Creates & persists the order in localStorage exactly once (duplicate-click safe).
  // If the customer goes back and edits details, updates the existing order record.
  const ensureOrderSaved = (): Order | null => {
    const orderPayloadFields = {
      customer: {
        fullName: fullName.trim(),
        phone: normalizePakistanPhone(phone),
        email: email.trim(),
        province,
        city: city.trim(),
        area: area.trim(),
        streetAddress: streetAddress.trim(),
        houseNo: houseNo.trim(),
        postalCode: postalCode.trim() || undefined,
        deliveryInstructions: deliveryInstructions.trim() || undefined,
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
      discount: discountAmount,
      promoCode: appliedPromo || undefined,
      deliveryFee: liveDeliveryFee ?? 0,
      total: grandTotal ?? discountedSubtotal,
      paymentMethod,
      paymentReference:
        paymentMethod === 'bank_transfer' ? paymentReference.trim() || undefined : undefined,
      notes: deliveryInstructions.trim() || undefined,
    };

    if (savedOrder) {
      updateOrder(savedOrder.id, orderPayloadFields);
      const updated: Order = { ...savedOrder, ...orderPayloadFields };
      setSavedOrder(updated);
      try {
        localStorage.setItem(ACTIVE_ORDER_KEY, updated.orderNumber);
      } catch {
        // ignore
      }
      return updated;
    }
    if (savingOrderRef.current) return null;
    if (cart.length === 0) return null;
    savingOrderRef.current = true;
    try {
      const created = createOrder(orderPayloadFields);
      setSavedOrder(created);
      try {
        localStorage.setItem(ACTIVE_ORDER_KEY, created.orderNumber);
      } catch {
        // ignore
      }
      return created;
    } finally {
      savingOrderRef.current = false;
    }
  };

  const clearActiveOrderDraft = () => {
    setSavedOrder(null);
    try {
      localStorage.removeItem(ACTIVE_ORDER_KEY);
    } catch {
      // ignore
    }
  };

  const handleCopyOrderId = async () => {
    if (!savedOrder) return;
    try {
      await navigator.clipboard.writeText(savedOrder.orderNumber);
      setOrderIdCopied(true);
      showToast(`Copied Order ID ${savedOrder.orderNumber}`);
      window.setTimeout(() => setOrderIdCopied(false), 1800);
    } catch {
      showToast('Could not copy Order ID automatically.', 'error');
    }
  };

  const handleDownloadPdf = async () => {
    if (!validate()) {
      showToast('Please complete required delivery details first.', 'error');
      return;
    }
    const order = ensureOrderSaved();
    if (!order || pdfBusy) return;
    setPdfBusy(true);
    try {
      const filename = await downloadOrderPdfInvoice(order, config);
      showToast(`Invoice saved: ${filename}`);
    } catch {
      showToast('Could not generate PDF invoice. Please try Print Invoice.', 'error');
    } finally {
      setPdfBusy(false);
    }
  };

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (code === 'FAVRIXA10' || code === 'VELMORA10') {
      setAppliedPromo(code);
      setPromoMessage('10% welcome discount applied.');
      showToast(`Promo code ${code} applied (10% off).`);
    } else {
      setAppliedPromo(null);
      setPromoMessage('Invalid promo code. Try FAVRIXA10.');
      showToast('Invalid promo code.', 'error');
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = 'Full name is required.';
    if (!isValidPakistanPhone(phone)) {
      errs.phone = 'Enter a valid Pakistani mobile (03XXXXXXXXX, +923XXXXXXXXX, or 923XXXXXXXXX).';
    }
    if (email.trim() && !isValidEmail(email)) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!province) errs.province = 'Please select a province.';
    if (!city.trim()) errs.city = 'Please select or enter your city.';
    if (!streetAddress.trim() || streetAddress.trim().length < 6) {
      errs.streetAddress = 'Please enter your complete delivery address (house #, street, area, landmark).';
    }

    const methodCfg = config.paymentMethods.find((m) => m.id === paymentMethod);
    const methodConfigured =
      paymentMethod === 'bank_transfer' ? bankIsConfigured : Boolean(methodCfg?.configured);
    if (!methodCfg || !methodCfg.enabled || !methodConfigured) {
      errs.paymentMethod = 'Selected payment method is not currently active.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleProceedToReview = () => {
    if (!validate()) {
      showToast('Please complete all required delivery details correctly.', 'error');
      return;
    }
    const order = ensureOrderSaved();
    setPopupBlocked(false);
    setStep('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(
      order
        ? `Order ${order.orderNumber} ready. Download PDF or send via WhatsApp.`
        : 'Order details ready for review before opening WhatsApp.',
      'info'
    );
  };

  const handleLaunchWhatsApp = () => {
    const order = ensureOrderSaved();
    const nextStatus =
      order && order.orderStatus === 'prepared' ? 'whatsapp_opened' : order?.orderStatus || 'whatsapp_opened';
    const freshUrl = order
      ? generateWhatsAppOrderUrl(
          {
            ...orderPayload,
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
    setStep('ready');
    if (opened && order && order.orderStatus === 'prepared') {
      updateOrder(order.id, { orderStatus: 'whatsapp_opened' });
      setSavedOrder({ ...order, orderStatus: 'whatsapp_opened' });
    }
    if (opened) {
      showToast('WhatsApp opened. Please press SEND to submit your order.', 'info');
    } else {
      showToast('Popup blocked — tap "Open WhatsApp" below or copy the message.', 'error');
    }
  };

  const handleSaveLocalReference = () => {
    if (!validate()) {
      showToast('Please complete required delivery details first.', 'error');
      return;
    }
    const order = ensureOrderSaved();
    if (!order) return;
    clearActiveOrderDraft();
    clearCart();
    showToast(`Order ${order.orderNumber} saved locally.`);
    navigate(`/order-confirmation/${order.orderNumber}`);
  };

  const handleCopyMessage = async () => {
    setCopyStatus('loading');
    try {
      await navigator.clipboard.writeText(messagePreview);
      setCopyStatus('success');
      showToast('WhatsApp order message copied to clipboard.');
      window.setTimeout(() => setCopyStatus('idle'), 2000);
    } catch {
      setCopyStatus('error');
      showToast('Could not copy automatically. Please copy the text manually.', 'error');
      window.setTimeout(() => setCopyStatus('idle'), 2200);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center bg-[#F8F7F2]">
        <div className="w-16 h-16 bg-white border border-[#E6E3DA] flex items-center justify-center text-[#064E3B] mb-5">
          <ShoppingBag className="w-8 h-8 stroke-[1.4]" />
        </div>
        <h1 className="font-serif text-3xl text-[#0B0B0B]">Your Shopping Bag is Empty</h1>
        <p className="text-sm text-[#6B7280] mt-2 max-w-sm">
          Explore our men&apos;s and women&apos;s fashion collections across Pakistan.
        </p>
        <Link
          to="/shop"
          className="fx-btn-primary fx-shimmer-sweep fx-arrow-slide mt-6 inline-flex items-center gap-2 px-7 py-3.5 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-semibold tracking-[0.16em] uppercase"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="fx-arrow-icon w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F2] py-8 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E6E3DA]">
          <div>
            <p className="text-[11px] uppercase font-semibold tracking-[0.22em] text-[#C5A45A]">
              Pakistan Checkout · WhatsApp Ordering
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#0B0B0B] mt-1">
              Shopping Bag &amp; Delivery
            </h1>
          </div>
          <HoldToConfirm
            onConfirm={() => {
              clearActiveOrderDraft();
              clearCart();
              showToast('Shopping bag cleared.', 'info');
            }}
            label="Hold to Clear Bag"
            holdingLabel="Keep holding..."
            confirmedLabel="Bag Cleared"
            helperText="Press & hold to empty your entire bag"
            variant="subtle"
          />
        </div>

        {/* Stepped Checkout Progress Bar */}
        <div className="mb-8 grid grid-cols-3 bg-white border border-[#E6E3DA] text-[11px] font-semibold uppercase tracking-[0.12em]">
          {([
            { id: 'details', label: '1. Delivery Details' },
            { id: 'review', label: '2. Review Order' },
            { id: 'ready', label: '3. Send on WhatsApp' },
          ] as const).map((s) => {
            const active = step === s.id;
            return (
              <div
                key={s.id}
                className={`py-3 px-2 text-center border-b-2 transition-colors ${
                  active
                    ? 'border-[#064E3B] text-[#064E3B] bg-[#F8F7F2]'
                    : 'border-transparent text-[#6B7280]'
                }`}
              >
                {s.label}
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: reducedMotion ? 0.01 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
            {step === 'details' && (
              <>
                <div className="bg-white border border-[#E6E3DA] p-5 sm:p-8 space-y-5">
                  <h2 className="font-serif text-xl text-[#0B0B0B] pb-3 border-b border-[#E6E3DA]">
                    1. Customer &amp; Delivery Information
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block sm:col-span-2">
                      <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#6B7280] mb-1.5">
                        Full Name *
                      </span>
                      <input
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (errors.fullName) setErrors({ ...errors, fullName: '' });
                        }}
                        placeholder="Enter your full name"
                        className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                      />
                      {errors.fullName && (
                        <p className="text-[11px] text-[#9B1C1C] mt-1">{errors.fullName}</p>
                      )}
                    </label>

                    <label className="block">
                      <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#6B7280] mb-1.5">
                        WhatsApp / Mobile Number *
                      </span>
                      <input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) setErrors({ ...errors, phone: '' });
                        }}
                        placeholder="03XXXXXXXXX or +923XXXXXXXXX"
                        className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
                      />
                      {errors.phone && (
                        <p className="text-[11px] text-[#9B1C1C] mt-1">{errors.phone}</p>
                      )}
                    </label>

                    <label className="block">
                      <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#6B7280] mb-1.5">
                        Email (Optional)
                      </span>
                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors({ ...errors, email: '' });
                        }}
                        placeholder="you@example.com"
                        className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                      />
                      {errors.email && (
                        <p className="text-[11px] text-[#9B1C1C] mt-1">{errors.email}</p>
                      )}
                    </label>

                    <label className="block">
                      <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#6B7280] mb-1.5">
                        Province / Territory *
                      </span>
                      <select
                        value={province}
                        onChange={(e) => setProvince(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#E6E3DA] bg-white text-sm focus:outline-none focus:border-[#064E3B]"
                      >
                        {PAKISTAN_PROVINCES.map((prov) => (
                          <option key={prov} value={prov}>
                            {prov}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block">
                      <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#6B7280] mb-1.5">
                        City *
                      </span>
                      <input
                        list="checkout-pakistan-cities"
                        value={city}
                        onChange={(e) => {
                          setCity(e.target.value);
                          if (errors.city) setErrors({ ...errors, city: '' });
                        }}
                        placeholder="Select or type any city in Pakistan"
                        className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                      />
                      <datalist id="checkout-pakistan-cities">
                        {PAKISTAN_MAJOR_CITIES.map((c) => (
                          <option key={c} value={c} />
                        ))}
                      </datalist>
                      {errors.city && (
                        <p className="text-[11px] text-[#9B1C1C] mt-1">{errors.city}</p>
                      )}
                    </label>

                    <label className="block">
                      <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#6B7280] mb-1.5">
                        House / Flat Number
                      </span>
                      <input
                        type="text"
                        value={houseNo}
                        onChange={(e) => setHouseNo(e.target.value)}
                        placeholder="e.g. House 10, Flat 3"
                        className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                      />
                    </label>

                    <label className="block">
                      <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#6B7280] mb-1.5">
                        Area / Sector
                      </span>
                      <input
                        type="text"
                        value={area}
                        onChange={(e) => setArea(e.target.value)}
                        placeholder="e.g. Model Town, Gulberg III"
                        className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                      />
                    </label>

                    <label className="block sm:col-span-2">
                      <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#6B7280] mb-1.5">
                        Complete Delivery Address *
                      </span>
                      <input
                        type="text"
                        autoComplete="street-address"
                        value={streetAddress}
                        onChange={(e) => {
                          setStreetAddress(e.target.value);
                          if (errors.streetAddress) setErrors({ ...errors, streetAddress: '' });
                        }}
                        placeholder="Street name, block, and nearby landmark"
                        className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                      />
                      {errors.streetAddress && (
                        <p className="text-[11px] text-[#9B1C1C] mt-1">{errors.streetAddress}</p>
                      )}
                    </label>

                    <label className="block">
                      <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#6B7280] mb-1.5">
                        Postal Code (Optional)
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="e.g. 54000"
                        className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
                      />
                    </label>

                    <label className="block">
                      <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#6B7280] mb-1.5">
                        Additional Instructions (Optional)
                      </span>
                      <input
                        type="text"
                        value={deliveryInstructions}
                        onChange={(e) => setDeliveryInstructions(e.target.value)}
                        placeholder="Landmark or preferred timing"
                        className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                      />
                    </label>
                  </div>
                </div>

                {/* Payment Method */}
                <div className="bg-white border border-[#E6E3DA] p-5 sm:p-8 space-y-4">
                  <h2 className="font-serif text-xl text-[#0B0B0B] pb-3 border-b border-[#E6E3DA]">
                    2. Payment Method
                  </h2>
                  {errors.paymentMethod && (
                    <p className="text-xs text-[#9B1C1C]">{errors.paymentMethod}</p>
                  )}

                  <div className="space-y-3">
                    {config.paymentMethods.map((pm) => {
                      const active = paymentMethod === pm.id;
                      const isConfigured =
                        pm.id === 'bank_transfer' ? bankIsConfigured : pm.configured;
                      const unavailable = !pm.enabled || !isConfigured;
                      return (
                        <label
                          key={pm.id}
                          className={`block border p-4 transition-colors ${
                            unavailable
                              ? 'border-[#E6E3DA] bg-[#F8F7F2]/60 opacity-65 cursor-not-allowed'
                              : active
                                ? 'border-[#064E3B] bg-[#F8F7F2] cursor-pointer'
                                : 'border-[#E6E3DA] hover:border-[#064E3B]/60 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <input
                              type="radio"
                              name="paymentMethod"
                              value={pm.id}
                              checked={active}
                              disabled={unavailable}
                              onChange={() => setPaymentMethod(pm.id)}
                              className="mt-1 accent-[#064E3B]"
                            />
                            <div className="flex-1">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <span className="text-sm font-medium text-[#0B0B0B]">
                                  {pm.label}
                                </span>
                                {unavailable && (
                                  <span className="text-[10px] uppercase tracking-[0.14em] text-[#6B7280]">
                                    Not configured
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#6B7280] mt-0.5">{pm.description}</p>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  {paymentMethod === 'bank_transfer' && (
                    <div className="p-4 bg-[#F8F7F2] border border-[#D4AF37]/50 space-y-3 text-xs">
                      {!bankIsConfigured && (
                        <p className="text-[#9B1C1C] font-medium">
                          Bank account details are pending merchant configuration. You can still request bank transfer details via WhatsApp.
                        </p>
                      )}
                      <p className="text-[#6B7280] leading-relaxed">
                        {config.bankDetails.instructions}
                      </p>
                      {bankIsConfigured && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[#0B0B0B]">
                          <div><span className="text-[#6B7280]">Bank:</span> {config.bankDetails.bankName}</div>
                          <div><span className="text-[#6B7280]">Title:</span> {config.bankDetails.accountTitle}</div>
                          <div className="tabular-nums"><span className="text-[#6B7280]">Account:</span> {config.bankDetails.accountNumber}</div>
                          <div className="tabular-nums"><span className="text-[#6B7280]">IBAN:</span> {config.bankDetails.iban}</div>
                        </div>
                      )}
                      <label className="block pt-2">
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6B7280] mb-1">
                          Transaction Reference / Sender Name (Optional)
                        </span>
                        <input
                          type="text"
                          value={paymentReference}
                          onChange={(e) => setPaymentReference(e.target.value)}
                          placeholder="Enter reference ID after transferring"
                          className="w-full min-h-[40px] px-3 py-2 bg-white border border-[#E6E3DA] text-xs focus:outline-none focus:border-[#064E3B]"
                        />
                      </label>
                    </div>
                  )}
                </div>
              </>
            )}

            {step === 'review' && (
              <div className="bg-white border border-[#E6E3DA] p-5 sm:p-8 space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-[#E6E3DA]">
                  <h2 className="font-serif text-2xl text-[#0B0B0B]">
                    Review Your Order
                  </h2>
                  <button
                    type="button"
                    onClick={() => setStep('details')}
                    className="fx-arrow-slide inline-flex items-center gap-1 text-xs font-medium text-[#064E3B] hover:underline cursor-pointer"
                  >
                    <ArrowLeft className="fx-arrow-left w-3.5 h-3.5" />
                    Edit Details
                  </button>
                </div>

                {/* Required Honesty Notice */}
                <div className="p-4 bg-[#F8F7F2] border border-[#D4AF37]/60 text-xs sm:text-sm text-[#0B0B0B] leading-relaxed">
                  Your order details are ready! WhatsApp will open with your order message. Please press{' '}
                  <strong>SEND</strong> in WhatsApp to submit your order. Our team will contact you to confirm
                  availability and delivery.
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border border-[#E6E3DA] p-4">
                  <div className="space-y-1">
                    <p className="text-[11px] uppercase font-semibold tracking-[0.14em] text-[#064E3B]">
                      Customer
                    </p>
                    <p className="font-medium text-[#0B0B0B]">{orderPayload.customerName}</p>
                    <p className="tabular-nums text-[#6B7280]">{orderPayload.customerPhone}</p>
                    {email.trim() && <p className="text-[#6B7280]">{email.trim()}</p>}
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] uppercase font-semibold tracking-[0.14em] text-[#064E3B]">
                      Delivery
                    </p>
                    <p className="text-[#0B0B0B]">
                      {[orderPayload.houseNo, orderPayload.address].filter(Boolean).join(', ')}
                    </p>
                    <p className="text-[#6B7280]">
                      {[orderPayload.area, orderPayload.city, orderPayload.province]
                        .filter(Boolean)
                        .join(', ')}
                      {orderPayload.postalCode ? ` — ${orderPayload.postalCode}` : ''}
                    </p>
                    <p className="text-[#6B7280]">Payment: {selectedMethodLabel}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                      Generated WhatsApp Message Preview
                    </span>
                    <AnimatedButton
                      type="button"
                      status={copyStatus}
                      loadingLabel="Copying..."
                      successLabel="Copied"
                      errorLabel="Retry Copy"
                      onClick={handleCopyMessage}
                      icon={<Copy className="w-3.5 h-3.5" />}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#064E3B] hover:underline px-2 py-1"
                    >
                      Copy
                    </AnimatedButton>
                  </div>
                  <pre className="p-4 bg-[#F8F7F2] border border-[#E6E3DA] text-xs text-[#0B0B0B] whitespace-pre-wrap font-sans max-h-64 overflow-y-auto leading-relaxed">
                    {messagePreview}
                  </pre>
                </div>

                {savedOrder && (
                  <div className="p-3.5 bg-[#F8F7F2] border border-[#D4AF37]/50 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="text-[#6B7280] uppercase tracking-[0.12em] text-[10px] font-semibold">
                        Order ID
                      </span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="font-serif text-lg text-[#064E3B] tabular-nums leading-tight">
                          {savedOrder.orderNumber}
                        </p>
                        <button
                          type="button"
                          onClick={handleCopyOrderId}
                          className="fx-btn-tactile inline-flex items-center gap-1 px-2 py-1 border border-[#E6E3DA] bg-white hover:border-[#064E3B] text-[10px] font-semibold uppercase tracking-[0.1em] text-[#064E3B] cursor-pointer"
                          aria-label="Copy Order ID"
                        >
                          {orderIdCopied ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#6B7280] max-w-xs">
                      Saved in this browser/device only. WhatsApp cannot auto-attach PDFs — download your invoice below to attach manually if requested.
                    </p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep('details')}
                    className="fx-btn-secondary fx-shimmer-sweep fx-arrow-slide sm:w-auto min-h-[48px] px-4 border border-[#E6E3DA] hover:border-[#064E3B] text-[#0B0B0B] text-xs font-semibold tracking-[0.12em] uppercase flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ArrowLeft className="fx-arrow-left w-4 h-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={pdfBusy}
                    className="fx-btn-primary fx-shimmer-sweep sm:w-auto min-h-[48px] px-5 bg-[#022C22] hover:bg-[#064E3B] disabled:opacity-60 text-white text-xs font-semibold tracking-[0.12em] uppercase flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <FileDown className="w-4 h-4 text-[#D4AF37]" />
                    <span>{pdfBusy ? 'Generating PDF...' : 'Download PDF Invoice'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLaunchWhatsApp}
                    className="fx-btn-primary fx-shimmer-sweep flex-1 min-h-[48px] px-5 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 text-[#D4AF37]" />
                    <span>Confirm Order on WhatsApp</span>
                  </button>
                </div>
              </div>
            )}

            {step === 'ready' && (
              <div className="bg-white border border-[#E6E3DA] p-6 sm:p-10 text-center space-y-5">
                {popupBlocked ? (
                  <AlertTriangle className="w-12 h-12 text-[#9B1C1C] mx-auto stroke-[1.5]" />
                ) : (
                  <MessageCircle className="w-12 h-12 text-[#064E3B] mx-auto stroke-[1.5]" />
                )}

                <h2 className="font-serif text-2xl sm:text-3xl text-[#0B0B0B]">
                  {popupBlocked ? 'Open WhatsApp Manually' : 'Press Send in WhatsApp to Submit'}
                </h2>

                <p className="text-sm text-[#6B7280] max-w-lg mx-auto leading-relaxed">
                  {popupBlocked
                    ? 'Your browser blocked the WhatsApp popup. Tap "Open WhatsApp" below or copy your order message and send it directly to our business number.'
                    : 'Your order has NOT been submitted or confirmed automatically. Please press SEND inside WhatsApp so our team can review stock availability and confirm delivery with you.'}
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={pdfBusy}
                    className="fx-btn-primary fx-shimmer-sweep w-full sm:w-auto min-h-[48px] px-6 bg-[#022C22] hover:bg-[#064E3B] disabled:opacity-60 text-white text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <FileDown className="w-4 h-4 text-[#D4AF37]" />
                    <span>{pdfBusy ? 'Generating...' : 'Download PDF Invoice'}</span>
                  </button>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      if (savedOrder && savedOrder.orderStatus === 'prepared') {
                        updateOrder(savedOrder.id, { orderStatus: 'whatsapp_opened' });
                        setSavedOrder({ ...savedOrder, orderStatus: 'whatsapp_opened' });
                      }
                    }}
                    className="fx-btn-primary fx-shimmer-sweep fx-arrow-slide w-full sm:w-auto min-h-[48px] px-6 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2"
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
                    className="fx-btn-secondary fx-shimmer-sweep w-full sm:w-auto min-h-[48px] px-6 border border-[#064E3B] text-[#064E3B] hover:bg-[#064E3B]/5 text-xs font-semibold tracking-[0.14em] uppercase"
                  >
                    Copy Message
                  </AnimatedButton>
                </div>

                {savedOrder && (
                  <div className="max-w-lg mx-auto p-3 bg-[#F8F7F2] border border-[#E6E3DA] flex items-start justify-between gap-3 text-left text-[11px] text-[#6B7280]">
                    <div className="flex items-start gap-2">
                      <Info className="w-4 h-4 text-[#C5A45A] shrink-0 mt-0.5" />
                      <span>
                        Order ID <strong className="text-[#0B0B0B] tabular-nums">{savedOrder.orderNumber}</strong> is saved in this browser only. Attach{' '}
                        <strong className="text-[#0B0B0B]">{getInvoiceFilename(savedOrder, config.brandName)}</strong>{' '}
                        manually inside WhatsApp if requested.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyOrderId}
                      className="fx-btn-tactile shrink-0 inline-flex items-center gap-1 px-2 py-1 border border-[#E6E3DA] bg-white hover:border-[#064E3B] text-[10px] font-semibold uppercase tracking-[0.1em] text-[#064E3B] cursor-pointer"
                    >
                      {orderIdCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{orderIdCopied ? 'Copied' : 'Copy ID'}</span>
                    </button>
                  </div>
                )}

                <div className="pt-5 border-t border-[#E6E3DA] flex flex-wrap items-center justify-center gap-4 text-xs">
                  <button
                    type="button"
                    onClick={() => setStep('review')}
                    className="text-[#064E3B] hover:underline font-medium cursor-pointer"
                  >
                    Review Details Again
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveLocalReference}
                    className="text-[#064E3B] hover:underline font-medium cursor-pointer"
                  >
                    Save Local Printable Reference
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearActiveOrderDraft();
                      clearCart();
                      showToast('Shopping bag cleared. Next order will receive a new ID.', 'info');
                    }}
                    className="text-[#6B7280] hover:text-[#9B1C1C] hover:underline font-medium cursor-pointer"
                  >
                    I Sent It — Start New Order
                  </button>
                </div>
              </div>
            )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right: Sticky Order Summary */}
          <div className="lg:col-span-5 bg-white border border-[#E6E3DA] p-5 sm:p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-serif text-xl text-[#0B0B0B] pb-3 border-b border-[#E6E3DA]">
              Order Summary ({cart.reduce((a, b) => a + b.quantity, 0)})
            </h2>

            {/* Delivery Banner */}
            <div className="p-3 bg-[#F8F7F2] border border-[#E6E3DA] flex items-center gap-2.5 text-xs">
              <Truck className="w-4 h-4 text-[#C5A45A] shrink-0" />
              {liveDeliveryFee === null ? (
                <span className="text-[#6B7280]">
                  Delivery charges will be confirmed on WhatsApp.
                </span>
              ) : config.freeDeliveryThreshold > 0 && liveDeliveryFee === 0 ? (
                <span className="text-[#064E3B] font-medium">
                  Eligible for complimentary nationwide delivery.
                </span>
              ) : config.freeDeliveryThreshold > 0 ? (
                <span className="text-[#6B7280]">
                  Add{' '}
                  <strong className="text-[#0B0B0B] tabular-nums">
                    {formatPKR(Math.max(0, config.freeDeliveryThreshold - discountedSubtotal))}
                  </strong>{' '}
                  for Free Delivery
                </span>
              ) : (
                <span className="text-[#6B7280]">
                  Standard nationwide delivery fee:{' '}
                  <strong className="text-[#0B0B0B] tabular-nums">
                    {formatPKR(liveDeliveryFee)}
                  </strong>
                </span>
              )}
            </div>

            {/* Cart Items */}
            <div className="divide-y divide-[#E6E3DA] max-h-80 overflow-y-auto pr-1">
              {cart.map((item) => {
                const maxStock = getMaxStockForItem(item.productId);
                const swatchHex = item.color ? getColorHex(item.color) : '';

                return (
                  <div key={item.cartItemId} className="py-3.5 first:pt-0 last:pb-0 flex gap-3">
                    <Link to={`/product/${item.productId}`} className="shrink-0">
                      <ShimmerImage
                        src={item.image}
                        alt={item.name}
                        wrapperClassName="w-16 h-22 bg-[#F8F7F2]"
                        className="w-full h-full object-cover object-top"
                      />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${item.productId}`}
                          className="text-xs font-medium text-[#0B0B0B] hover:text-[#064E3B] line-clamp-2 leading-snug"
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
                      <div className="text-[11px] text-[#6B7280] mt-1 flex items-center gap-1.5 flex-wrap">
                        <span>{item.size}</span>
                        {item.color && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <span
                                className={`w-2.5 h-2.5 rounded-full inline-block ${
                                  isLightColor(swatchHex) ? 'border border-[#0B0B0B]/25' : ''
                                }`}
                                style={{ backgroundColor: swatchHex }}
                              />
                              <span>{item.color}</span>
                            </span>
                          </>
                        )}
                      </div>
                      <div className="text-[11px] text-[#6B7280] mt-0.5 tabular-nums">
                        Unit: {formatPKR(item.price)}
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center border border-[#E6E3DA] bg-[#F8F7F2]">
                          <button
                            type="button"
                            disabled={item.quantity <= 1}
                            onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                            className="fx-btn-tactile w-8 h-8 text-xs disabled:opacity-40 cursor-pointer"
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
                            className="fx-btn-tactile w-8 h-8 text-xs disabled:opacity-40 cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                        <span className="text-xs font-semibold text-[#064E3B] tabular-nums">
                          {formatPKR(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Promo Code */}
            <div className="pt-4 border-t border-[#E6E3DA]">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Promo code (FAVRIXA10)"
                    className="w-full min-h-[40px] pl-8 pr-3 py-2 border border-[#E6E3DA] text-xs uppercase focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="fx-btn-secondary fx-shimmer-sweep px-4 min-h-[40px] border border-[#064E3B] text-[#064E3B] hover:bg-[#064E3B]/5 text-[11px] font-semibold tracking-[0.14em] uppercase cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {promoMessage && (
                <p className={`text-[11px] mt-1.5 ${appliedPromo ? 'text-[#064E3B]' : 'text-[#9B1C1C]'}`}>
                  {promoMessage}
                </p>
              )}
            </div>

            {/* Totals */}
            <div className="space-y-2 text-xs text-[#6B7280] pt-4 border-t border-[#E6E3DA]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#0B0B0B]">{formatPKR(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#064E3B]">
                  <span>Discount ({appliedPromo})</span>
                  <span className="tabular-nums">-{formatPKR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span>Delivery{city ? ` (${city})` : ''}</span>
                <span className="tabular-nums font-medium text-[#0B0B0B] text-right">
                  {liveDeliveryFee === null
                    ? 'Confirmed on WhatsApp'
                    : liveDeliveryFee === 0
                      ? 'FREE'
                      : formatPKR(liveDeliveryFee)}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E6E3DA] font-serif text-lg text-[#0B0B0B]">
                <span>{grandTotal === null ? 'Subtotal' : 'Total'}</span>
                <span className="tabular-nums font-semibold text-[#064E3B]">
                  {formatPKR(grandTotal === null ? discountedSubtotal : grandTotal)}
                </span>
              </div>
            </div>

            {/* Actions on Details step */}
            {step === 'details' && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleProceedToReview}
                  className="fx-btn-primary fx-shimmer-sweep w-full min-h-[48px] px-4 bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 text-[#D4AF37]" />
                  <span>Order via WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveLocalReference}
                  className="fx-btn-secondary fx-shimmer-sweep w-full min-h-[42px] px-4 bg-white hover:bg-[#064E3B]/5 text-[#064E3B] border border-[#064E3B] text-xs font-semibold tracking-[0.14em] uppercase cursor-pointer"
                >
                  Save Local Reference &amp; Invoice
                </button>
                <div className="flex items-start justify-center gap-2 text-[11px] text-[#6B7280] pt-1 text-center">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#064E3B] shrink-0 mt-0.5" />
                  <span>Orders are confirmed only after you send the WhatsApp message to our team.</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
