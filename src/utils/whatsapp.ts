import { storeConfig } from '../data/config';
import { formatPKR, roundPKR } from './currency';

export interface WhatsAppOrderItem {
  productId?: string;
  name: string;
  size: string;
  color?: string;
  quantity: number;
  unitPrice: number;
}

export interface WhatsAppOrderDetails {
  brandName?: string;
  orderNumber?: string;
  orderDate?: string;
  orderStatus?: string;
  customerName: string;
  customerPhone: string;
  province?: string;
  city: string;
  area?: string;
  address: string;
  houseNo?: string;
  postalCode?: string;
  paymentMethodLabel?: string;
  paymentReference?: string;
  promoCode?: string;
  discount?: number;
  notes?: string;
  includePdfReminder?: boolean;
  items: WhatsAppOrderItem[];
  subtotal: number;
  deliveryFee: number | null; // null means confirm on WhatsApp
  total: number | null; // null when delivery fee needs confirmation
}

/**
 * Architectural contract for future server-side WhatsApp Business Cloud API
 * webhook integration. Do not invoke from client code without a backend proxy.
 */
export interface WhatsAppCloudOrderPayload {
  orderId: string;
  recipientWaId: string;
  templateName: string;
  messageBody: string;
  invoiceFilename?: string;
}

const DIVIDER = '━━━━━━━━━━━━━━━━━━';

/**
 * Cleans a configured WhatsApp number to international digits-only format for wa.me links.
 * Converts local Pakistani 03XXXXXXXXX numbers to 923XXXXXXXXX automatically.
 */
export function sanitizeWaNumber(num?: string): string {
  const fallback = storeConfig.whatsappNumber.replace(/\D/g, '');
  let cleaned = (num || fallback).replace(/\D/g, '');
  if (cleaned.startsWith('03') && cleaned.length === 11) {
    cleaned = `92${cleaned.slice(1)}`;
  }
  return cleaned || fallback;
}

