import { TickerConfig, defaultTickerConfig } from './tickerDefaults';

export interface PaymentMethodConfig {
  id: 'cod' | 'bank_transfer' | 'jazzcash' | 'easypaisa';
  label: string;
  enabled: boolean;
  configured: boolean;
  description: string;
}

export interface BankDetails {
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban: string;
  instructions: string;
}

export interface SocialLinks {
  instagram: string;
  facebook: string;
  tiktok: string;
}

export interface CityShippingRate {
  city: string;
  fee: number;
}

export interface StoreConfig {
  brandName: string;
  tagline: string;
  country: string;
  currency: string;
  currencyCode: 'PKR';
  phoneDisplay: string;
  secondaryPhoneDisplay: string;
  allPhonesDisplay: string;
  whatsappNumber: string; // international format without + or 0
  secondaryWhatsappNumber: string; // international format without + or 0
  email: string;
  announcement: {
    en: string;
    ur: string;
  };
  ticker: TickerConfig;
  estimatedDeliveryFee: number;
  freeDeliveryThreshold: number;
  deliveryAvailable: boolean;
  deliveryMethod: string;
  deliveryEstimatedDays: string;
  cityShippingRates: CityShippingRate[];
  addressSummary: string;
  logoPath: string;
  socialLinks: SocialLinks;
  bankDetails: BankDetails;
  paymentMethods: PaymentMethodConfig[];
}

export const defaultStoreConfig: StoreConfig = {
  brandName: 'VELMORA',
  tagline: 'WEAR YOUR ELEGANCE.',
  country: 'Pakistan',
  currency: 'Rs.',
  currencyCode: 'PKR',
  phoneDisplay: '03420617217',
  secondaryPhoneDisplay: '03230876011',
  allPhonesDisplay: '03420617217 / 03230876011',
  whatsappNumber: '923420617217',
  secondaryWhatsappNumber: '923230876011',
  email: 'realfakharzaman9@gmail.com',
  announcement: {
    en: 'Welcome to VELMORA – Discover Your Everyday Elegance.',
    ur: 'ویلمورا میں خوش آمدید — اپنی روزمرہ خوبصورتی دریافت کریں۔',
  },
  ticker: defaultTickerConfig,
  estimatedDeliveryFee: 250,
  freeDeliveryThreshold: 6000,
  deliveryAvailable: true,
  deliveryMethod: 'Nationwide Courier (Manual Dispatch / COD)',
  deliveryEstimatedDays: '3–5 Business Days across Pakistan',
  cityShippingRates: [],
  addressSummary: 'Nationwide Delivery Across Pakistan',
  logoPath: '/assets/aistudio/Velmora_Emerald_Gold_Emblem_decec63c.png',
  socialLinks: {
    instagram: '',
    facebook: '',
    tiktok: '',
  },
  bankDetails: {
    bankName: 'Configure in Admin Settings',
    accountTitle: 'VELMORA (Update account title)',
    accountNumber: 'Pending merchant configuration',
    iban: 'PK00XXXX0000000000000000',
    instructions:
      'Please transfer the exact order total and share your payment receipt screenshot along with your order number via WhatsApp for manual verification before dispatch.',
  },
  paymentMethods: [
    {
      id: 'cod',
      label: 'Cash on Delivery (COD)',
      enabled: true,
      configured: true,
      description: 'Pay in cash when your parcel arrives anywhere in Pakistan.',
    },
    {
      id: 'bank_transfer',
      label: 'Bank Transfer (Manual Verification)',
      enabled: true,
      configured: true,
      description: 'Transfer directly to our bank account. Order is dispatched after receipt verification.',
    },
    {
      id: 'jazzcash',
      label: 'JazzCash',
      enabled: false,
      configured: false,
      description: 'Unavailable until live JazzCash merchant gateway credentials are configured.',
    },
    {
      id: 'easypaisa',
      label: 'Easypaisa',
      enabled: false,
      configured: false,
      description: 'Unavailable until live Easypaisa merchant gateway credentials are configured.',
    },
  ],
};

// Static alias kept for non-hook modules (e.g. default fallbacks)
export const storeConfig: StoreConfig = defaultStoreConfig;

/**
 * Helper to compute shipping fee given subtotal, city, and live config.
 */
export function computeDeliveryFee(
  subtotal: number,
  city: string | undefined,
  cfg: StoreConfig = defaultStoreConfig
): number {
  if (subtotal <= 0) return 0;
  if (cfg.freeDeliveryThreshold > 0 && subtotal >= cfg.freeDeliveryThreshold) return 0;
  if (city && cfg.cityShippingRates.length > 0) {
    const match = cfg.cityShippingRates.find(
      (r) => r.city.trim().toLowerCase() === city.trim().toLowerCase()
    );
    if (match) return match.fee;
  }
  return cfg.estimatedDeliveryFee;
}
