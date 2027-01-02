import * as XLSX from 'xlsx';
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

const HEADERS = [
  'Order ID',
  'Order Date',
  'Customer Name',
  'Phone',
  'Province',
  'City',
  'Delivery Address',
  'Product Name',
  'Product SKU',
  'Size',
  'Color',
  'Quantity',
  'Unit Price',
  'Subtotal',
  'Delivery Charges',
  'Discount',
  'Grand Total',
  'Payment Method',
  'Order Status',
];

const COL_WIDTHS = [
  { wch: 17 }, // A: Order ID
  { wch: 20 }, // B: Order Date
  { wch: 22 }, // C: Customer Name
  { wch: 16 }, // D: Phone
  { wch: 18 }, // E: Province
  { wch: 15 }, // F: City
  { wch: 36 }, // G: Delivery Address
  { wch: 28 }, // H: Product Name
  { wch: 14 }, // I: Product SKU
  { wch: 12 }, // J: Size
  { wch: 14 }, // K: Color
  { wch: 10 }, // L: Quantity
  { wch: 14 }, // M: Unit Price
  { wch: 14 }, // N: Subtotal
  { wch: 16 }, // O: Delivery Charges
  { wch: 13 }, // P: Discount
  { wch: 15 }, // Q: Grand Total
  { wch: 18 }, // R: Payment Method
  { wch: 14 }, // S: Order Status
];

export interface ExcelExportOptions {
  brandName?: string;
  filename?: string;
  sheetName?: string;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  status?: string; // 'all' or OrderStatus
}

function safeExcelText(value: string | undefined | null): string {
  if (value === null || value === undefined) return '';
  const text = String(value).replace(/\r\n|\r|\n/g, ' ');
  return /^[=+\-@\t]/.test(text) ? `'${text}` : text;
}

function buildRowsForOrders(orders: Order[]): Array<Array<string | number>> {
  const rows: Array<Array<string | number>> = [HEADERS];

  for (const order of orders) {
    const parsedDate = new Date(order.createdAt);
    const orderDate = Number.isNaN(parsedDate.getTime())
      ? safeExcelText(order.createdAt || '—')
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
      order.customer.postalCode,
    ]
      .filter(Boolean)
      .join(', ');
    const paymentLabel = PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod;
    const statusLabel = STATUS_LABELS[order.orderStatus] || order.orderStatus;

    if (!order.items.length) {
      rows.push([
        safeExcelText(order.orderNumber),
        orderDate,
        safeExcelText(order.customer.fullName),
        safeExcelText(order.customer.phone),
        safeExcelText(order.customer.province),
        safeExcelText(order.customer.city),
        safeExcelText(fullAddress),
        '—',
        '—',
        '—',
        '—',
        0,
        0,
        order.subtotal,
        order.deliveryFee,
        order.discount,
        order.total,
        safeExcelText(paymentLabel),
        safeExcelText(statusLabel),
      ]);
      continue;
    }

    order.items.forEach((item, idx) => {
      const lineSubtotal = Math.round(item.unitPrice * item.quantity);
      const isFirstLine = idx === 0;
      rows.push([
        safeExcelText(order.orderNumber),
        orderDate,
        safeExcelText(order.customer.fullName),
        safeExcelText(order.customer.phone),
        safeExcelText(order.customer.province),
        safeExcelText(order.customer.city),
        safeExcelText(fullAddress),
        safeExcelText(item.name),
        safeExcelText(item.sku || item.productId),
        safeExcelText(item.size || 'Standard'),
        safeExcelText(item.color || '—'),
        item.quantity,
        item.unitPrice,
        lineSubtotal,
        // Keep order-level fees/discounts/grand total on the first line so SUM() stays accurate
        isFirstLine ? order.deliveryFee : 0,
        isFirstLine ? order.discount : 0,
        isFirstLine ? order.total : 0,
        safeExcelText(paymentLabel),
        safeExcelText(statusLabel),
      ]);
    });
  }

  return rows;
}

