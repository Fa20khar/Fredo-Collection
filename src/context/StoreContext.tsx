import React, { createContext, useContext, useState, useEffect } from 'react';
import { products as initialProducts, Product } from '../data/products';
import {
  defaultStoreConfig,
  StoreConfig,
  computeDeliveryFee,
  isBankTransferConfigured,
} from '../data/config';
import {
  TickerConfig,
  normalizeTickerConfig,
} from '../data/tickerDefaults';
import { generateOrderNumber } from '../utils/pakistan';

export type OrderStatus =
  | 'prepared'
  | 'whatsapp_opened'
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';
export type PaymentStatus = 'unpaid' | 'awaiting_verification' | 'paid' | 'refunded';
export type PaymentMethodId = 'cod' | 'bank_transfer' | 'jazzcash' | 'easypaisa';

export interface OrderItem {
  productId: string;
  sku?: string;
  name: string;
  size: string;
  color?: string;
  quantity: number;
  unitPrice: number;
  image?: string;
}

export interface OrderCustomer {
  fullName: string;
  phone: string;
  email: string;
  province: string;
  city: string;
  area: string;
  streetAddress: string;
  houseNo: string;
  postalCode?: string;
  deliveryInstructions?: string;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  at: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  customer: OrderCustomer;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  promoCode?: string;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethodId;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  orderStatus: OrderStatus;
  statusHistory?: OrderStatusEvent[];
  courierPartner?: string;
  trackingNumber?: string;
  notes?: string;
  stockDeducted?: boolean;
}

export interface CustomerRecord {
  key: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  province: string;
  orderCount: number;
  totalSpent: number;
  lastOrderDate: string;
}

interface StoreContextType {
  products: Product[];
  addProduct: (product: Omit<Product, 'id' | 'slug'>) => Product;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  resetCatalog: () => void;

  orders: Order[];
  createOrder: (input: {
    customer: OrderCustomer;
    items: OrderItem[];
    subtotal: number;
    discount: number;
    promoCode?: string;
    deliveryFee: number;
    total: number;
    paymentMethod: PaymentMethodId;
    paymentReference?: string;
    notes?: string;
  }) => Order;
  updateOrder: (id: string, updates: Partial<Order>) => void;
  clearOrders: () => void;
  getOrderByNumber: (orderNumber: string) => Order | undefined;

  customers: CustomerRecord[];

  config: StoreConfig;
  updateConfig: (updates: Partial<StoreConfig>) => void;
  updateTickerConfig: (
    updater: Partial<TickerConfig> | ((prev: TickerConfig) => TickerConfig)
  ) => void;
  getShippingFee: (subtotal: number, city?: string) => number;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const PRODUCTS_KEY = 'velmora_products_v1';
const ORDERS_KEY = 'velmora_orders_v1';
const CONFIG_KEY = 'velmora_config_v1';

const FULFILLING_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'delivered',
]);

function isSafeExternalOrRelativeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidProduct(value: unknown): value is Product {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const p = value as Partial<Product>;
  return (
    typeof p.id === 'string' &&
    p.id.trim().length > 0 &&
    typeof p.name === 'string' &&
    p.name.trim().length > 0 &&
    typeof p.price === 'number' &&
    Number.isFinite(p.price) &&
    p.price >= 0 &&
    Array.isArray(p.images)
  );
}

function isValidOrder(value: unknown): value is Order {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const o = value as Partial<Order>;
  if (
    typeof o.id !== 'string' ||
    typeof o.orderNumber !== 'string' ||
    typeof o.createdAt !== 'string' ||
    !o.customer ||
    typeof o.customer !== 'object' ||
    typeof o.customer.fullName !== 'string' ||
    typeof o.customer.phone !== 'string' ||
    !Array.isArray(o.items)
  ) {
    return false;
  }
  return true;
}

