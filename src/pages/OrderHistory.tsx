import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  FileDown,
  FileSpreadsheet,
  MessageCircle,
  Eye,
  Copy,
  Info,
  ShoppingBag,
  Download,
} from 'lucide-react';
import { useStore, Order } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { formatPKR } from '../utils/currency';
import { generateWhatsAppOrderUrl, openWhatsAppSafely } from '../utils/whatsapp';
import { downloadOrderPdfInvoice } from '../utils/pdfInvoice';
import { exportOrdersToCsv } from '../utils/csvExport';
import { exportOrdersToExcel } from '../utils/excelExport';
import { OrderDetailsModal } from '../components/admin/OrderDetailsModal';
import { HoldToConfirm } from '../components/motion/MotionPrimitives';

const PAYMENT_LABELS: Record<string, string> = {
  cod: 'Cash on Delivery',
  bank_transfer: 'Bank Transfer',
  jazzcash: 'JazzCash',
  easypaisa: 'Easypaisa',
};

const STATUS_LABELS: Record<string, string> = {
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

const ACTIVE_ORDER_KEY = 'favrixa_active_prepared_order_v1';

export const OrderHistory: React.FC = () => {
  const { orders, updateOrder, clearOrders, config } = useStore();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [viewingOrderId, setViewingOrderId] = useState<string | null>(null);
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);

  useEffect(() => {
    document.title = `Local Order History | ${config.brandName}`;
  }, [config.brandName]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q) ||
        o.customer.city.toLowerCase().includes(q)
    );
  }, [orders, search]);

  const viewingOrder = useMemo(
    () => (viewingOrderId ? orders.find((o) => o.id === viewingOrderId) || null : null),
    [orders, viewingOrderId]
  );

  const handleCopyId = async (orderNumber: string) => {
    try {
      await navigator.clipboard.writeText(orderNumber);
      showToast(`Copied Order ID: ${orderNumber}`);
    } catch {
      showToast('Could not copy automatically.', 'error');
    }
  };

  const handleDownloadPdf = async (order: Order) => {
    if (pdfBusyId) return;
    setPdfBusyId(order.id);
    try {
      const filename = await downloadOrderPdfInvoice(order, config);
      showToast(`Downloaded ${filename}`);
    } catch {
      showToast('Could not generate PDF summary.', 'error');
    } finally {
      setPdfBusyId(null);
    }
  };

  const handleOpenWhatsApp = (order: Order) => {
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
    if (order.orderStatus === 'prepared') {
      updateOrder(order.id, { orderStatus: 'whatsapp_opened' });
    }
    if (opened) {
      showToast(`WhatsApp opened for ${order.orderNumber}. Please press Send manually.`, 'info');
    } else {
      showToast('Popup blocked — allow popups to open WhatsApp.', 'error');
    }
  };

  const handleExportCsv = () => {
    const { count, filename } = exportOrdersToCsv(filteredOrders, config.brandName);
    if (count === 0) {
      showToast('No orders available to export.', 'info');
      return;
    }
    showToast(`Exported ${count} order(s) to ${filename}`);
  };

  const handleExportExcel = () => {
    const { count, filename } = exportOrdersToExcel(filteredOrders, {
      brandName: config.brandName,
    });
    if (count === 0) {
      showToast('No orders available to export.', 'info');
      return;
    }
    showToast(`Exported ${count} order(s) to ${filename}`);
  };

  const handleClearHistory = () => {
    clearOrders();
    try {
      localStorage.removeItem(ACTIVE_ORDER_KEY);
    } catch {
      // ignore
    }
    showToast('Local order history cleared.', 'info');
  };

  return (
    <div className="min-h-screen bg-[#F8F7F2] py-10 sm:py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E6E3DA]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C5A45A]">
              Saved In This Browser
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#0B0B0B] mt-1">
              Local Order History
            </h1>
          </div>
          <Link
            to="/shop"
            className="text-xs font-semibold uppercase tracking-[0.14em] text-[#064E3B] hover:text-[#C5A45A] whitespace-nowrap"
          >
            Continue Shopping
          </Link>
        </div>

        {/* Clear localStorage Limitations Notice */}
        <div className="p-4 bg-white border border-[#E6E3DA] flex items-start gap-2.5 text-xs text-[#6B7280] leading-relaxed">
          <Info className="w-4 h-4 text-[#C5A45A] shrink-0 mt-0.5" />
          <div>
            <strong className="text-[#0B0B0B]">Important:</strong> Orders shown here are stored only in this browser&apos;s{' '}
            <code className="text-[11px] text-[#064E3B]">localStorage</code> on this device. They are not saved in a cloud database, do not sync across devices, and clearing browser data will remove them. Use{' '}
            <strong className="text-[#0B0B0B]">Export CSV</strong> or{' '}
            <strong className="text-[#0B0B0B]">Export Excel</strong> to back up your records.
          </div>
        </div>

        {/* Search & Export Toolbar */}
        <div className="bg-white border border-[#E6E3DA] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#777777] absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Order ID, name, phone, or city..."
              aria-label="Search local orders"
              className="w-full ps-9 pe-4 py-2.5 bg-[#F8F7F2] border border-[#E6E3DA] text-xs focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredOrders.length === 0}
              className="fx-btn-primary fx-shimmer-sweep inline-flex items-center gap-2 px-4 py-2.5 bg-[#064E3B] hover:bg-[#022C22] disabled:opacity-45 text-white text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Export CSV ({filteredOrders.length})</span>
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={filteredOrders.length === 0}
              className="fx-btn-secondary fx-shimmer-sweep inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#064E3B] text-[#064E3B] hover:bg-[#F8F7F2] disabled:opacity-45 text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>
            {orders.length > 0 && (
              <HoldToConfirm
                onConfirm={handleClearHistory}
                label="Clear History"
                holdingLabel="Keep holding..."
                confirmedLabel="Cleared"
                variant="subtle"
                helperText="Hold to clear browser orders"
              />
            )}
          </div>
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <div className="bg-white border border-[#E6E3DA] p-12 text-center">
            <ShoppingBag className="w-10 h-10 text-[#777777] mx-auto mb-3 stroke-[1.4]" />
            <h2 className="font-serif text-2xl text-[#0B0B0B]">
              {orders.length === 0 ? 'No Local Orders Yet' : 'No Matching Orders'}
            </h2>
            <p className="text-sm text-[#6B7280] mt-2 max-w-md mx-auto">
              {orders.length === 0
                ? 'Orders prepared at checkout in this browser will appear here so you can copy the Order ID, download the PDF summary, reopen WhatsApp, or export to CSV.'
                : 'Try searching with a different Order ID, customer name, or city.'}
            </p>
            <Link
              to="/shop"
              className="fx-btn-primary fx-shimmer-sweep inline-block mt-6 px-6 py-3 bg-[#064E3B] text-white text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#022C22]"
            >
              Browse Collection
            </Link>
          </div>
        ) : (
          <div className="bg-white border border-[#E6E3DA] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-[#E6E3DA] bg-[#F8F7F2] text-[10px] font-semibold tracking-[0.14em] uppercase text-[#777777]">
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E3DA] text-xs">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#F8F7F2]/60 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[#064E3B] tabular-nums">
                          {order.orderNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyId(order.orderNumber)}
                          aria-label={`Copy Order ID ${order.orderNumber}`}
                          className="fx-btn-tactile p-1 text-[#6B7280] hover:text-[#064E3B] cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="text-[10px] text-[#777777]">
                        {order.items.reduce((a, b) => a + b.quantity, 0)} item(s) ·{' '}
                        {PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#0B0B0B]">{order.customer.fullName}</div>
                      <div className="text-[11px] text-[#6B7280] tabular-nums">
                        {order.customer.phone} · {order.customer.city}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#6B7280] whitespace-nowrap tabular-nums">
                      {new Date(order.createdAt).toLocaleDateString('en-PK', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] bg-[#F8F7F2] border border-[#E6E3DA] text-[#064E3B]">
                        {STATUS_LABELS[order.orderStatus] || order.orderStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-[#064E3B] tabular-nums whitespace-nowrap">
                      {formatPKR(order.total)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingOrderId(order.id)}
                          title="View Details"
                          aria-label={`View ${order.orderNumber}`}
                          className="fx-btn-tactile p-2 border border-[#E6E3DA] bg-white hover:border-[#064E3B] text-[#064E3B] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(order)}
                          disabled={pdfBusyId === order.id}
                          title="Download PDF"
                          aria-label={`Download PDF ${order.orderNumber}`}
                          className="fx-btn-tactile p-2 border border-[#E6E3DA] bg-white hover:border-[#064E3B] disabled:opacity-50 text-[#0B0B0B] cursor-pointer"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenWhatsApp(order)}
                          title="Open WhatsApp"
                          aria-label={`Open WhatsApp ${order.orderNumber}`}
                          className="fx-btn-tactile p-2 border border-[#E6E3DA] bg-white hover:border-[#064E3B] text-[#064E3B] cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <OrderDetailsModal
          order={viewingOrder}
          config={config}
          onClose={() => setViewingOrderId(null)}
          onUpdateOrder={updateOrder}
        />
      </div>
    </div>
  );
};