function formatReadableOrderDate(raw?: string): string {
  const d = raw ? new Date(raw) : new Date();
  if (Number.isNaN(d.getTime())) return raw || new Date().toLocaleDateString('en-PK');
  return d.toLocaleString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function capitalizeStatus(status?: string): string {
  if (!status) return 'Prepared';
  const mapped: Record<string, string> = {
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
  return mapped[status] || status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ');
}

/**
 * Builds the structured plain-text WhatsApp order message from live checkout/order data.
 * Note: wa.me click-to-chat cannot auto-attach PDFs; customers attach downloaded invoices manually.
 */
export function buildWhatsAppOrderMessage(details: WhatsAppOrderDetails): string {
  const brand = (details.brandName || storeConfig.brandName || 'FAVRIXA').toUpperCase();
  const lines: string[] = [];

  lines.push(`🛍️ ${brand} – NEW ORDER`);
  lines.push('');
  lines.push(DIVIDER);
  lines.push('');
  lines.push('📋 ORDER INFORMATION');
  lines.push('');
  lines.push(`Order ID: ${details.orderNumber || 'Pending Assignment'}`);
  lines.push(`Order Date: ${formatReadableOrderDate(details.orderDate)}`);
  lines.push(`Order Status: ${capitalizeStatus(details.orderStatus || 'pending')}`);
  lines.push('');
  lines.push(DIVIDER);
  lines.push('');
  lines.push('👤 CUSTOMER INFORMATION');
  lines.push('');
  lines.push(`Name: ${details.customerName}`);
  lines.push(`Phone: ${details.customerPhone}`);
  if (details.province) {
    lines.push(`Province: ${details.province}`);
  }
  lines.push(`City: ${details.city}`);
  if (details.area) {
    lines.push(`Area: ${details.area}`);
  }
  const fullAddr = [details.houseNo, details.address].filter(Boolean).join(', ');
  lines.push('');
  lines.push('Delivery Address:');
  lines.push(fullAddr || 'Not provided');
  if (details.postalCode) {
    lines.push(`Postal Code: ${details.postalCode}`);
  }
  lines.push('');
  lines.push(DIVIDER);
  lines.push('');
  lines.push('📦 PRODUCT DETAILS');
  lines.push('');

  details.items.forEach((item, index) => {
    const itemSubtotal = roundPKR(item.unitPrice * item.quantity);
    lines.push(`Product ${index + 1}:`);
    lines.push(`Product: ${item.name}`);
    if (item.productId) {
      lines.push(`Product ID: ${item.productId}`);
    }
    lines.push(`Size: ${item.size || 'Standard'}`);
    if (item.color) {
      lines.push(`Color: ${item.color}`);
    }
    lines.push(`Quantity: ${item.quantity}`);
    lines.push(`Unit Price: ${formatPKR(roundPKR(item.unitPrice))}`);
    lines.push(`Subtotal: ${formatPKR(itemSubtotal)}`);
    if (index < details.items.length - 1) {
      lines.push('');
    }
  });

  lines.push('');
  lines.push(DIVIDER);
  lines.push('');
  lines.push('💰 PAYMENT SUMMARY');
  lines.push('');
  const subtotalRounded = roundPKR(details.subtotal);
  lines.push(`Subtotal: ${formatPKR(subtotalRounded)}`);
  if (details.deliveryFee === null) {
    lines.push('Delivery Charges: To be confirmed on WhatsApp');
  } else {
    const feeRounded = roundPKR(details.deliveryFee);
    lines.push(
      `Delivery Charges: ${feeRounded === 0 ? 'Rs. 0 (FREE)' : formatPKR(feeRounded)}`
    );
  }
  const discountVal = roundPKR(details.discount || 0);
  lines.push(
    `Discount: ${
      discountVal > 0
        ? `-${formatPKR(discountVal)}${details.promoCode ? ` (${details.promoCode})` : ''}`
        : 'Rs. 0'
    }`
  );
  if (details.deliveryFee === null) {
    lines.push(
      `Grand Total: To be confirmed (Items: ${formatPKR(Math.max(0, subtotalRounded - discountVal))})`
    );
  } else {
    const computedTotal =
      details.total !== null
        ? roundPKR(details.total)
        : Math.max(0, subtotalRounded - discountVal) + roundPKR(details.deliveryFee);
    lines.push(`Grand Total: ${formatPKR(computedTotal)}`);
  }
  lines.push('');
  lines.push(`Payment Method: ${details.paymentMethodLabel || 'Cash on Delivery (COD)'}`);
  if (details.paymentReference && details.paymentReference.trim()) {
    lines.push(`Transaction Ref: ${details.paymentReference.trim()}`);
  }

  if (details.notes && details.notes.trim()) {
    lines.push('');
    lines.push(`Delivery Note: ${details.notes.trim()}`);
  }

  if (details.includePdfReminder && details.orderNumber) {
    const safeBrand = brand.replace(/[^A-Za-z0-9]/g, '').toUpperCase() || 'FAVRIXA';
    const safeOrder = details.orderNumber.replace(/[^A-Za-z0-9-]/g, '');
    lines.push('');
    lines.push(`Invoice File: ${safeBrand}-ORDER-${safeOrder}.pdf (attach manually if requested)`);
  }

  lines.push('');
  lines.push(DIVIDER);
  lines.push('');
  lines.push(`Thank you for shopping with ${brand}!`);

  return lines.join('\n');
}

/**
 * Generate official WhatsApp click-to-chat URL for an order.
 * Supports admin-configured WhatsApp Business number.
 */
export function generateWhatsAppOrderUrl(
  details: WhatsAppOrderDetails,
  whatsappNumber?: string
): string {
  const targetNumber = sanitizeWaNumber(whatsappNumber);
  const message = buildWhatsAppOrderMessage(details);
  return `https://wa.me/${targetNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * Generate direct inquiry WhatsApp URL for a specific product.
 */
export function generateProductInquiryUrl(
  productName: string,
  price: number,
  selectedSize?: string,
  selectedColor?: string,
  whatsappNumber?: string,
  productId?: string,
  brandName?: string
): string {
  const targetNumber = sanitizeWaNumber(whatsappNumber);
  const brand = brandName || storeConfig.brandName || 'FAVRIXA';
  const lines: string[] = [
    `Hello ${brand}!`,
    `I would like to inquire about this item:`,
    `Product: ${productName}`,
  ];

  if (productId) lines.push(`Product ID: ${productId}`);
  lines.push(`Price: ${formatPKR(price)}`);
  if (selectedSize) lines.push(`Size: ${selectedSize}`);
  if (selectedColor) lines.push(`Color: ${selectedColor}`);

  lines.push(``);
  lines.push(`Please share availability and delivery details. Thank you!`);

  return `https://wa.me/${targetNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
}

/**
 * Generate direct customer support WhatsApp URL.
 */
export function generateSupportWhatsAppUrl(
  customMessage?: string,
  whatsappNumber?: string,
  brandName?: string
): string {
  const targetNumber = sanitizeWaNumber(whatsappNumber);
  const brand = brandName || storeConfig.brandName || 'FAVRIXA';
  const msg = customMessage || `Hello ${brand}! I would like assistance with your collection.`;
  return `https://wa.me/${targetNumber}?text=${encodeURIComponent(msg)}`;
}

/**
 * Opens a wa.me link in a new tab safely and detects popup blockers.
 */
export function openWhatsAppSafely(url: string): { opened: boolean } {
  try {
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win || win.closed || typeof win.closed === 'undefined') {
      return { opened: false };
    }
    return { opened: true };
  } catch {
    return { opened: false };
  }
}
