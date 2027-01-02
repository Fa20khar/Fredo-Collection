import React, { useState, useEffect } from 'react';
import {
  X,
  FileDown,
  FileSpreadsheet,
  MessageCircle,
  MapPin,
  CreditCard,
  Clock,
  CheckCircle2,
  Package,
  Printer,
  Info,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Order, OrderStatus, PaymentStatus } from '../../context/StoreContext';
import { StoreConfig } from '../../data/config';
import { formatPKR } from '../../utils/currency';
import { generateWhatsAppOrderUrl, openWhatsAppSafely } from '../../utils/whatsapp';
import { downloadOrderPdfInvoice, getInvoiceFilename } from '../../utils/pdfInvoice';
import { exportSingleOrderToExcel } from '../../utils/excelExport';
import { useToast } from '../../context/ToastContext';
import { COURIER_PARTNERS } from '../../utils/pakistan';
import { useReducedMotion } from '../../hooks/useMotionPrefs';

const PAYMENT_LABELS: Record<string, string> = {
  cod: 'Cash on Delivery (COD)',
  bank_transfer: 'Bank Transfer (Manual Verification)',
  jazzcash: 'JazzCash',
  easypaisa: 'Easypaisa',
};

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'prepared',
  'whatsapp_opened',
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

const STATUS_DISPLAY_LABELS: Record<string, string> = {
  prepared: 'Prepared',
  whatsapp_opened: 'WhatsApp Opened',
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const PAYMENT_STATUS_OPTIONS: PaymentStatus[] = [
  'unpaid',
  'awaiting_verification',
  'paid',
  'refunded',
];

const STATUS_BADGE_MAP: Record<string, string> = {
  prepared: 'bg-[#F3F4F6] text-[#374151] border-[#D1D5DB]',
  whatsapp_opened: 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/40',
  pending: 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/40',
  confirmed: 'bg-[#DBEAFE] text-[#1E40AF] border-[#3B82F6]/40',
  processing: 'bg-[#EDE9FE] text-[#5B21B6] border-[#8B5CF6]/40',
  packed: 'bg-[#EDE9FE] text-[#5B21B6] border-[#8B5CF6]/40',
  shipped: 'bg-[#E0F2FE] text-[#075985] border-[#0EA5E9]/40',
  delivered: 'bg-[#DCFCE7] text-[#166534] border-[#22C55E]/40',
  cancelled: 'bg-[#FEE2E2] text-[#991B1B] border-[#EF4444]/40',
};

interface OrderDetailsModalProps {
  order: Order | null;
  config: StoreConfig;
  onClose: () => void;
  onUpdateOrder: (id: string, updates: Partial<Order>) => void;
}

export const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({
  order,
  config,
  onClose,
  onUpdateOrder,
}) => {
  const { showToast } = useToast();
  const reducedMotion = useReducedMotion();
  const [pdfBusy, setPdfBusy] = useState(false);

  useEffect(() => {
    if (!order) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [order, onClose]);

  const handleDownloadPdf = async () => {
    if (!order || pdfBusy) return;
    setPdfBusy(true);
    try {
      const filename = await downloadOrderPdfInvoice(order, config);
      showToast(`Downloaded ${filename}`);
    } catch {
      showToast('Could not generate PDF invoice. Please try Print Invoice.', 'error');
    } finally {
      setPdfBusy(false);
    }
  };

  const handleExportExcel = () => {
    if (!order) return;
    const { filename } = exportSingleOrderToExcel(order, config.brandName);
    showToast(`Exported ${filename}`);
  };

  const handleOpenWhatsApp = () => {
    if (!order) return;
    const url = generateWhatsAppOrderUrl(
      {
        brandName: config.brandName,
        orderNumber: order.orderNumber,
        orderDate: order.createdAt,
        orderStatus: order.orderStatus,
        customerName: order.customer.fullName,
        customerPhone: order.customer.phone,
        province: order.customer.province,
        city: order.customer.city,
        area: order.customer.area,
        address: order.customer.streetAddress,
        houseNo: order.customer.houseNo,
        postalCode: order.customer.postalCode,
        paymentMethodLabel: PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod,
        paymentReference: order.paymentReference,
        promoCode: order.promoCode,
        discount: order.discount,
        notes: order.customer.deliveryInstructions || order.notes,
        includePdfReminder: true,
        items: order.items.map((i) => ({
          productId: i.sku || i.productId,
          name: i.name,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        })),
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        total: order.total,
      },
      config.whatsappNumber
    );
    const { opened } = openWhatsAppSafely(url);
    if (!opened) {
      showToast('Popup blocked — allow popups to open WhatsApp.', 'error');
    } else {
      if (order.orderStatus === 'prepared') {
        onUpdateOrder(order.id, { orderStatus: 'whatsapp_opened' });
      }
      showToast('WhatsApp opened with structured order summary.', 'info');
    }
  };

  const timeline =
    order?.statusHistory && order.statusHistory.length > 0
      ? order.statusHistory
      : order
        ? [{ status: order.orderStatus, at: order.createdAt, note: 'Order created' }]
        : [];

  return (
    <AnimatePresence>
      {order && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={`Order details for ${order.orderNumber}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.97 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-4xl bg-white border border-[#E6E3DA] shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-[#022C22] text-white px-5 sm:px-7 py-4 flex items-start justify-between gap-4 border-b border-[#D4AF37]/40 shrink-0">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-serif text-xl sm:text-2xl text-white tabular-nums">
                    {order.orderNumber}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] border ${
                      STATUS_BADGE_MAP[order.orderStatus] || STATUS_BADGE_MAP.pending
                    }`}
                  >
                    {STATUS_DISPLAY_LABELS[order.orderStatus] || order.orderStatus}
                  </span>
                </div>
                <p className="text-xs text-white/75 mt-1">
                  {Number.isNaN(new Date(order.createdAt).getTime())
                    ? '—'
                    : new Date(order.createdAt).toLocaleString('en-PK', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 text-white/80 hover:text-white cursor-pointer"
                aria-label="Close order details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
              {/* Action bar */}
              <div className="flex flex-wrap items-center gap-2.5 pb-5 border-b border-[#E6E3DA]">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={pdfBusy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#064E3B] hover:bg-[#022C22] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{pdfBusy ? 'Generating PDF...' : 'Download PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#064E3B] text-[#064E3B] hover:bg-[#F8F7F2] text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Export Excel</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenWhatsApp}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#E6E3DA] hover:border-[#064E3B] text-[#0B0B0B] text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#064E3B]" />
                  <span>Open WhatsApp</span>
                </button>
                <Link
                  to={`/order-confirmation/${order.orderNumber}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#E6E3DA] hover:border-[#064E3B] text-[#0B0B0B] text-xs font-semibold uppercase tracking-[0.12em]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print View</span>
                </Link>
              </div>

              {/* Manual PDF attachment reminder */}
              <div className="flex items-start gap-2.5 p-3 bg-[#F8F7F2] border border-[#E6E3DA] text-xs text-[#6B7280]">
                <Info className="w-4 h-4 text-[#C5A45A] shrink-0 mt-0.5" />
                <span>
                  WhatsApp click-to-chat cannot auto-attach files. Download{' '}
                  <strong className="text-[#0B0B0B]">
                    {getInvoiceFilename(order, config.brandName)}
                  </strong>{' '}
                  and attach it manually inside WhatsApp if needed.
                </span>
              </div>

              {/* Customer + Payment Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-4 bg-[#F8F7F2] border border-[#E6E3DA] space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#064E3B]">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Customer &amp; Delivery Address</span>
                  </div>
                  <div className="text-sm text-[#0B0B0B] space-y-1">
                    <p className="font-semibold">{order.customer.fullName}</p>
                    <p className="text-xs text-[#6B7280] tabular-nums">{order.customer.phone}</p>
                    {order.customer.email && (
                      <p className="text-xs text-[#6B7280]">{order.customer.email}</p>
                    )}
                    <p className="text-xs text-[#0B0B0B] pt-1 leading-relaxed">
                      {[order.customer.houseNo, order.customer.streetAddress]
                        .filter(Boolean)
                        .join(', ')}
                      <br />
                      {[order.customer.area, order.customer.city, order.customer.province]
                        .filter(Boolean)
                        .join(', ')}
                      {order.customer.postalCode ? ` — ${order.customer.postalCode}` : ''}
                    </p>
                    {order.customer.deliveryInstructions && (
                      <p className="text-xs italic text-[#6B7280] pt-1">
                        Note: {order.customer.deliveryInstructions}
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-4 bg-[#F8F7F2] border border-[#E6E3DA] space-y-3">
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#064E3B]">
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Payment &amp; Status Controls</span>
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-[#6B7280]">Method</span>
                      <span className="font-medium text-[#0B0B0B]">
                        {PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}
                      </span>
                    </div>
                    {order.paymentReference && (
                      <div className="flex justify-between">
                        <span className="text-[#6B7280]">Reference</span>
                        <span className="font-semibold text-[#064E3B] tabular-nums">
                          {order.paymentReference}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#E6E3DA]">
                    <label className="block">
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] mb-1">
                        Order Status
                      </span>
                      <select
                        value={order.orderStatus}
                        onChange={(e) => {
                          const next = e.target.value as OrderStatus;
                          onUpdateOrder(order.id, { orderStatus: next });
                          showToast(`Order ${order.orderNumber} marked ${next}.`);
                        }}
                        className="w-full px-2.5 py-2 bg-white border border-[#E6E3DA] text-xs capitalize focus:outline-none focus:border-[#064E3B]"
                      >
                        {ORDER_STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {STATUS_DISPLAY_LABELS[s] || s}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] mb-1">
                        Payment Status
                      </span>
                      <select
                        value={order.paymentStatus}
                        onChange={(e) => {
                          const next = e.target.value as PaymentStatus;
                          onUpdateOrder(order.id, { paymentStatus: next });
                          showToast(`Payment status updated.`);
                        }}
                        className="w-full px-2.5 py-2 bg-white border border-[#E6E3DA] text-xs capitalize focus:outline-none focus:border-[#064E3B]"
                      >
                        {PAYMENT_STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] mb-1">
                        Courier Partner
                      </span>
                      <select
                        value={order.courierPartner || 'manual'}
                        onChange={(e) =>
                          onUpdateOrder(order.id, { courierPartner: e.target.value })
                        }
                        className="w-full px-2.5 py-2 bg-white border border-[#E6E3DA] text-xs focus:outline-none focus:border-[#064E3B]"
                      >
                        {COURIER_PARTNERS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] mb-1">
                        Tracking #
                      </span>
                      <input
                        type="text"
                        value={order.trackingNumber || ''}
                        onChange={(e) =>
                          onUpdateOrder(order.id, { trackingNumber: e.target.value })
                        }
                        placeholder="CN / tracking ID"
                        className="w-full px-2.5 py-2 bg-white border border-[#E6E3DA] text-xs tabular-nums focus:outline-none focus:border-[#064E3B]"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Ordered Products */}
              <div>
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#064E3B] mb-3">
                  <Package className="w-3.5 h-3.5" />
                  <span>Ordered Items ({order.items.reduce((a, b) => a + b.quantity, 0)})</span>
                </div>
                <div className="border border-[#E6E3DA] divide-y divide-[#E6E3DA]">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${item.productId}-${idx}`}
                      className="p-3.5 flex items-center gap-3.5 bg-white"
                    >
                      <div className="w-14 h-18 bg-[#F8F7F2] border border-[#E6E3DA] overflow-hidden shrink-0">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#9CA3AF]">
                            <Package className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#0B0B0B] truncate">{item.name}</p>
                        <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                          SKU: {item.sku || item.productId} · Size: {item.size}
                          {item.color ? ` · Color: ${item.color}` : ''}
                        </p>
                        <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                          Qty: <strong className="text-[#0B0B0B]">{item.quantity}</strong> ×{' '}
                          {formatPKR(item.unitPrice)}
                        </p>
                      </div>
                      <div className="text-sm font-semibold text-[#064E3B] tabular-nums shrink-0">
                        {formatPKR(item.unitPrice * item.quantity)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Price Breakdown & Timeline */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#064E3B] mb-3">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Order Timeline</span>
                  </div>
                  <ol className="space-y-3 border-s border-[#E6E3DA] ps-4">
                    {timeline.map((evt, idx) => (
                      <li key={`${evt.status}-${idx}`} className="relative">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#064E3B] bg-white absolute -start-[23px] top-0.5" />
                        <p className="text-xs font-semibold text-[#0B0B0B]">
                          {STATUS_DISPLAY_LABELS[evt.status] || evt.status}
                        </p>
                        <p className="text-[11px] text-[#6B7280] tabular-nums">
                          {Number.isNaN(new Date(evt.at).getTime())
                            ? '—'
                            : new Date(evt.at).toLocaleString('en-PK')}
                        </p>
                        {evt.note && <p className="text-[11px] text-[#6B7280]">{evt.note}</p>}
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="bg-[#F8F7F2] border border-[#E6E3DA] p-4 space-y-2 text-xs self-start">
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Subtotal</span>
                    <span className="tabular-nums text-[#0B0B0B]">
                      {formatPKR(order.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Delivery Charges</span>
                    <span className="tabular-nums text-[#0B0B0B]">
                      {order.deliveryFee === 0 ? 'FREE' : formatPKR(order.deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#064E3B]">
                    <span>Discount{order.promoCode ? ` (${order.promoCode})` : ''}</span>
                    <span className="tabular-nums">
                      {order.discount > 0 ? `-${formatPKR(order.discount)}` : 'Rs. 0'}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2.5 border-t border-[#D4AF37]/50 font-serif text-lg text-[#0B0B0B]">
                    <span>Grand Total</span>
                    <span className="tabular-nums font-semibold text-[#064E3B]">
                      {formatPKR(order.total)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
