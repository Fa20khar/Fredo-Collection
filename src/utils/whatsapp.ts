import { storeConfig } from '../data/config';
import { formatPKR } from './currency';

export interface WhatsAppOrderItem {
  productId?: string;
  name: string;
  size: string;
  color?: string;
  quantity: number;
  unitPrice: number;
}

export interface WhatsAppOrderDetails {
  orderNumber?: string;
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
  items: WhatsAppOrderItem[];
  subtotal: number;
  deliveryFee: number | null; // null means confirm on WhatsApp
  total: number | null; // null when delivery fee needs confirmation
}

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

/**
 * Builds the formatted plain-text WhatsApp order message from live cart and customer data.
 */
export function buildWhatsAppOrderMessage(details: WhatsAppOrderDetails): string {
  const lines: string[] = [];

  lines.push(`Hello FAVRIXA! I would like to place an order.`);
  if (details.orderNumber) {
    lines.push(`Local Reference: ${details.orderNumber}`);
  }
  lines.push(``);
  lines.push(`CUSTOMER DETAILS`);
  lines.push(``);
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
  lines.push(`Delivery Address: ${fullAddr}`);
  if (details.postalCode) {
    lines.push(`Postal Code: ${details.postalCode}`);
  }

  lines.push(``);
  lines.push(`ORDER DETAILS`);
  lines.push(``);

  details.items.forEach((item, index) => {
    const itemSubtotal = item.unitPrice * item.quantity;
    lines.push(`${index + 1}. Product: ${item.name}`);
    if (item.productId) {
      lines.push(`   Product ID: ${item.productId}`);
    }
    lines.push(`   Size: ${item.size || 'Standard'}`);
    if (item.color) {
      lines.push(`   Color: ${item.color}`);
    }
    lines.push(`   Quantity: ${item.quantity}`);
    lines.push(`   Unit Price: ${formatPKR(item.unitPrice)}`);
    lines.push(`   Subtotal: ${formatPKR(itemSubtotal)}`);
    if (index < details.items.length - 1) {
      lines.push(``);
    }
  });

  lines.push(``);
  lines.push(`PAYMENT METHOD: ${details.paymentMethodLabel || 'Cash on Delivery'}`);
  if (details.paymentReference && details.paymentReference.trim()) {
    lines.push(`Transaction Ref: ${details.paymentReference.trim()}`);
  }
  lines.push(``);
  lines.push(`Subtotal: ${formatPKR(details.subtotal)}`);
  if (details.discount && details.discount > 0) {
    lines.push(
      `Discount${details.promoCode ? ` (${details.promoCode})` : ''}: -${formatPKR(details.discount)}`
    );
  }
  if (details.deliveryFee === null) {
    lines.push(`Delivery Charges: To be confirmed on WhatsApp`);
    lines.push(`TOTAL: To be confirmed on WhatsApp (Subtotal: ${formatPKR(details.subtotal - (details.discount || 0))})`);
  } else {
    lines.push(
      `Delivery Charges: ${details.deliveryFee === 0 ? 'FREE' : formatPKR(details.deliveryFee)}`
    );
    const computedTotal =
      details.total !== null
        ? details.total
        : Math.max(0, details.subtotal - (details.discount || 0)) + details.deliveryFee;
    lines.push(`TOTAL: ${formatPKR(computedTotal)}`);
  }

  if (details.notes && details.notes.trim()) {
    lines.push(``);
    lines.push(`Additional Instructions: ${details.notes.trim()}`);
  }

  lines.push(``);
  lines.push(`Please confirm product availability and my order.`);
  lines.push(``);
  lines.push(`Thank you!`);
  lines.push(`FAVRIXA — WEAR YOUR ELEGANCE.`);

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
  productId?: string
): string {
  const targetNumber = sanitizeWaNumber(whatsappNumber);
  const lines: string[] = [
    `Hello FAVRIXA!`,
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
  whatsappNumber?: string
): string {
  const targetNumber = sanitizeWaNumber(whatsappNumber);
  const msg = customMessage || `Hello FAVRIXA! I would like assistance with your collection.`;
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
