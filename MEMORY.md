# Project Memory & Knowledge Bank — VELMORA

## 1. Brand Identity & Contact Baseline
- **Brand Name**: VELMORA
- **Tagline**: `WEAR YOUR ELEGANCE.`
- **Primary Phone / WhatsApp**: `03420617217` (`https://wa.me/923420617217`)
- **Secondary Phone / WhatsApp**: `03230876011` (`https://wa.me/923230876011`)
- **Official Email**: `realfakharzaman9@gmail.com`
- **Market**: Pakistan (Nationwide, all 7 provinces/territories)
- **Currency**: `PKR` (formatted as `Rs. X,XXX` via `src/utils/currency.ts`)
- **Delivery Policy**: Default `Rs. 250`, free over `Rs. 6,000`, `3–5 Business Days across Pakistan` (city-specific overrides supported)
- **Newsletter Voucher**: `VELMORA10`

## 2. Current Technical Baseline
- **Stack**: React 19 + Vite 8 + TypeScript 7 + Tailwind CSS v4 (`@tailwindcss/vite`) + React Router v7 (`BrowserRouter`) + `lucide-react` + `motion`.
- **Deployment**: Static SPA on Vercel (`vercel.json` rewrite `/(.*) -> /index.html`).
- **Persistence**: Client-side browser `localStorage` (`velmora_*` keys). Legacy read fallbacks preserved: `fredos_collection_cart_v1`, `fredos_collection_wishlist_v1`, `fredos_lang`, `fredos_newsletter_email`.
- **Backend / Database / Auth**: **None currently wired.** (`express`, `dotenv`, `@google/genai` exist in `package.json` but are unused.) `/admin` is unauthenticated.
- **State Providers**: `LanguageProvider`, `StoreProvider`, `CartProvider`, `WishlistProvider`.
- **Pages**: 11 page files across 12 route patterns (`/`, `/shop`, `/product/:id`, `/cart`, `/order-confirmation/:orderNumber`, `/wishlist`, `/about`, `/contact`, `/support`, `/faqs`, `/admin`, `*`).

## 3. Design Tokens (`src/index.css`)
- **Palette**: `#064E3B` (primary emerald), `#022C22` (deep emerald), `#D4AF37` (champagne gold), `#C5A45A` (soft gold), `#E8D59E` (light gold), `#0B0B0B` (luxury black), `#F8F7F2` (off white), `#FFFFFF` (white), `#777777` (muted gray), `#E6E3DA` (hairline border), `#9B1C1C` (sale crimson).
- **Fonts**: `Playfair Display` (serif headings), `Cormorant Garamond` (display), `Manrope` (body).

## 4. Known Open Items & Audit Notes
- **Unused Component (retained pending confirmation)**: `src/components/ProductGrid.tsx` (0 imports in `src/`).
- **Unused Images in `public/images/` (10 of 28, retained pending confirmation)**: `fredos_logo.jpg`, `logo.png`, `gents_kurta_shalwar_1791770727089.jpg`, `gents_waistcoat_suit_1791770756076.jpg`, `hero_editorial_pakistani_1791770700977.jpg`, `ladies_embroidered_suit_1791770714880.jpg`, `ladies_printed_lawn_1791770740917.jpg`, `ladies_velvet_shawl_1791770817343.jpg`, `mens_cotton_kurta_1791770830065.jpg`, `mens_wool_shawl_1791770803872.jpg`.
- **Active Fallback Asset (keep)**: `public/images/hero.jpg` (used as fallback in `src/data/imageAssets.ts`).
- **Official Production Domain**: `https://velmora.pk` (configured in app SEO/sitemap/robots; DNS connection, Vercel domain verification, and SSL remain pending).
- **Pending Merchant Inputs**: Real Bank Transfer details, social media URLs, custom city shipping rates (if any), and DNS/SSL setup for `velmora.pk`.
- **Payment Honesty**: COD and manual Bank Transfer enabled; JazzCash & Easypaisa disabled/unconfigured until merchant credentials are provided; no live courier APIs connected.
- **Metadata Note**: `metadata.json` still has `"name": "Fredo's Collection"` due to workspace rules prohibiting renaming `metadata.json`.
