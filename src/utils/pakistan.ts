/**
 * Pakistan market validation, geography, and courier definitions for FAVRIXA.
 */

export const PAKISTAN_PROVINCES = [
  'Punjab',
  'Sindh',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Islamabad Capital Territory',
  'Gilgit-Baltistan',
  'Azad Jammu and Kashmir',
] as const;

export type PakistanProvince = (typeof PAKISTAN_PROVINCES)[number];

export const PAKISTAN_MAJOR_CITIES: string[] = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Sialkot',
  'Gujranwala',
  'Hyderabad',
  'Bahawalpur',
  'Sargodha',
  'Abbottabad',
  'Mardan',
  'Sukkur',
  'Larkana',
  'Gujrat',
  'Sahiwal',
  'Sheikhupura',
  'Jhelum',
  'Rahim Yar Khan',
  'Okara',
  'Kasur',
  'Mirpur',
  'Muzaffarabad',
  'Gilgit',
  'Skardu',
  'Gwadar',
  'Swat (Mingora)',
];

export interface CourierPartner {
  id: 'manual' | 'tcs' | 'leopards' | 'mnp' | 'trax' | 'postex';
  name: string;
  apiConfigured: boolean;
  note: string;
}

export const COURIER_PARTNERS: CourierPartner[] = [
  { id: 'manual', name: 'Manual Dispatch', apiConfigured: false, note: 'Enter tracking ID manually after booking.' },
  { id: 'tcs', name: 'TCS Express', apiConfigured: false, note: 'API integration ready — requires merchant credentials.' },
  { id: 'leopards', name: 'Leopards Courier', apiConfigured: false, note: 'API integration ready — requires merchant credentials.' },
  { id: 'mnp', name: 'M&P (Muller & Phipps)', apiConfigured: false, note: 'API integration ready — requires merchant credentials.' },
  { id: 'trax', name: 'Trax Logistics', apiConfigured: false, note: 'API integration ready — requires merchant credentials.' },
  { id: 'postex', name: 'PostEx', apiConfigured: false, note: 'API integration ready — requires merchant credentials.' },
];

/**
 * Validates Pakistani mobile numbers in any of these formats:
 * - Local format: 03XXXXXXXXX (11 digits)
 * - International with plus: +923XXXXXXXXX (13 chars)
 * - International without plus: 923XXXXXXXXX (12 digits)
 * Spaces, parentheses, and hyphens are stripped before matching.
 */
export function isValidPakistanPhone(raw: string): boolean {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  return /^(03\d{9}|\+923\d{9}|923\d{9})$/.test(cleaned);
}

/**
 * Formats a validated Pakistani mobile number cleanly.
 */
export function normalizePakistanPhone(raw: string): string {
  return raw.replace(/[\s\-()]/g, '');
}

/**
 * Validates email if provided (optional or required by caller).
 */
export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

const ORDER_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomAlphanumericSuffix(length = 4): string {
  let out = '';
  const hasCrypto =
    typeof globalThis !== 'undefined' &&
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function';

  if (hasCrypto) {
    const bytes = new Uint8Array(length);
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      out += ORDER_ID_ALPHABET[bytes[i] % ORDER_ID_ALPHABET.length];
    }
    return out;
  }

  for (let i = 0; i < length; i++) {
    out += ORDER_ID_ALPHABET[Math.floor(Math.random() * ORDER_ID_ALPHABET.length)];
  }
  return out;
}

/**
 * Generates a locally unique, collision-resistant Order ID in format:
 * FAV-YYYYMMDD-XXXX (e.g. FAV-20270101-A8K2)
 *
 * Uses browser crypto.getRandomValues where available and verifies against
 * locally stored Order IDs to avoid collisions.
 * Note: Frontend-only IDs cannot be guaranteed globally unique across devices.
 */
export function generateOrderNumber(
  existingOrderNumbers: string[] = [],
  prefix = 'FAV'
): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const dateStamp = `${y}${m}${d}`;
  const safePrefix = prefix.replace(/[^A-Za-z0-9]/g, '').toUpperCase() || 'FAV';

  const existingSet = new Set(existingOrderNumbers.map((s) => s.trim().toLowerCase()));
  for (let attempt = 0; attempt < 32; attempt++) {
    const candidate = `${safePrefix}-${dateStamp}-${randomAlphanumericSuffix(4)}`;
    if (!existingSet.has(candidate.toLowerCase())) {
      return candidate;
    }
  }

  return `${safePrefix}-${dateStamp}-${randomAlphanumericSuffix(6)}`;
}
