# Tasks & Implementation Tracker — VELMORA

## Completed Milestones

- [x] **Core Application Rebrand to VELMORA**
  - [x] Replaced brand identity with **VELMORA** (`WEAR YOUR ELEGANCE.`), `BrandLogo.tsx` V-monogram wordmark, and VELMORA campaign imagery (`velmora_logo.jpg`, `velmora_hero.jpg`, `velmora_atelier.jpg`).
  - [x] Applied official palette in `src/index.css`: Emerald `#064E3B`, Deep Emerald `#022C22`, Champagne Gold `#D4AF37`, Soft Gold `#C5A45A`, Luxury Black `#0B0B0B`, Off White `#F8F7F2`, White `#FFFFFF`, Muted Gray `#777777`.
  - [x] Updated typography to `Playfair Display`, `Cormorant Garamond`, and `Manrope`.
  - [x] Updated contact details (`03420617217`, `03230876011`, `realfakharzaman9@gmail.com`) and newsletter voucher code (`VELMORA10`).
  - [x] Updated `index.html`, favicons (`favicon.svg`, `favicon.jpg`), and `@media print` invoice styling.

- [x] **Pakistan Market Adaptation**
  - [x] `src/utils/pakistan.ts`: All 7 provinces/territories, major cities plus custom city entry, and `03XXXXXXXXX` / `+923XXXXXXXXX` phone validation.
  - [x] `src/data/config.ts`: PKR configuration, free shipping over `Rs. 6,000`, city-specific shipping rate support, COD primary, Bank Transfer manual verification, JazzCash/Easypaisa honestly disabled.
  - [x] `OrderConfirmation.tsx`: Unique `VLM-YYYY-...` order numbers, printable PKR invoice, and WhatsApp order confirmation link.

- [x] **Storefront, Catalog & Management Features**
  - [x] 12 real ladies' and gents' garments with authentic photography under `public/images/`.
  - [x] `ProductGallery.tsx` hover-to-zoom magnification lens and fullscreen lightbox.
  - [x] Search modal, filters, sorting, wishlist, quick view modal, size guide (in/cm), searchable FAQs, English/Urdu (`RTL`) toggle, and floating/contextual WhatsApp links.
  - [x] `StoreContext.tsx` & `Admin.tsx`: Local products CRUD & reset, orders management with manual courier tracking IDs, customer history, settings editor, and sales reports.
  - [x] Legacy `fredos_*` `localStorage` read fallbacks preserved for returning customers.

- [x] **Step 1: Documentation Cleanup & Code/Asset Audit**
  - [x] Updated `README.md`, `ARCHITECTURE.md`, `DESIGN.md`, `PRD.md`, `RULES.md`, `TASKS.md`, and `MEMORY.md` to match VELMORA and the actual codebase.
  - [x] Audited `src/components/ProductGrid.tsx`: confirmed **unused** (0 imports in `src/`); retained pending confirmation.
  - [x] Audited all 28 files in `public/images/`: 18 referenced, **10 unreferenced** (`fredos_logo.jpg`, `logo.png`, and 8 timestamped legacy images); none deleted pending confirmation.

- [x] **Step 2: Production Domain Preparation (`https://velmora.pk`)**
  - [x] Audited all domain references (zero remaining `fredo-collection` / `vercel.app` references in code or public assets).
  - [x] Verified `public/sitemap.xml` uses `https://velmora.pk` for all 7 public routes.
  - [x] Updated `public/robots.txt` to absolute `Sitemap: https://velmora.pk/sitemap.xml` and disallowed `/wishlist` and `/order-confirmation/`.
  - [x] Added `<link rel="canonical">`, `og:url`, absolute `og:image`/`twitter:image`, and JSON-LD `url`/`telephone`/`email` in `index.html`.
  - [x] Synced canonical URL and `og:url` dynamically on SPA route changes in `src/components/ScrollToTop.tsx`.

## Pending / Next Steps (Awaiting Approval & Details)
- [ ] Confirm whether to remove unused `src/components/ProductGrid.tsx` and the 10 unreferenced assets in `public/images/`.
- [ ] Connect `velmora.pk` in Vercel project settings, configure DNS records, verify SSL certificate issuance, and submit `https://velmora.pk/sitemap.xml` in Google Search Console.
- [ ] Replace placeholder Bank Transfer details (`bankName`, `accountTitle`, `accountNumber`, `iban`) and add social media URLs.
- [ ] Configure city-specific shipping rates if required.
- [ ] Add persistent backend database & authentication to protect `/admin` and sync orders across devices.
- [ ] Enable JazzCash / Easypaisa or courier APIs only after live merchant credentials are provided.
- [ ] Optional manual update of `metadata.json` (`"name"`) outside AI Studio if desired.
