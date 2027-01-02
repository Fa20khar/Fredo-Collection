import { Order } from '../context/StoreContext';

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

export const CSV_HEADERS = [
  'Order ID',
  'Order Date',
  'Customer Name',
  'Phone',
  'City',
  'Address',
  'Product Name',
  'Size',
  'Color',
  'Quantity',
  'Unit Price',
  'Item Subtotal',
  'Delivery Charges',
  'Grand Total',
  'Payment Method',
  'Order Status',
];

/**
 * Escapes a single CSV field per RFC 4180 and neutralizes Excel formula injection
 * when a text field begins with =, +, -, or @.
 */
export function escapeCsvCell(value: string | number | undefined | null): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '0';
  }
  let text = String(value).replace(/\r\n|\r|\n/g, ' ');
  if (/^[=+\-@\t]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Builds Excel-compatible CSV content (one row per product item, retaining the same Order ID).
 */
export function buildOrdersCsv(orders: Order[]): string {
  const lines: string[] = [CSV_HEADERS.map(escapeCsvCell).join(',')];

  for (const order of orders) {
    const parsedDate = new Date(order.createdAt);
    const orderDate = Number.isNaN(parsedDate.getTime())
      ? order.createdAt || '—'
      : parsedDate.toLocaleString('en-PK', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
    const fullAddress = [
      order.customer.houseNo,
      order.customer.streetAddress,
      order.customer.area,
      order.customer.province,
      order.customer.postalCode,
    ]
      .filter(Boolean)
      .join(', ');
    const paymentLabel = PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod;
    const statusLabel = STATUS_LABELS[order.orderStatus] || order.orderStatus;

    if (!order.items || order.items.length === 0) {
      lines.push(
        [
          order.orderNumber,
          orderDate,
          order.customer.fullName,
          order.customer.phone,
          order.customer.city,
          fullAddress,
          '—',
          '—',
          '—',
          0,
          0,
          order.subtotal,
          order.deliveryFee,
          order.total,
          paymentLabel,
          statusLabel,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
      continue;
    }

    order.items.forEach((item, idx) => {
      const itemSubtotal = Math.round(item.unitPrice * item.quantity);
      const isFirst = idx === 0;
      lines.push(
        [
          order.orderNumber,
          orderDate,
          order.customer.fullName,
          order.customer.phone,
          order.customer.city,
          fullAddress,
          item.name,
          item.size || 'Standard',
          item.color || '—',
          item.quantity,
          item.unitPrice,
          itemSubtotal,
          // Keep order-level delivery & grand total on first product line so spreadsheet SUM() stays exact
          isFirst ? order.deliveryFee : 0,
          isFirst ? order.total : 0,
          paymentLabel,
          statusLabel,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    });
  }

  // Prepend UTF-8 BOM so Microsoft Excel opens Unicode/Urdu characters cleanly
  return `\uFEFF${lines.join('\r\n')}`;
}

/**
 * Triggers a browser download of orders as an Excel-compatible .csv file.
 */
export function exportOrdersToCsv(
  orders: Order[],
  brandName = 'FAVRIXA'
): { count: number; filename: string } {
  const safeBrand = brandName.replace(/[^A-Za-z0-9]/g, '').toUpperCase() || 'FAVRIXA';
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `${safeBrand}-ORDERS-${stamp}.csv`;

  if (orders.length === 0) {
    return { count: 0, filename };
  }

  const csvContent = buildOrdersCsv(orders);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { count: orders.length, filename };
}
