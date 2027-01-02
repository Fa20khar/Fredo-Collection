import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Printer,
  MessageCircle,
  ArrowLeft,
  Package,
  MapPin,
  CreditCard,
  Building2,
  FileDown,
  FileSpreadsheet,
  Info,
  Copy,
  Check,
  History,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { formatPKR } from '../utils/currency';
import { generateWhatsAppOrderUrl } from '../utils/whatsapp';
import { downloadOrderPdfInvoice, getInvoiceFilename } from '../utils/pdfInvoice';
import { exportSingleOrderToExcel } from '../utils/excelExport';
import { BrandLogo } from '../components/BrandLogo';

const PAYMENT_LABELS: Record<string, string> = {
  cod: 'Cash on Delivery (COD)',
  bank_transfer: 'Bank Transfer (Manual Verification)',
  jazzcash: 'JazzCash',
  easypaisa: 'Easypaisa',
};

const STATUS_LABELS: Record<string, string> = {
  prepared: 'Prepared (Not Sent)',
  whatsapp_opened: 'WhatsApp Opened (Unconfirmed)',
  pending: 'Pending Confirmation',
  confirmed: 'Confirmed',
  processing: 'Processing',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const OrderConfirmation: React.FC = () => {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const { getOrderByNumber, updateOrder, config } = useStore();
  const { showToast } = useToast();
  const [pdfBusy, setPdfBusy] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState(false);

  const order = orderNumber ? getOrderByNumber(orderNumber) : undefined;

  useEffect(() => {
    document.title = order
      ? `Order ${order.orderNumber} | ${config.brandName}`
      : `Order Confirmation | ${config.brandName}`;
    window.scrollTo(0, 0);
  }, [order, config.brandName]);

  if (!order) {
    return (
      <div className="min-h-[70vh] bg-[#F8F7F2] flex items-center justify-center px-6 py-20">
        <div className="max-w-md w-full bg-white border border-[#E6E3DA] p-8 md:p-10 text-center">
          <Package className="w-10 h-10 text-[#064E3B] mx-auto mb-5 stroke-[1.5]" />
          <h1 className="font-serif text-2xl md:text-3xl text-[#0B0B0B] mb-3">
            Order Not Found
          </h1>
          <p className="text-sm text-[#777777] leading-relaxed mb-8">
            We could not locate order{' '}
            <span className="font-medium text-[#0B0B0B] tabular-nums">
              {orderNumber || ''}
            </span>{' '}
            in this browser. If you placed an order on another device or via WhatsApp,
            please reach out to our team for an update.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/shop"
              className="fx-btn-primary fx-shimmer-sweep px-6 py-3 bg-[#064E3B] text-white text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#022C22]"
            >
              Continue Shopping
            </Link>
            <a
              href={`https://wa.me/${config.whatsappNumber.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="fx-btn-secondary fx-shimmer-sweep px-6 py-3 border border-[#064E3B] text-[#064E3B] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#064E3B]/5"
            >
              Contact Support
            </a>
          </div>
        </div>
      </div>
    );
  }

  const paymentLabel = PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod;
  const whatsappUrl = generateWhatsAppOrderUrl(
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
      paymentMethodLabel: paymentLabel,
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

  const formattedDate = new Date(order.createdAt).toLocaleString('en-PK', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (pdfBusy) return;
    setPdfBusy(true);
    try {
      const filename = await downloadOrderPdfInvoice(order, config);
      showToast(`Downloaded ${filename}`);
    } catch {
      showToast('Could not generate PDF invoice. Please use Print Invoice instead.', 'error');
    } finally {
      setPdfBusy(false);
    }
  };

  const handleExportExcel = () => {
    const { filename } = exportSingleOrderToExcel(order, config.brandName);
    showToast(`Exported ${filename}`);
  };

  const handleCopyOrderId = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopiedId(true);
      showToast(`Copied Order ID ${order.orderNumber}`);
      window.setTimeout(() => setCopiedId(false), 1800);
    } catch {
      showToast('Could not copy Order ID automatically.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F2] py-10 md:py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Top Action Bar (hidden on print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/shop"
              className="fx-arrow-slide inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-[#064E3B] hover:text-[#022C22]"
            >
              <ArrowLeft className="fx-arrow-left w-4 h-4" />
              Continue Shopping
            </Link>
            <Link
              to="/orders"
              className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.14em] uppercase text-[#6B7280] hover:text-[#064E3B]"
            >
              <History className="w-3.5 h-3.5" />
              Order History
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={pdfBusy}
              className="fx-btn-primary fx-shimmer-sweep inline-flex items-center gap-2 px-4 py-2.5 bg-[#022C22] text-white text-xs font-medium tracking-[0.12em] uppercase hover:bg-[#064E3B] disabled:opacity-60 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-[#D4AF37]" />
              {pdfBusy ? 'Generating...' : 'Download PDF Invoice'}
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="fx-btn-secondary fx-shimmer-sweep inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#E6E3DA] text-[#0B0B0B] text-xs font-medium tracking-[0.12em] uppercase hover:border-[#064E3B] cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#064E3B]" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="fx-btn-secondary fx-shimmer-sweep inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#E6E3DA] text-[#0B0B0B] text-xs font-medium tracking-[0.12em] uppercase hover:border-[#064E3B] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (order.orderStatus === 'prepared') {
                  updateOrder(order.id, { orderStatus: 'whatsapp_opened' });
                }
              }}
              className="fx-btn-primary fx-shimmer-sweep inline-flex items-center gap-2 px-4 py-2.5 bg-[#064E3B] text-white text-xs font-medium tracking-[0.12em] uppercase hover:bg-[#022C22]"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#D4AF37]" />
              Confirm on WhatsApp
            </a>
          </div>
        </div>

        {/* Manual PDF attachment reminder & localStorage honesty note */}
        <div className="no-print mb-6 p-3.5 bg-white border border-[#E6E3DA] flex items-start gap-2.5 text-xs text-[#6B7280]">
          <Info className="w-4 h-4 text-[#C5A45A] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            WhatsApp click-to-chat cannot auto-attach files. Download{' '}
            <strong className="text-[#0B0B0B]">{getInvoiceFilename(order, config.brandName)}</strong>{' '}
            and attach it manually inside WhatsApp if requested. Orders saved here are stored in this browser/device only and do not sync across devices.
          </p>
        </div>

        {/* Printable Invoice Card */}
        <div className="bg-white border border-[#E6E3DA] p-6 sm:p-10 md:p-12">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-8 border-b border-[#E6E3DA]">
            <div>
              <BrandLogo variant="light" showTagline />
              <p className="text-xs text-[#777777] mt-3">
                {config.allPhonesDisplay} · {config.email}
              </p>
              <p className="text-xs text-[#777777] mt-0.5">{config.addressSummary}</p>
            </div>
            <div className="sm:text-right">
              <div className="inline-flex items-center gap-2 text-[#064E3B] mb-2">
                <CheckCircle2 className="w-5 h-5" />
                <span className="text-xs font-semibold tracking-[0.16em] uppercase">
                  Local Reference Ready
                </span>
              </div>
              <div className="flex items-center sm:justify-end gap-2">
                <p className="font-serif text-2xl text-[#0B0B0B] tabular-nums">
                  {order.orderNumber}
                </p>
                <button
                  type="button"
                  onClick={handleCopyOrderId}
                  className="fx-btn-tactile no-print inline-flex items-center gap-1 px-2 py-1 border border-[#E6E3DA] bg-[#F8F7F2] hover:border-[#064E3B] text-[10px] font-semibold uppercase tracking-[0.1em] text-[#064E3B] cursor-pointer"
                  aria-label="Copy Order ID"
                >
                  {copiedId ? (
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
              <p className="text-xs text-[#6B7280] mt-1">{formattedDate}</p>
              <p className="text-xs text-[#064E3B] font-medium mt-1">
                Status: {STATUS_LABELS[order.orderStatus] || order.orderStatus}
              </p>
              <p className="text-[11px] text-[#6B7280] mt-1 max-w-xs sm:ml-auto">
                Not yet confirmed by our team. Send your message via WhatsApp to confirm availability and delivery.
              </p>
            </div>
          </div>

          {/* Bank Transfer Manual Verification Instructions */}
          {order.paymentMethod === 'bank_transfer' && (
            <div className="mt-8 p-5 bg-[#F8F7F2] border border-[#D4AF37]/50">
              <div className="flex items-start gap-3">
                <Building2 className="w-5 h-5 text-[#064E3B] shrink-0 mt-0.5" />
                <div className="text-sm text-[#0B0B0B] space-y-1.5">
                  <p className="font-semibold text-xs tracking-[0.14em] uppercase text-[#064E3B]">
                    Bank Transfer — Manual Verification Required
                  </p>
                  <p className="text-xs text-[#777777] leading-relaxed">
                    {config.bankDetails.instructions}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 pt-2 text-xs">
                    <p>
                      <span className="text-[#777777]">Bank:</span>{' '}
                      <span className="font-medium">{config.bankDetails.bankName}</span>
                    </p>
                    <p>
                      <span className="text-[#777777]">Title:</span>{' '}
                      <span className="font-medium">{config.bankDetails.accountTitle}</span>
                    </p>
                    <p>
                      <span className="text-[#777777]">Account #:</span>{' '}
                      <span className="font-medium tabular-nums">
                        {config.bankDetails.accountNumber}
                      </span>
                    </p>
                    <p>
                      <span className="text-[#777777]">IBAN:</span>{' '}
                      <span className="font-medium tabular-nums">{config.bankDetails.iban}</span>
                    </p>
                  </div>
                  {order.paymentReference && (
                    <p className="text-xs pt-1">
                      <span className="text-[#777777]">Submitted Reference:</span>{' '}
                      <span className="font-semibold text-[#064E3B]">
                        {order.paymentReference}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Customer & Payment Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-8 border-b border-[#E6E3DA]">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] uppercase text-[#064E3B] mb-3">
                <MapPin className="w-3.5 h-3.5" />
                Delivery Information
              </div>
              <div className="text-sm text-[#0B0B0B] space-y-1">
                <p className="font-medium">{order.customer.fullName}</p>
                <p className="text-[#777777] tabular-nums">{order.customer.phone}</p>
                {order.customer.email && (
                  <p className="text-[#777777]">{order.customer.email}</p>
                )}
                <p className="text-[#777777] pt-1">
                  {[order.customer.houseNo, order.customer.streetAddress]
                    .filter(Boolean)
                    .join(', ')}
                </p>
                <p className="text-[#777777]">
                  {[order.customer.area, order.customer.city, order.customer.province]
                    .filter(Boolean)
                    .join(', ')}
                  {order.customer.postalCode ? ` — ${order.customer.postalCode}` : ''}
                </p>
                <p className="text-[#777777]">Pakistan</p>
                {order.customer.deliveryInstructions && (
                  <p className="text-xs text-[#777777] italic pt-2">
                    Note: {order.customer.deliveryInstructions}
                  </p>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] uppercase text-[#064E3B] mb-3">
                <CreditCard className="w-3.5 h-3.5" />
                Payment &amp; Dispatch
              </div>
              <div className="text-sm text-[#0B0B0B] space-y-1.5">
                <p>
                  <span className="text-[#777777]">Method:</span>{' '}
                  <span className="font-medium">{paymentLabel}</span>
                </p>
                <p>
                  <span className="text-[#777777]">Payment Status:</span>{' '}
                  <span className="font-medium capitalize">
                    {order.paymentStatus.replace('_', ' ')}
                  </span>
                </p>
                <p>
                  <span className="text-[#777777]">Est. Delivery:</span>{' '}
                  <span className="font-medium">{config.deliveryEstimatedDays}</span>
                </p>
                {order.trackingNumber && (
                  <p>
                    <span className="text-[#777777]">Tracking #:</span>{' '}
                    <span className="font-medium tabular-nums">{order.trackingNumber}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="py-8 border-b border-[#E6E3DA] overflow-x-auto">
            <h2 className="text-xs font-semibold tracking-[0.16em] uppercase text-[#064E3B] mb-4">
              Order Items
            </h2>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E3DA] text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777]">
                  <th className="py-3 pr-4">Item</th>
                  <th className="py-3 px-4">Variant</th>
                  <th className="py-3 px-4 text-center">Qty</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 pl-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E3DA]/70 text-sm">
                {order.items.map((item, idx) => (
                  <tr key={`${item.productId}-${idx}`}>
                    <td className="py-4 pr-4">
                      <div className="font-medium text-[#0B0B0B]">{item.name}</div>
                      {item.sku && (
                        <div className="text-xs text-[#777777] mt-0.5 tabular-nums">
                          SKU: {item.sku}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-4 text-xs text-[#777777]">
                      {item.size}
                      {item.color ? ` · ${item.color}` : ''}
                    </td>
                    <td className="py-4 px-4 text-center tabular-nums">{item.quantity}</td>
                    <td className="py-4 px-4 text-right tabular-nums text-[#777777]">
                      {formatPKR(item.unitPrice)}
                    </td>
                    <td className="py-4 pl-4 text-right tabular-nums font-medium text-[#0B0B0B]">
                      {formatPKR(item.unitPrice * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="pt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="text-xs text-[#777777] max-w-sm leading-relaxed">
              Thank you for shopping with {config.brandName}. Keep your order number{' '}
              <span className="text-[#0B0B0B] font-medium tabular-nums">
                {order.orderNumber}
              </span>{' '}
              handy when contacting our team for dispatch updates.
            </div>
            <div className="w-full sm:w-72 space-y-2.5 text-sm">
              <div className="flex justify-between text-[#777777]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#0B0B0B]">
                  {formatPKR(order.subtotal)}
                </span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-[#064E3B]">
                  <span>
                    Discount{order.promoCode ? ` (${order.promoCode})` : ''}
                  </span>
                  <span className="tabular-nums">-{formatPKR(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#777777]">
                <span>Delivery</span>
                <span className="tabular-nums text-[#0B0B0B]">
                  {order.deliveryFee === 0 ? 'FREE' : formatPKR(order.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E6E3DA] font-serif text-lg text-[#0B0B0B]">
                <span>Grand Total</span>
                <span className="tabular-nums font-semibold text-[#064E3B]">
                  {formatPKR(order.total)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
