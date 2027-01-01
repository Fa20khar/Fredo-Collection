export type TickerPriority = 'high' | 'normal' | 'low';

export type TickerScheduleStatus = 'active' | 'scheduled' | 'expired' | 'disabled';

export interface TickerItem {
  id: string;
  text: string;
  textUr?: string;
  enabled: boolean;
  priority: TickerPriority;
  linkUrl?: string;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface TickerConfig {
  enabled: boolean;
  /** Seconds required to complete one full seamless scroll loop (12–120). */
  speedSeconds: number;
  pauseOnHover: boolean;
  showLabel: boolean;
  labelText: string;
  items: TickerItem[];
}

export const MIN_TICKER_SPEED = 12;
export const MAX_TICKER_SPEED = 120;

export const TICKER_SPEED_PRESETS = {
  slow: 56,
  medium: 36,
  fast: 20,
} as const;

export const PRIORITY_RANK: Record<TickerPriority, number> = {
  high: 0,
  normal: 1,
  low: 2,
};

const SEED_TIMESTAMP = '2027-01-01T00:00:00.000Z';

export const DEFAULT_TICKER_ITEMS: TickerItem[] = [
  {
    id: 'ticker-new-year-sale',
    text: '🎉 NEW YEAR SALE – Enjoy up to 20% OFF!',
    textUr: '🎉 نیو ایئر سیل – 20% تک کی شاندار رعایت حاصل کریں!',
    enabled: true,
    priority: 'high',
    linkUrl: '/shop?filter=sale',
    order: 0,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'ticker-free-delivery',
    text: '🚚 FREE DELIVERY ON ORDERS ABOVE Rs. 6,000.',
    textUr: '🚚 Rs. 6,000 سے زائد آرڈرز پر مفت ڈیلیوری۔',
    enabled: true,
    priority: 'normal',
    linkUrl: '/shop',
    order: 1,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'ticker-new-collection',
    text: '✨ NEW COLLECTION ARRIVED – EXPLORE NOW!',
    textUr: '✨ نئی کلیکشن آگئی ہے – ابھی دریافت کریں!',
    enabled: true,
    priority: 'high',
    linkUrl: '/shop?filter=new',
    order: 2,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'ticker-welcome',
    text: '💚 WELCOME TO FAVRIXA – WEAR YOUR ELEGANCE.',
    textUr: '💚 فوورکسا میں خوش آمدید — اپنی خوبصورتی پہنیں۔',
    enabled: true,
    priority: 'normal',
    order: 3,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'ticker-shop-today',
    text: '🛍️ SHOP YOUR FAVORITE STYLES TODAY!',
    textUr: '🛍️ آج ہی اپنے پسندیدہ انداز کی خریداری کریں!',
    enabled: true,
    priority: 'low',
    linkUrl: '/shop',
    order: 4,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
];

export const defaultTickerConfig: TickerConfig = {
  enabled: true,
  speedSeconds: TICKER_SPEED_PRESETS.medium,
  pauseOnHover: true,
  showLabel: true,
  labelText: 'UPDATES',
  items: DEFAULT_TICKER_ITEMS,
};

export function createDefaultTickerConfig(): TickerConfig {
  return {
    ...defaultTickerConfig,
    items: DEFAULT_TICKER_ITEMS.map((item) => ({ ...item })),
  };
}

export function clampTickerSpeed(value: number): number {
  if (!Number.isFinite(value)) return TICKER_SPEED_PRESETS.medium;
  return Math.min(MAX_TICKER_SPEED, Math.max(MIN_TICKER_SPEED, Math.round(value)));
}

/**
 * Only permit relative internal routes (single leading slash) or http/https URLs.
 */
export function isSafeTickerUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isExternalTickerUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

function parseDateBoundary(value: string | undefined, endOfDay: boolean): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const suffix = endOfDay ? 'T23:59:59.999' : 'T00:00:00.000';
  const ts = new Date(`${trimmed}${suffix}`).getTime();
  return Number.isNaN(ts) ? null : ts;
}

export function getTickerItemScheduleStatus(
  item: TickerItem,
  now: Date = new Date()
): TickerScheduleStatus {
  if (!item.enabled) return 'disabled';
  const nowMs = now.getTime();
  const startMs = parseDateBoundary(item.startDate, false);
  const endMs = parseDateBoundary(item.endDate, true);

  if (startMs !== null && nowMs < startMs) return 'scheduled';
  if (endMs !== null && nowMs > endMs) return 'expired';
  return 'active';
}

export function getVisibleTickerItems(
  config: TickerConfig,
  now: Date = new Date()
): TickerItem[] {
  if (!config.enabled) return [];
  return [...config.items]
    .filter(
      (item) =>
        item.text.trim().length > 0 &&
        getTickerItemScheduleStatus(item, now) === 'active'
    )
    .sort((a, b) => {
      const priorityDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (priorityDiff !== 0) return priorityDiff;
      const orderDiff = a.order - b.order;
      if (orderDiff !== 0) return orderDiff;
      return a.createdAt.localeCompare(b.createdAt);
    });
}

function isValidPriority(value: unknown): value is TickerPriority {
  return value === 'high' || value === 'normal' || value === 'low';
}

/**
 * Normalizes persisted localStorage ticker data (safe backward compatibility
 * for older store configs that predate the news ticker feature).
 */
export function normalizeTickerConfig(raw: unknown): TickerConfig {
  if (!raw || typeof raw !== 'object') {
    return createDefaultTickerConfig();
  }
  const obj = raw as Partial<TickerConfig>;
  const rawItems: unknown[] | null = Array.isArray(obj.items) ? obj.items : null;

  const normalizedItems: TickerItem[] =
    rawItems === null
      ? DEFAULT_TICKER_ITEMS.map((item) => ({ ...item }))
      : rawItems
          .filter((entry): entry is Partial<TickerItem> => Boolean(entry && typeof entry === 'object'))
          .map((entry, idx) => ({
            id: typeof entry.id === 'string' && entry.id.trim() ? entry.id : `ticker-${idx}-${Date.now()}`,
            text: typeof entry.text === 'string' ? entry.text : '',
            textUr: typeof entry.textUr === 'string' && entry.textUr.trim() ? entry.textUr : undefined,
            enabled: typeof entry.enabled === 'boolean' ? entry.enabled : true,
            priority: isValidPriority(entry.priority) ? entry.priority : 'normal',
            linkUrl:
              typeof entry.linkUrl === 'string' && isSafeTickerUrl(entry.linkUrl)
                ? entry.linkUrl.trim()
                : undefined,
            startDate:
              typeof entry.startDate === 'string' && entry.startDate.trim()
                ? entry.startDate.trim()
                : undefined,
            endDate:
              typeof entry.endDate === 'string' && entry.endDate.trim()
                ? entry.endDate.trim()
                : undefined,
            order: typeof entry.order === 'number' && Number.isFinite(entry.order) ? entry.order : idx,
            createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : SEED_TIMESTAMP,
            updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : SEED_TIMESTAMP,
          }));

  return {
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : defaultTickerConfig.enabled,
    speedSeconds: clampTickerSpeed(
      typeof obj.speedSeconds === 'number' ? obj.speedSeconds : defaultTickerConfig.speedSeconds
    ),
    pauseOnHover:
      typeof obj.pauseOnHover === 'boolean' ? obj.pauseOnHover : defaultTickerConfig.pauseOnHover,
    showLabel: typeof obj.showLabel === 'boolean' ? obj.showLabel : defaultTickerConfig.showLabel,
    labelText:
      typeof obj.labelText === 'string' && obj.labelText.trim()
        ? obj.labelText.trim()
        : defaultTickerConfig.labelText,
    items: normalizedItems,
  };
}
