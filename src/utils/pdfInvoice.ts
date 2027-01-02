import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Order } from '../context/StoreContext';
import { StoreConfig, isBankTransferConfigured } from '../data/config';
import { formatPKR } from './currency';

const PAYMENT_LABELS: Record<string, string> = {
  cod: 'Cash on Delivery (COD)',
  bank_transfer: 'Bank Transfer',
  jazzcash: 'JazzCash',
  easypaisa: 'Easypaisa',
};

const STATUS_LABELS: Record<string, string> = {
  prepared: 'Prepared (Local)',
  whatsapp_opened: 'WhatsApp Opened',
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

function hasNonLatinText(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}

/**
 * Loads an image URL as a compressed PNG/JPEG data URL via canvas.
 * Never throws: returns null on CORS/network failure so PDF generation always succeeds.
 */
async function loadImageAsDataUrl(
  src: string,
  maxSize = 220,
  format: 'image/png' | 'image/jpeg' = 'image/jpeg'
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  if (!src) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const natW = img.naturalWidth || 1;
        const natH = img.naturalHeight || 1;
        const scale = Math.min(1, maxSize / Math.max(natW, natH));
        const w = Math.max(1, Math.round(natW * scale));
        const h = Math.max(1, Math.round(natH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        if (format === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve({
          dataUrl: canvas.toDataURL(format, format === 'image/jpeg' ? 0.82 : 1),
          width: w,
          height: h,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

/**
 * Rasterizes Urdu / Arabic Unicode strings into a crisp transparent image
 * so standard PDF viewers display Urdu notes accurately without missing glyphs.
 */
function renderRtlTextImage(text: string): { dataUrl: string; aspect: number } | null {
  try {
    const width = 920;
    const maxTextWidth = width - 20;
    const font = '500 22px "Noto Nastaliq Urdu", "Segoe UI", Arial, sans-serif';
    const lineHeight = 36;
    const probe = document.createElement('canvas');
    const pctx = probe.getContext('2d');
    if (!pctx) return null;
    pctx.font = font;

    // Word-wrap long RTL notes cleanly onto multiple lines (up to 4 lines)
    const words = text.trim().split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (pctx.measureText(candidate).width <= maxTextWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
        if (lines.length >= 3) break;
      }
    }
    if (current && lines.length < 4) lines.push(current);
    if (lines.length === 0) return null;

    const height = Math.max(56, lines.length * lineHeight + 18);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, width, height);
    ctx.font = font;
    ctx.fillStyle = '#374151';
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    lines.forEach((line, idx) => {
      const y = (height - lines.length * lineHeight) / 2 + idx * lineHeight + lineHeight / 2;
      ctx.fillText(line, width - 10, y);
    });
    return { dataUrl: canvas.toDataURL('image/png'), aspect: width / height };
  } catch {
    return null;
  }
}

export function getInvoiceFilename(order: Order, brandName: string): string {
  const safeBrand = (brandName || 'FAVRIXA').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const safeOrder = order.orderNumber.replace(/[^A-Za-z0-9-]/g, '');
  return `${safeBrand}-ORDER-${safeOrder}.pdf`;
}

/**
 * Generates and downloads a branded A4 PDF invoice from actual order data.
 */
export async function downloadOrderPdfInvoice(
  order: Order,
  config: StoreConfig
): Promise<string> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const brand = (config.brandName || 'FAVRIXA').toUpperCase();

  // Brand palette
  const deepEmerald: [number, number, number] = [2, 44, 34]; // #022C22
  const emerald: [number, number, number] = [6, 78, 59]; // #064E3B
  const gold: [number, number, number] = [212, 175, 55]; // #D4AF37
  const offWhite: [number, number, number] = [248, 247, 242]; // #F8F7F2
  const border: [number, number, number] = [230, 227, 218]; // #E6E3DA
  const ink: [number, number, number] = [11, 11, 11]; // #0B0B0B
  const muted: [number, number, number] = [107, 114, 128]; // #6B7280

  // Header Band
  doc.setFillColor(...deepEmerald);
  doc.rect(0, 0, pageWidth, 38, 'F');
  doc.setFillColor(...gold);
  doc.rect(0, 38, pageWidth, 1.2, 'F');

  // Logo Plaque (loaded cleanly from configured brand emblem)
  const logoImg = await loadImageAsDataUrl(config.logoPath, 320, 'image/png');
  let titleOffsetX = margin;
  if (logoImg) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, 7, 24, 24, 2, 2, 'F');
    const ratio = logoImg.width / Math.max(1, logoImg.height);
    const drawW = ratio >= 1 ? 20 : 20 * ratio;
    const drawH = ratio >= 1 ? 20 / ratio : 20;
    doc.addImage(
      logoImg.dataUrl,
      'PNG',
      margin + (24 - drawW) / 2,
      7 + (24 - drawH) / 2,
      drawW,
      drawH
    );
    titleOffsetX = margin + 29;
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(brand, titleOffsetX, 17);

  doc.setTextColor(...gold);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text((config.tagline || 'WEAR YOUR ELEGANCE.').toUpperCase(), titleOffsetX, 23);

  doc.setTextColor(235, 240, 238);
  doc.setFontSize(8);
  doc.text(`${config.allPhonesDisplay || config.phoneDisplay}  |  ${config.email}`, titleOffsetX, 29.5);

  // Right-side INVOICE header meta
  doc.setTextColor(...gold);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('ORDER INVOICE', pageWidth - margin, 14.5, { align: 'right' });

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(order.orderNumber, pageWidth - margin, 21.5, { align: 'right' });

  const parsedOrderDate = new Date(order.createdAt);
  const orderDateStr = Number.isNaN(parsedOrderDate.getTime())
    ? order.createdAt || '—'
    : parsedOrderDate.toLocaleString('en-PK', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(229, 231, 235);
  doc.text(orderDateStr, pageWidth - margin, 27, { align: 'right' });

  const statusText = STATUS_LABELS[order.orderStatus] || order.orderStatus;
  doc.setTextColor(...gold);
  doc.setFont('helvetica', 'bold');
  doc.text(`STATUS: ${statusText.toUpperCase()}`, pageWidth - margin, 32.5, { align: 'right' });

  // Customer & Order Summary Cards (dynamic height to prevent clipping long addresses/references)
  const cardTop = 46;
  const colGap = 6;
  const colWidth = (pageWidth - margin * 2 - colGap) / 2;

  const addrLine = [order.customer.houseNo, order.customer.streetAddress]
    .filter(Boolean)
    .join(', ');
  const cityLine = [
    order.customer.area,
    order.customer.city,
    order.customer.province,
    order.customer.postalCode,
  ]
    .filter(Boolean)
    .join(', ');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const wrappedName = doc.splitTextToSize(order.customer.fullName || 'Customer', colWidth - 8);
  const wrappedAddr = doc.splitTextToSize(
    `${addrLine}${addrLine && cityLine ? ' — ' : ''}${cityLine}`,
    colWidth - 8
  );
  const leftContentH = 12 + wrappedName.slice(0, 2).length * 4.2 + 5 + wrappedAddr.slice(0, 5).length * 3.8 + 4;

  const paymentLabel = PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod;
  const infoRows: Array<[string, string]> = [
    ['Order ID:', order.orderNumber],
    ['Payment Method:', paymentLabel],
    ['Payment Status:', order.paymentStatus.replace(/_/g, ' ').toUpperCase()],
    ['Order Status:', statusText.toUpperCase()],
  ];
  if (order.paymentReference) {
    infoRows.push(['Transaction Ref:', order.paymentReference]);
  }
  const rightContentH = 12 + infoRows.length * 5.2 + 5;
  const cardHeight = Math.max(40, leftContentH, rightContentH);

  doc.setFillColor(...offWhite);
  doc.setDrawColor(...border);
  doc.rect(margin, cardTop, colWidth, cardHeight, 'FD');
  doc.rect(margin + colWidth + colGap, cardTop, colWidth, cardHeight, 'FD');

  // Left card: Customer Details
  doc.setTextColor(...emerald);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('CUSTOMER & DELIVERY ADDRESS', margin + 4, cardTop + 6.5);

  doc.setTextColor(...ink);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(wrappedName.slice(0, 2), margin + 4, cardTop + 12.5);

  const phoneY = cardTop + 12.5 + wrappedName.slice(0, 2).length * 4.3;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...muted);
  doc.text(`Phone: ${order.customer.phone}`, margin + 4, phoneY);
  doc.text(wrappedAddr.slice(0, 5), margin + 4, phoneY + 5);

  // Right card: Order & Payment Info
  const rightX = margin + colWidth + colGap + 4;
  const rightEdgeX = margin + colWidth * 2 + colGap - 4;
  doc.setTextColor(...emerald);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('ORDER & PAYMENT SUMMARY', rightX, cardTop + 6.5);

  doc.setFontSize(8.2);
  infoRows.forEach(([label, value], idx) => {
    const ry = cardTop + 13 + idx * 5.2;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...muted);
    doc.text(label, rightX, ry);
    const labelW = doc.getTextWidth(label);
    const maxValW = Math.max(20, colWidth - 11 - labelW);
    const safeVal = doc.splitTextToSize(value, maxValW)[0] || '';
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...ink);
    doc.text(safeVal, rightEdgeX, ry, { align: 'right' });
  });

  // Load product thumbnails in parallel (best-effort; never blocks on failures)
  const itemThumbs = await Promise.all(
    order.items.map((item) =>
      item.image ? loadImageAsDataUrl(item.image, 120, 'image/jpeg') : Promise.resolve(null)
    )
  );

  // Items Table
  const tableRows = order.items.map((item) => [
    '', // reserved for thumbnail image
    `${item.name}${item.sku ? `\nSKU: ${item.sku}` : ''}`,
    `${item.size || 'Standard'}${item.color ? ` / ${item.color}` : ''}`,
    String(item.quantity),
    formatPKR(item.unitPrice),
    formatPKR(item.unitPrice * item.quantity),
  ]);

  autoTable(doc, {
    startY: cardTop + cardHeight + 7,
    margin: { left: margin, right: margin },
    head: [['Photo', 'Product / SKU', 'Size / Color', 'Qty', 'Unit Price', 'Subtotal']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: emerald,
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: 'bold',
      halign: 'left',
      cellPadding: 3,
    },
    styles: {
      fontSize: 8.3,
      textColor: ink,
      lineColor: border,
      lineWidth: 0.25,
      valign: 'middle',
      cellPadding: 2.8,
    },
    alternateRowStyles: {
      fillColor: [252, 251, 248],
    },
    columnStyles: {
      0: { cellWidth: 16, minCellHeight: 17, halign: 'center' },
      1: { cellWidth: 66 },
      2: { cellWidth: 34 },
      3: { cellWidth: 14, halign: 'center' },
      4: { cellWidth: 25, halign: 'right' },
      5: { cellWidth: 27, halign: 'right', fontStyle: 'bold' },
    },
    didDrawCell: (data) => {
      if (data.section === 'body' && data.column.index === 0) {
        const thumb = itemThumbs[data.row.index];
        if (thumb) {
          const pad = 1.6;
          const box = Math.min(data.cell.width - pad * 2, data.cell.height - pad * 2, 13.5);
          const x = data.cell.x + (data.cell.width - box) / 2;
          const y = data.cell.y + (data.cell.height - box) / 2;
          try {
            doc.addImage(thumb.dataUrl, 'JPEG', x, y, box, box);
          } catch {
            // Skip malformed image silently
          }
        }
      }
    },
  });

  const lastTable = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable;
  let y = (lastTable?.finalY ?? 150) + 8;

  // Add page if totals box wouldn't fit comfortably
  if (y + 52 > pageHeight - 16) {
    doc.addPage();
    y = 20;
  }

  // Totals Breakdown Box
  const totalsWidth = 78;
  const totalsX = pageWidth - margin - totalsWidth;

  doc.setFillColor(...offWhite);
  doc.setDrawColor(...border);
  doc.rect(totalsX, y, totalsWidth, 34, 'FD');

  const writeTotalRow = (label: string, val: string, rowY: number, color: [number, number, number] = ink, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 10 : 8.8);
    doc.setTextColor(...muted);
    if (bold) doc.setTextColor(...deepEmerald);
    doc.text(label, totalsX + 4, rowY);
    doc.setTextColor(...color);
    doc.text(val, totalsX + totalsWidth - 4, rowY, { align: 'right' });
  };

  writeTotalRow('Subtotal:', formatPKR(order.subtotal), y + 7);
  writeTotalRow(
    'Delivery Charges:',
    order.deliveryFee === 0 ? 'FREE (Rs. 0)' : formatPKR(order.deliveryFee),
    y + 13
  );
  writeTotalRow(
    order.promoCode ? `Discount (${order.promoCode}):` : 'Discount:',
    order.discount > 0 ? `-${formatPKR(order.discount)}` : 'Rs. 0',
    y + 19,
    order.discount > 0 ? emerald : ink
  );

  doc.setDrawColor(...gold);
  doc.setLineWidth(0.5);
  doc.line(totalsX + 4, y + 22.8, totalsX + totalsWidth - 4, y + 22.8);
  writeTotalRow('Grand Total:', formatPKR(order.total), y + 29.5, deepEmerald, true);

  // Delivery Notes & Urdu / English Thank You Note on left side
  const noteMaxW = pageWidth - margin * 2 - totalsWidth - 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...emerald);
  doc.text('IMPORTANT NOTICE', margin, y + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...muted);
  const noticeText =
    'This invoice is generated from your checkout details. Orders placed via WhatsApp are confirmed only after our team verifies stock availability and replies to your message.';
  doc.text(doc.splitTextToSize(noticeText, noteMaxW), margin, y + 10.5);

  if (order.customer.deliveryInstructions) {
    const inst = order.customer.deliveryInstructions;
    if (hasNonLatinText(inst)) {
      const rtlImg = renderRtlTextImage(inst);
      if (rtlImg) {
        const imgW = Math.min(noteMaxW, 88);
        doc.addImage(rtlImg.dataUrl, 'PNG', margin, y + 23, imgW, imgW / rtlImg.aspect);
      }
    } else {
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(...ink);
      doc.text(doc.splitTextToSize(`Note: ${inst}`, noteMaxW).slice(0, 2), margin, y + 24.5);
    }
  }

  // Bank transfer details only when merchant bank info is actually configured
  if (order.paymentMethod === 'bank_transfer' && isBankTransferConfigured(config.bankDetails)) {
    let bankY = y + 40;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    const bankLines = doc.splitTextToSize(
      `${config.bankDetails.bankName}  |  Title: ${config.bankDetails.accountTitle}  |  A/C: ${config.bankDetails.accountNumber}  |  IBAN: ${config.bankDetails.iban}`,
      pageWidth - margin * 2 - 8
    );
    const boxH = Math.max(18, 10 + bankLines.length * 4.2);
    if (bankY + boxH > pageHeight - 20) {
      doc.addPage();
      bankY = 20;
    }
    doc.setFillColor(...offWhite);
    doc.setDrawColor(...gold);
    doc.setLineWidth(0.3);
    doc.rect(margin, bankY, pageWidth - margin * 2, boxH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...emerald);
    doc.text('BANK TRANSFER DETAILS (MANUAL VERIFICATION)', margin + 4, bankY + 5.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...ink);
    doc.text(bankLines, margin + 4, bankY + 11);
  }

  // Subtle bilingual footer + WhatsApp reminder
  const footerY = pageHeight - 16;
  doc.setDrawColor(...border);
  doc.setLineWidth(0.3);
  doc.line(margin, footerY - 3, pageWidth - margin, footerY - 3);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...deepEmerald);
  doc.text(`Thank you for shopping with ${brand}!`, margin, footerY + 2);

  const footerTextMaxW = pageWidth - margin * 2 - 58;
  const rawFooterInfo = `${config.addressSummary || 'Pakistan'}  |  ${config.allPhonesDisplay || config.phoneDisplay}  |  ${config.email}`;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  doc.setTextColor(...muted);
  doc.text(doc.splitTextToSize(rawFooterInfo, footerTextMaxW).slice(0, 1), margin, footerY + 6.5);

  // Subtle Urdu thank-you caption rasterized cleanly
  const urduFooter = renderRtlTextImage(`شکریہ! ${brand} سے خریداری کا شکریہ`);
  if (urduFooter) {
    const uw = 54;
    const uh = uw / urduFooter.aspect;
    doc.addImage(urduFooter.dataUrl, 'PNG', pageWidth - margin - uw, footerY - 0.8, uw, uh);
  }

  const filename = getInvoiceFilename(order, brand);
  doc.save(filename);
  return filename;
}
