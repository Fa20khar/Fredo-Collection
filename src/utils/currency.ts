/**
 * Round a currency value safely to avoid floating-point artifacts (PKR has no minor units in retail pricing).
 */
export function roundPKR(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount);
}

/**
 * Format a number into standard Pakistani Rupee currency string
 * e.g., 4500 -> "Rs. 4,500"
 */
export function formatPKR(amount: number): string {
  const safe = roundPKR(amount);
  return `Rs. ${safe.toLocaleString('en-PK')}`;
}
