# Architecture Document — VELMORA

## 1. High-Level Technical Architecture
The application is currently a **client-side React Single Page Application (SPA)** built with Vite 8, React 19, TypeScript 7, Tailwind CSS v4, and React Router v7 (`BrowserRouter`), deployed as a static SPA on Vercel (`vercel.json` rewrite `/(.*) -> /index.html`).

```
                    ┌─────────────────────────┐
                    │     Vite React SPA      │
                    │  (React 19 + Router v7) │
                    └────────────┬────────────┘
                                 │
     ┌───────────────────────────┼───────────────────────────┐
     │                           │                           │
┌────▼──────────────┐   ┌────────▼───────────┐   ┌───────────▼──────────────┐
│  React Router     │   │  React Contexts    │   │  Static Data & Utils     │
│  11 Pages / 12    │   │  (Language, Store, │   │  (config, products,      │
│  Route Patterns   │   │   Cart, Wishlist)  │   │   categories, collections│
└───────────────────┘   └────────┬───────────┘   │   imageAssets, pakistan, │
                                 │               │   currency, whatsapp)    │
                        ┌────────▼───────────┐   └──────────────────────────┘
                        │  Browser           │
                        │  localStorage      │
                        │  (velmora_* keys + │
                        │   fredos_* legacy  │
                        │   read fallbacks)  │
                        └────────┬───────────┘
                                 │
                        ┌────────▼───────────┐
                        │  WhatsApp Click-   │
                        │  to-Chat (wa.me)   │
                        └────────────────────┘
```

### Backend, Database & Authentication Status
- **Not currently wired.** There is no active Express server, API route, database, or user authentication protecting `/admin`.
- `express`, `dotenv`, and `@google/genai` appear in `package.json` dependencies but are unused by the running application.
- Data entered in `/cart` or `/admin` is stored per-browser in `localStorage` and does not sync across devices.

## 2. Directory Structure
```
public/
├── favicon.svg / favicon.jpg
├── robots.txt / sitemap.xml    # Domain alignment deferred pending final confirmation
└── images/                     # 28 files (18 referenced, 10 unreferenced pending review)

src/
├── components/                 # 20 components
│   ├── AnnouncementBar.tsx     # Top bar with brand message, contact info & language toggle
│   ├── BrandLogo.tsx           # VELMORA V-monogram & uppercase serif wordmark
│   ├── CartDrawer.tsx          # Slide-out shopping bag with free shipping tracker
│   ├── FAQSection.tsx          # Searchable categorized FAQ accordion
│   ├── FeaturedCollections.tsx # Curated editorial collection cards
│   ├── Footer.tsx              # Brand footer, links, newsletter & policies
│   ├── Hero.tsx                # Full-bleed campaign hero with Shop Men / Shop Women CTAs
│   ├── Navbar.tsx              # Sticky 3-zone header with search, wishlist, cart & menu
│   ├── NewsletterSection.tsx   # VIP signup issuing VELMORA10 voucher code
│   ├── ProductCard.tsx         # Product card with badges, sizes, wishlist & quick add
│   ├── ProductGallery.tsx      # Hover-to-zoom gallery & fullscreen lightbox
│   ├── ProductGrid.tsx         # [Audit note: currently unused — 0 imports in src/]
│   ├── QuickViewModal.tsx      # Quick size/color selection & WhatsApp inquiry
│   ├── SafeImage.tsx           # Image wrapper with fallback handling
│   ├── ScrollToTop.tsx         # Scroll restoration on route change
│   ├── SearchModal.tsx         # Live catalog search modal
│   ├── ShopByCategory.tsx      # Ladies/Gents category explorer
│   ├── SizeGuideModal.tsx      # Ladies & Gents measurement guide (in/cm)
│   ├── WhatsAppFloatingButton.tsx # Fixed bottom-right WhatsApp launcher
│   └── WhatsAppOrderModal.tsx  # Prefilled WhatsApp ordering modal
├── context/                    # 4 React context providers
│   ├── LanguageContext.tsx     # en / ur toggle & RTL direction management
│   ├── StoreContext.tsx        # Products, orders, store config CRUD & persistence
│   ├── CartContext.tsx         # Bag state, quantities, subtotal & delivery calculation
│   └── WishlistContext.tsx     # Favorited product IDs
├── data/                       # 5 static/default data modules
│   ├── config.ts               # Default VELMORA config, contacts, shipping & payment flags
│   ├── products.ts             # Default 12-item catalog (Ladies & Gents)
│   ├── categories.ts           # Category definitions
│   ├── collections.ts          # Curated collection definitions
│   └── imageAssets.ts          # Centralized image paths and fallbacks
├── pages/                      # 11 page components
│   ├── Home.tsx                # /
│   ├── Shop.tsx                # /shop
│   ├── ProductDetails.tsx      # /product/:id
│   ├── CartPage.tsx            # /cart (bag + full Pakistan checkout)
│   ├── OrderConfirmation.tsx   # /order-confirmation/:orderNumber (printable invoice)
│   ├── WishlistPage.tsx        # /wishlist
│   ├── About.tsx               # /about
│   ├── Contact.tsx             # /contact
│   ├── Support.tsx             # /support and /faqs
│   ├── Admin.tsx               # /admin (unauthenticated client-side console)
│   └── NotFound.tsx            # *
├── utils/                      # 3 utility modules
│   ├── currency.ts             # PKR formatter (Rs. X,XXX)
│   ├── pakistan.ts             # Provinces, cities & Pakistani phone validation helpers
│   └── whatsapp.ts             # wa.me dynamic link builder
├── App.tsx                     # Provider tree & route definitions
├── main.tsx                    # React DOM entry point
└── index.css                   # Tailwind v4 @theme tokens, typography & print styles
```

