# Product Requirements Document (PRD) — VELMORA

## 1. Executive Summary
**VELMORA** (`WEAR YOUR ELEGANCE.`) is a modern Pakistani clothing and fashion storefront offering curated menswear and womenswear. Built by rebranding and extending the existing e-commerce codebase, it preserves working catalog, cart, wishlist, WhatsApp ordering, and admin capabilities while adapting the experience for customers across Pakistan.

## 2. Business & Market Configuration
- **Brand Name**: VELMORA
- **Tagline**: `WEAR YOUR ELEGANCE.`
- **Primary Phone / WhatsApp**: `03420617217` (international: `+92 342 0617217` / `923420617217`)
- **Secondary Phone / WhatsApp**: `03230876011` (international: `+92 323 0876011` / `923230876011`)
- **Email**: `realfakharzaman9@gmail.com`
- **Market**: Pakistan (Nationwide — all 7 provinces/territories, major cities plus custom city entry)
- **Currency**: Pakistani Rupee (`PKR`, displayed as `Rs. 2,499`)
- **Language**: English (default), Urdu (`RTL`) toggle supported
- **Shipping Policy**: Default flat fee `Rs. 250`, free delivery over `Rs. 6,000`, optional city-specific shipping rates configurable in `src/data/config.ts` / `/admin`
- **Delivery Timeline**: `3–5 Business Days across Pakistan` via manual courier dispatch

## 3. Product Scope & Existing Catalog
Preserves the existing 12 real Pakistani garments across ladies' and gents' lines with authentic product imagery:
- **Ladies**: Bin Saeed Vol-213 Embroidered Dhanak with Velvet Shawl, Mother Care 3-Piece Printed Dhanak, Essa Collection Umang 3-Piece Unstitched Suit, printed lawn/unstitched textiles, and royal micro-velvet Palachi shawls.
- **Gents**: J. Asli Sona Kurta Shalwar, tailored waistcoats, Kamalia Khaddar & wash-and-wear fabrics, and handcrafted pure wool chadar/shadar shawls.
- **Catalog Capabilities**: Regular/sale PKR pricing, SKUs, gender/category filters, available sizes & colors, stock quantities, featured/new-arrival/best-seller flags, hover-to-zoom gallery + lightbox, quick view, and size guide.

## 4. Ordering, Payments & Customer Communications
- **Cash on Delivery (COD)**: Primary enabled payment method nationwide.
- **Bank Transfer (Manual Verification)**: Enabled with instructions to send payment receipt screenshot and order number via WhatsApp. *(Real bank account details still need to be configured.)*
- **JazzCash & Easypaisa**: Intentionally **disabled and marked unconfigured** until live merchant gateway credentials are supplied.
- **WhatsApp Integration**: Floating button, product-specific inquiries, cart/order modal, and post-order confirmation links via `wa.me`.
- **Order Confirmation**: Generates unique `VLM-YYYY-...` order numbers and renders a printable PKR invoice.
- **Newsletter**: VIP signup issuing code `VELMORA10`.

## 5. Current Scope Boundaries & Production Gaps
- **Client-Side Only Today**: Products, orders, config, cart, wishlist, language, and newsletter data are stored in browser `localStorage` (not synced across devices).
- **No Active Backend / Database**: `express`, `dotenv`, and `@google/genai` are present in `package.json` but unused.
- **No `/admin` Authentication**: Admin console is currently accessible without login and must be auth-gated once a real backend database is introduced.
- **No Live Courier APIs**: TCS, Leopards, M&P, Trax, and PostEx APIs are not connected; tracking IDs are managed manually.
- **Canonical Domain Pending**: Production domain alignment in `public/sitemap.xml` and `public/robots.txt` is deferred pending owner confirmation.