// Enrich existing real products with non-destructive SKU, default stock & bestSeller flags
function normalizeProduct(p: Product, idx: number): Product {
  return {
    ...p,
    sku: p.sku || `VLM-${String(idx + 1).padStart(3, '0')}`,
    stockQuantity: typeof p.stockQuantity === 'number' ? p.stockQuantity : (p.inStock ? 25 : 0),
    isBestSeller: typeof p.isBestSeller === 'boolean' ? p.isBestSeller : p.isFeatured,
  };
}

const seededProducts: Product[] = initialProducts.map((p, i) => normalizeProduct(p, i));

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function hydrateConfig(raw: unknown): StoreConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaultStoreConfig;
  }
  const parsed = raw as Partial<StoreConfig> & {
    announcement?: { en?: string; ur?: string };
    bankDetails?: Partial<StoreConfig['bankDetails']>;
    socialLinks?: Partial<StoreConfig['socialLinks']>;
  };
  const rawBrand = typeof parsed.brandName === 'string' ? parsed.brandName.trim() : '';
  const migratedBrandName =
    !rawBrand || rawBrand.toUpperCase() === 'VELMORA'
      ? defaultStoreConfig.brandName
      : parsed.brandName!;
  const rawLogo = typeof parsed.logoPath === 'string' ? parsed.logoPath : '';
  const migratedLogoPath =
    !rawLogo ||
    rawLogo.includes('Velmora_Emerald_Gold_Emblem') ||
    !isSafeExternalOrRelativeUrl(rawLogo)
      ? defaultStoreConfig.logoPath
      : parsed.logoPath!;
  const migratedAnnouncementEn =
    typeof parsed.announcement?.en === 'string' &&
    parsed.announcement.en.includes('VELMORA')
      ? parsed.announcement.en.replaceAll('VELMORA', 'FAVRIXA')
      : parsed.announcement?.en;
  const migratedTicker = normalizeTickerConfig(parsed.ticker);
  const migratedTickerItems = migratedTicker.items.map((item) =>
    item.id === 'ticker-welcome' && item.text.includes('VELMORA')
      ? {
          ...item,
          text: item.text.replaceAll('VELMORA', 'FAVRIXA'),
          textUr: item.textUr?.replaceAll('ویلمورا', 'فوورکسا'),
        }
      : item
  );
  const hydratedBankDetails = {
    ...defaultStoreConfig.bankDetails,
    ...(parsed.bankDetails || {}),
  };
  const bankReady = isBankTransferConfigured(hydratedBankDetails);
  const rawPaymentMethods: StoreConfig['paymentMethods'] = Array.isArray(
    parsed.paymentMethods
  )
    ? parsed.paymentMethods
    : defaultStoreConfig.paymentMethods;
  const hydratedPaymentMethods = rawPaymentMethods.map((pm) =>
    pm.id === 'bank_transfer'
      ? {
          ...pm,
          configured: bankReady,
          enabled: bankReady ? pm.enabled : false,
        }
      : pm
  );
  const rawSocials: Partial<StoreConfig['socialLinks']> = parsed.socialLinks || {};
  const safeSocials: StoreConfig['socialLinks'] = {
    instagram:
      typeof rawSocials.instagram === 'string' && isSafeExternalOrRelativeUrl(rawSocials.instagram)
        ? rawSocials.instagram
        : defaultStoreConfig.socialLinks.instagram,
    facebook:
      typeof rawSocials.facebook === 'string' && isSafeExternalOrRelativeUrl(rawSocials.facebook)
        ? rawSocials.facebook
        : defaultStoreConfig.socialLinks.facebook,
    tiktok:
      typeof rawSocials.tiktok === 'string' && isSafeExternalOrRelativeUrl(rawSocials.tiktok)
        ? rawSocials.tiktok
        : defaultStoreConfig.socialLinks.tiktok,
  };
  return {
    ...defaultStoreConfig,
    ...parsed,
    brandName: migratedBrandName,
    logoPath: migratedLogoPath,
    announcement: {
      ...defaultStoreConfig.announcement,
      ...(parsed.announcement || {}),
      ...(migratedAnnouncementEn ? { en: migratedAnnouncementEn } : {}),
    },
    ticker: {
      ...migratedTicker,
      items: migratedTickerItems,
    },
    bankDetails: hydratedBankDetails,
    socialLinks: safeSocials,
    paymentMethods: hydratedPaymentMethods,
    cityShippingRates: Array.isArray(parsed.cityShippingRates)
      ? parsed.cityShippingRates
      : defaultStoreConfig.cityShippingRates,
  };
}