export function filterOrdersForExport(orders: Order[], options?: ExcelExportOptions): Order[] {
  const startMs = options?.startDate ? new Date(`${options.startDate}T00:00:00`).getTime() : null;
  const endMs = options?.endDate ? new Date(`${options.endDate}T23:59:59.999`).getTime() : null;
  const statusFilter = options?.status && options.status !== 'all' ? options.status : null;

  return orders.filter((order) => {
    if (statusFilter && order.orderStatus !== statusFilter) return false;
    const t = new Date(order.createdAt).getTime();
    if (Number.isNaN(t)) return startMs === null && endMs === null;
    if (startMs !== null && Number.isFinite(startMs) && t < startMs) return false;
    if (endMs !== null && Number.isFinite(endMs) && t > endMs) return false;
    return true;
  });
}

function writeStyledWorkbook(
  rows: Array<Array<string | number>>,
  sheetName: string,
  filename: string
) {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = COL_WIDTHS;

  // Apply bold heading flags & PKR currency number format on monetary columns M..Q (idx 12..16)
  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:S1');
  for (let c = range.s.c; c <= range.e.c; c++) {
    const headerAddr = XLSX.utils.encode_cell({ r: 0, c });
    if (ws[headerAddr]) {
      ws[headerAddr].s = {
        font: { bold: true, color: { rgb: 'FFFFFF' } },
        fill: { fgColor: { rgb: '064E3B' } },
        alignment: { horizontal: 'center', vertical: 'center' },
      };
    }
  }

  // Format currency columns (Unit Price, Subtotal, Delivery Charges, Discount, Grand Total)
  for (let r = 1; r <= range.e.r; r++) {
    for (const colIdx of [12, 13, 14, 15, 16]) {
      const addr = XLSX.utils.encode_cell({ r, c: colIdx });
      if (ws[addr] && typeof ws[addr].v === 'number') {
        ws[addr].z = '"Rs. "#,##0';
      }
    }
    // Quantity integer format
    const qtyAddr = XLSX.utils.encode_cell({ r, c: 11 });
    if (ws[qtyAddr] && typeof ws[qtyAddr].v === 'number') {
      ws[qtyAddr].z = '#,##0';
    }
  }

  // Enable Excel AutoFilter across all columns A..S
  ws['!autofilter'] = { ref: XLSX.utils.encode_range(range) };
  ws['!freeze'] = { xSplit: 0, ySplit: 1 };

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename);
}

/**
 * Exports multiple orders (optionally filtered by date range / status) to an .xlsx workbook.
 * Returns the number of exported orders and filename.
 */
export function exportOrdersToExcel(
  orders: Order[],
  options: ExcelExportOptions = {}
): { count: number; filename: string } {
  const filtered = filterOrdersForExport(orders, options);
  const brand = (options.brandName || 'FAVRIXA').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = options.filename || `${brand}-ORDERS-${stamp}.xlsx`;

  if (filtered.length === 0) {
    return { count: 0, filename };
  }

  const rows = buildRowsForOrders(filtered);

  // Add Totals Summary row at bottom
  const totalQty = filtered.reduce(
    (sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0),
    0
  );
  const totalItemsSubtotal = filtered.reduce((sum, o) => sum + o.subtotal, 0);
  const totalDelivery = filtered.reduce((sum, o) => sum + o.deliveryFee, 0);
  const totalDiscount = filtered.reduce((sum, o) => sum + o.discount, 0);
  const grandTotal = filtered.reduce((sum, o) => sum + o.total, 0);

  rows.push([
    'TOTAL',
    `${filtered.length} Order(s)`,
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    totalQty,
    '',
    totalItemsSubtotal,
    totalDelivery,
    totalDiscount,
    grandTotal,
    '',
    '',
  ]);

  writeStyledWorkbook(rows, options.sheetName || 'Orders', filename);
  return { count: filtered.length, filename };
}

/**
 * Exports a single order to its own .xlsx workbook.
 */
export function exportSingleOrderToExcel(
  order: Order,
  brandName = 'FAVRIXA'
): { count: number; filename: string } {
  const brand = brandName.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const safeOrder = order.orderNumber.replace(/[^A-Za-z0-9-]/g, '');
  const filename = `${brand}-ORDER-${safeOrder}.xlsx`;
  return exportOrdersToExcel([order], {
    brandName: brand,
    filename,
    sheetName: safeOrder,
  });
}
