/**
 * Maps descriptive FAVRIXA garment color names to swatch hex values.
 * Only used to render visual swatches for colors defined in product data.
 */

const COLOR_MAP: Array<[RegExp, string]> = [
  [/midnight black|jet black|charcoal black|\bblack\b/i, '#141414'],
  [/snow white|classic white|pure white|\bwhite\b/i, '#FAFAFA'],
  [/off-?white|natural cream|cream/i, '#F3EFE6'],
  [/ivory/i, '#F6F2E9'],
  [/champagne|warm camel|camel|beige|khaki/i, '#C9B28A'],
  [/mustard gold|mustard|gold/i, '#C69214'],
  [/peach|blush/i, '#E5B4A1'],
  [/burgundy|wine|maroon/i, '#5B1A24'],
  [/crimson|scarlet|\bred\b/i, '#9B1C1C'],
  [/navy|midnight/i, '#1B2A4A'],
  [/teal/i, '#2B6263'],
  [/emerald|bottle green|forest green|olive forest|forest olive|olive/i, '#064E3B'],
  [/walnut|brown/i, '#5A3D2B'],
  [/charcoal|slate|grey|gray/i, '#5C6168'],
  [/tan/i, '#B69574'],
];

export function getColorHex(colorName: string): string {
  for (const [pattern, hex] of COLOR_MAP) {
    if (pattern.test(colorName)) {
      return hex;
    }
  }
  return '#6B7280';
}

export function isLightColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 195;
}