function parseOrdersSafely(saved: string | null, backupOnCorrupt: boolean): Order[] {
  if (!saved) return [];
  try {
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed)) {
      return parsed.filter(isValidOrder).map((o) => ({
        ...o,
        subtotal: Number.isFinite(o.subtotal) ? o.subtotal : 0,
        discount: Number.isFinite(o.discount) ? o.discount : 0,
        deliveryFee: Number.isFinite(o.deliveryFee) ? o.deliveryFee : 0,
        total: Number.isFinite(o.total) ? o.total : 0,
      }));
    }
  } catch {
    if (backupOnCorrupt) {
      try {
        localStorage.setItem(`${ORDERS_KEY}_backup_corrupt_${Date.now()}`, saved);
      } catch {
        // ignore backup quota errors
      }
    }
  }
  return [];
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem(PRODUCTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(isValidProduct);
          if (valid.length > 0) {
            return valid.map((p: Product, i: number) => normalizeProduct(p, i));
          }
        }
      }
    } catch {
      // ignore storage errors
    }
    return seededProducts;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      return parseOrdersSafely(localStorage.getItem(ORDERS_KEY), true);
    } catch {
      return [];
    }
  });

  const [config, setConfig] = useState<StoreConfig>(() => {
    try {
      const saved = localStorage.getItem(CONFIG_KEY);
      if (saved) {
        return hydrateConfig(JSON.parse(saved));
      }
    } catch {
      // ignore
    }
    return defaultStoreConfig;
  });

  useEffect(() => {
    try {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
    } catch {
      // ignore
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    } catch {
      // ignore
    }
  }, [config]);

  // Cross-tab synchronization for catalog, orders, and store config
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === ORDERS_KEY) {
        setOrders(parseOrdersSafely(e.newValue, false));
      } else if (e.key === PRODUCTS_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            const valid = parsed.filter(isValidProduct);
            if (valid.length > 0) {
              setProducts(valid.map((p: Product, i: number) => normalizeProduct(p, i)));
            }
          }
        } catch {
          // ignore malformed cross-tab payload
        }
      } else if (e.key === CONFIG_KEY && e.newValue) {
        try {
          setConfig(hydrateConfig(JSON.parse(e.newValue)));
        } catch {
          // ignore malformed cross-tab payload
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const addProduct = (input: Omit<Product, 'id' | 'slug'>): Product => {
    const id = `prod-${Date.now().toString(36)}`;
    const newProduct: Product = normalizeProduct(
      {
        ...input,
        id,
        slug: slugify(input.name) || id,
      },
      products.length
    );
    setProducts((prev) => [newProduct, ...prev]);
    return newProduct;
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const merged = { ...p, ...updates };
        if (typeof updates.stockQuantity === 'number') {
          merged.inStock = updates.stockQuantity > 0;
        }
        return merged;
      })
    );
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const resetCatalog = () => {
    setProducts(seededProducts);
  };

  const createOrder: StoreContextType['createOrder'] = (input) => {
    const existingNumbers = orders.map((o) => o.orderNumber);
    const orderNumber = generateOrderNumber(existingNumbers, 'FAV');
    const createdAt = new Date().toISOString();
    const order: Order = {
      id: `ord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      orderNumber,
      createdAt,
      customer: input.customer,
      items: input.items,
      subtotal: Math.round(input.subtotal),
      discount: Math.round(input.discount),
      promoCode: input.promoCode,
      deliveryFee: Math.round(input.deliveryFee),
      total: Math.round(input.total),
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentMethod === 'bank_transfer' ? 'awaiting_verification' : 'unpaid',
      paymentReference: input.paymentReference,
      orderStatus: 'prepared',
      stockDeducted: false,
      statusHistory: [
        {
          status: 'prepared',
          at: createdAt,
          note: 'Order prepared and saved locally. Not yet sent or confirmed on WhatsApp.',
        },
      ],
      courierPartner: 'manual',
      notes: input.notes,
    };

    // Note: Catalog stock is intentionally NOT decremented while an order is merely 'prepared'
    // in localStorage, preventing phantom stock loss from edits or abandoned checkouts.
    // Stock is deducted once when the store owner confirms/fulfills the order in Store Console.
    setOrders((prev) => [order, ...prev]);
    return order;
  };

  const adjustCatalogStock = (items: OrderItem[], direction: -1 | 1) => {
    setProducts((prev) =>
      prev.map((p) => {
        const qty = items
          .filter((i) => i.productId === p.id)
          .reduce((sum, i) => sum + i.quantity, 0);
        if (qty <= 0) return p;
        const currentStock = typeof p.stockQuantity === 'number' ? p.stockQuantity : 25;
        const nextStock = Math.max(0, currentStock + direction * qty);
        return {
          ...p,
          stockQuantity: nextStock,
          inStock: nextStock > 0,
        };
      })
    );
  };

  const updateOrder = (id: string, updates: Partial<Order>) => {
    const existing = orders.find((o) => o.id === id);
    let nextStockDeducted = existing?.stockDeducted;

    if (existing && updates.orderStatus && updates.orderStatus !== existing.orderStatus) {
      const enteringFulfillment = FULFILLING_STATUSES.has(updates.orderStatus);
      const cancelling = updates.orderStatus === 'cancelled';

      if (enteringFulfillment && !existing.stockDeducted) {
        adjustCatalogStock(existing.items, -1);
        nextStockDeducted = true;
      } else if (cancelling && existing.stockDeducted) {
        adjustCatalogStock(existing.items, 1);
        nextStockDeducted = false;
      }
    }

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const statusChanged = updates.orderStatus && updates.orderStatus !== o.orderStatus;
        const nextHistory: OrderStatusEvent[] = statusChanged
          ? [
              ...(o.statusHistory || [
                { status: o.orderStatus, at: o.createdAt, note: 'Order created' },
              ]),
              {
                status: updates.orderStatus!,
                at: new Date().toISOString(),
                note: `Status updated to ${updates.orderStatus}`,
              },
            ]
          : o.statusHistory || [];
        return {
          ...o,
          ...updates,
          stockDeducted:
            typeof updates.stockDeducted === 'boolean'
              ? updates.stockDeducted
              : nextStockDeducted ?? o.stockDeducted,
          statusHistory: nextHistory,
        };
      })
    );
  };

  const clearOrders = () => {
    setOrders([]);
  };

  const getOrderByNumber = (orderNumber: string) =>
    orders.find((o) => o.orderNumber.toLowerCase() === orderNumber.trim().toLowerCase());

  const updateConfig = (updates: Partial<StoreConfig>) => {
    setConfig((prev) => {
      const nextBank = updates.bankDetails
        ? { ...prev.bankDetails, ...updates.bankDetails }
        : prev.bankDetails;
      const bankReady = isBankTransferConfigured(nextBank);
      const nextPaymentMethods = (updates.paymentMethods ?? prev.paymentMethods).map((pm) =>
        pm.id === 'bank_transfer'
          ? {
              ...pm,
              configured: bankReady,
              enabled: bankReady ? pm.enabled : false,
            }
          : pm
      );
      const safeLogoPath =
        typeof updates.logoPath === 'string'
          ? isSafeExternalOrRelativeUrl(updates.logoPath)
            ? updates.logoPath.trim() || defaultStoreConfig.logoPath
            : prev.logoPath
          : prev.logoPath;
      const rawSocials = updates.socialLinks ?? prev.socialLinks;
      const safeSocialLinks: StoreConfig['socialLinks'] = {
        instagram: isSafeExternalOrRelativeUrl(rawSocials.instagram || '')
          ? (rawSocials.instagram || '').trim()
          : prev.socialLinks.instagram,
        facebook: isSafeExternalOrRelativeUrl(rawSocials.facebook || '')
          ? (rawSocials.facebook || '').trim()
          : prev.socialLinks.facebook,
        tiktok: isSafeExternalOrRelativeUrl(rawSocials.tiktok || '')
          ? (rawSocials.tiktok || '').trim()
          : prev.socialLinks.tiktok,
      };
      return {
        ...prev,
        ...updates,
        logoPath: safeLogoPath,
        socialLinks: safeSocialLinks,
        estimatedDeliveryFee:
          typeof updates.estimatedDeliveryFee === 'number' && Number.isFinite(updates.estimatedDeliveryFee)
            ? Math.max(0, updates.estimatedDeliveryFee)
            : prev.estimatedDeliveryFee,
        freeDeliveryThreshold:
          typeof updates.freeDeliveryThreshold === 'number' && Number.isFinite(updates.freeDeliveryThreshold)
            ? Math.max(0, updates.freeDeliveryThreshold)
            : prev.freeDeliveryThreshold,
        bankDetails: nextBank,
        paymentMethods: nextPaymentMethods,
        ticker: updates.ticker ? normalizeTickerConfig(updates.ticker) : prev.ticker,
        allPhonesDisplay:
          updates.phoneDisplay || updates.secondaryPhoneDisplay
            ? [updates.phoneDisplay ?? prev.phoneDisplay, updates.secondaryPhoneDisplay ?? prev.secondaryPhoneDisplay]
                .filter(Boolean)
                .join(' / ')
            : prev.allPhonesDisplay,
      };
    });
  };

  /**
   * Local browser storage update for news ticker headlines and playback settings.
   * To sync announcements globally across all customers, replace the persistence
   * layer inside StoreContext with a central REST/database endpoint.
   */
  const updateTickerConfig: StoreContextType['updateTickerConfig'] = (updater) => {
    setConfig((prev) => {
      const nextRaw =
        typeof updater === 'function'
          ? updater(prev.ticker)
          : { ...prev.ticker, ...updater };
      return {
        ...prev,
        ticker: normalizeTickerConfig(nextRaw),
      };
    });
  };

  const getShippingFee = (subtotal: number, city?: string) =>
    computeDeliveryFee(subtotal, city, config);

  // Derive real customers from recorded orders only (no fabricated data)
  const customers: CustomerRecord[] = React.useMemo(() => {
    const map = new Map<string, CustomerRecord>();
    for (const order of orders) {
      const key = order.customer.phone.replace(/\D/g, '') || order.customer.email.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.orderCount += 1;
        existing.totalSpent += order.total;
        if (order.createdAt > existing.lastOrderDate) {
          existing.lastOrderDate = order.createdAt;
        }
      } else {
        map.set(key, {
          key,
          fullName: order.customer.fullName,
          phone: order.customer.phone,
          email: order.customer.email,
          city: order.customer.city,
          province: order.customer.province,
          orderCount: 1,
          totalSpent: order.total,
          lastOrderDate: order.createdAt,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders]);

  return (
    <StoreContext.Provider
      value={{
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        resetCatalog,
        orders,
        createOrder,
        updateOrder,
        clearOrders,
        getOrderByNumber,
        customers,
        config,
        updateConfig,
        updateTickerConfig,
        getShippingFee,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
};