## 3. Routes (`src/App.tsx`)
| Path | Component | Purpose |
|---|---|---|
| `/` | `Home` | Editorial landing page |
| `/shop` | `Shop` | Filterable, sortable catalog |
| `/product/:id` | `ProductDetails` | Product showcase, gallery zoom, specs |
| `/cart` | `CartPage` | Shopping bag & Pakistan checkout |
| `/order-confirmation/:orderNumber` | `OrderConfirmation` | Order summary, printable invoice, WhatsApp link |
| `/wishlist` | `WishlistPage` | Saved items |
| `/about` | `About` | Brand story & philosophy |
| `/contact` | `Contact` | Contact numbers, email, WhatsApp launcher |
| `/support`, `/faqs` | `Support` | FAQs, shipping & exchange info |
| `/admin` | `Admin` | Local store management console (no auth) |
| `*` | `NotFound` | 404 fallback |

## 4. Client-Side Storage Keys (`localStorage`)
| Store | Primary Key | Legacy Read Fallback (Preserved) |
|---|---|---|
| Products | `velmora_products_v1` | — |
| Orders | `velmora_orders_v1` | — |
| Store Config | `velmora_config_v1` | — |
| Cart | `velmora_cart_v1` | `fredos_collection_cart_v1` |
| Wishlist | `velmora_wishlist_v1` | `fredos_collection_wishlist_v1` |
| Language | `velmora_lang` | `fredos_lang` |
| Newsletter Email | `velmora_newsletter_email` | `fredos_newsletter_email` |
| Newsletter Metadata | `velmora_newsletter_pref`, `velmora_newsletter_date` | — |

Legacy `fredos_*` keys are intentionally retained on read so returning customers keep their saved bag, wishlist, language preference, and newsletter state.

## 5. Checkout & WhatsApp Flow
- **Cart & Checkout (`/cart`)**: Validates full name, Pakistani phone (`03XXXXXXXXX` / `+923XXXXXXXXX`), province, city, and street address. Computes shipping via `computeDeliveryFee()` (free over `Rs. 6,000`, city-specific override support, otherwise `Rs. 250`).
- **Payment Methods**: Only **COD** and **Bank Transfer (manual verification)** are enabled. **JazzCash** and **Easypaisa** remain disabled (`enabled: false`, `configured: false`).
- **Order Confirmation**: Generates a `VLM-YYYY-...` order number, saves the order in `StoreContext` (`localStorage`), redirects to `/order-confirmation/:orderNumber`, and offers printable invoicing plus a prefilled `https://wa.me/923420617217?text=...` confirmation link.
- **Secondary Number**: `03230876011` (`923230876011`) is configured as the secondary phone/WhatsApp contact.
