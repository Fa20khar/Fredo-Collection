# VELMORA — Modern Pakistani Clothing & Fashion Storefront

**WEAR YOUR ELEGANCE.**

A responsive e-commerce storefront for **VELMORA**, offering curated ladies' and gents' Pakistani ethnic and contemporary fashion with nationwide delivery across Pakistan.

## Brand Details
- **Brand**: VELMORA
- **Tagline**: `WEAR YOUR ELEGANCE.`
- **Primary Phone / WhatsApp**: `03420617217` (`+92 342 0617217` / `wa.me/923420617217`)
- **Secondary Phone / WhatsApp**: `03230876011` (`+92 323 0876011` / `wa.me/923230876011`)
- **Email**: `realfakharzaman9@gmail.com`
- **Market**: Pakistan (Nationwide)
- **Currency**: Pakistani Rupee (`PKR` / `Rs.`)
- **Language**: English (default) with Urdu (`RTL`) toggle

## Key Features
- **Editorial Storefront**: VELMORA announcement bar, hero banner with dual Men/Women CTAs, category showcase, curated collections, brand story, and newsletter signup (`VELMORA10`).
- **Catalog & Filtering (`/shop`)**: Department, category, price range, size, in-stock filtering, live search modal, and multi-criteria sorting across 12 authentic ladies' and gents' garments.
- **Product Details (`/product/:id`)**: Hover-to-zoom `ProductGallery` with fullscreen lightbox, size/color selection with validation, fabric/care details, size guide modal (inches/cm), delivery estimates, and related items.
- **Shopping Bag & Wishlist (`/cart`, `/wishlist`)**: Slide-out `CartDrawer`, full Cart & Pakistan Checkout page, quantity steppers, free-shipping progress tracker (free over `Rs. 6,000`), and `localStorage` persistence.
- **Pakistan Checkout & Order Confirmation (`/cart`, `/order-confirmation/:orderNumber`)**:
  - Covers all 7 provinces/territories, major Pakistani city suggestions plus custom city entry.
  - Validates Pakistani mobile numbers (`03XXXXXXXXX` / `+923XXXXXXXXX`).
  - Supports **Cash on Delivery** (primary) and **Bank Transfer** (manual receipt verification; merchant bank details still pending configuration).
  - **JazzCash** and **Easypaisa** are honestly disabled until live merchant credentials are provided.
  - Generates unique `VLM-YYYY-...` order numbers with a printable PKR invoice and WhatsApp confirmation link.
- **WhatsApp Ordering**: Floating WhatsApp contact button, product-specific inquiry with size/color, order modal, and order confirmation chat links using the configurable business number.
- **Admin Console (`/admin`)**: Client-side catalog CRUD and reset, order management with manual courier tracking IDs, customer history derived from real orders, business settings editor, and sales reports. *(No authentication or backend database is currently wired.)*
- **Customer Support (`/support`, `/faqs`, `/contact`, `/about`)**: Searchable categorized FAQs, shipping and exchange policies, brand story, and contact page.

## Tech Stack & Current Architecture
- **Frontend**: React 19, TypeScript 7, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, `lucide-react`, `motion`.
- **Persistence**: Browser `localStorage` (`velmora_*` keys, retaining legacy `fredos_*` read fallbacks for returning visitors).
- **Backend / Database / Auth**: None currently wired. `express`, `dotenv`, and `@google/genai` are listed in `package.json` but unused by the app.
- **Deployment**: Static SPA on Vercel via `vercel.json` rewrite (`/(.*) -> /index.html`).

## Setup & Scripts
```bash
npm install
npm run dev      # Vite dev server on port 3000
npm run lint     # TypeScript check (tsc --noEmit)
npm run build    # Production build to dist/
npm run preview  # Preview built app locally
```

## Notes
- Bank transfer details in `src/data/config.ts` are placeholders until real merchant banking information is supplied.
- Live courier APIs (TCS, Leopards, M&P, Trax, PostEx) are not connected; tracking IDs are entered manually in `/admin`.
- `/admin` has no login protection and orders stored in `localStorage` are scoped to the user's browser until a backend database and authentication are added.
