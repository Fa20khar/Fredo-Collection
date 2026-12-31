/**
 * Pakistan market validation, geography, and courier definitions for VELMORA.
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

/**
 * Generates a unique order number in the format VLM-YYYY-XXXX.
 */
export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  const stamp = String(Date.now()).slice(-2);
  return `VLM-${year}-${suffix}${stamp}`;
}
