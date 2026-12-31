# Rules & Constraints — VELMORA

## 1. Brand & Contact Integrity
- Always display **VELMORA** (uppercase) and tagline **WEAR YOUR ELEGANCE.** consistently.
- Official Contacts:
  - Primary Phone / WhatsApp: `03420617217` (`wa.me/923420617217`)
  - Secondary Phone / WhatsApp: `03230876011` (`wa.me/923230876011`)
  - Email: `realfakharzaman9@gmail.com`
- Always format prices in Pakistani Rupees (`Rs. X,XXX` / `PKR`) using `formatPKR`.
- Keep English as the default language while preserving the Urdu (`RTL`) language toggle.

## 2. Payment & Integration Honesty
- **Never simulate online payments** or display orders as paid/auto-dispatched without real verification.
- Keep **Cash on Delivery** as the primary enabled method and **Bank Transfer** strictly as manual receipt verification.
- Keep **JazzCash** and **Easypaisa** disabled (`enabled: false`, `configured: false`) until real merchant gateway credentials are supplied.
- Never invent bank account numbers, IBANs, social media URLs, or courier API integrations.
- Do not claim live courier booking APIs exist when tracking IDs are entered manually.

## 3. Data & Migration Preservation
- Preserve all existing working storefront, catalog, cart, wishlist, checkout, WhatsApp, admin, and language features.
- **Preserve legacy `fredos_*` `localStorage` read fallbacks** (`fredos_collection_cart_v1`, `fredos_collection_wishlist_v1`, `fredos_lang`, `fredos_newsletter_email`) until returning visitor migration is explicitly signed off.
- Do not delete images or components (e.g., `ProductGrid.tsx`, legacy assets in `public/images/`) without confirming references and getting owner approval.
- Keep `SafeImage.tsx` fallbacks intact (note `/images/hero.jpg` is currently referenced as the fallback for `imageAssets.hero`).

## 4. Architecture, Security & Deployment
- The app is currently a **client-side React SPA** using `localStorage` with **no backend database or authentication**. Do not present `/admin` as production-secured until real auth and server-side/database storage are implemented.
- Preserve `vercel.json` SPA routing compatibility (`/(.*) -> /index.html`).
- Keep `public/sitemap.xml` and `public/robots.txt` domain references unchanged until the final production domain is confirmed.
- Do not modify `metadata.json` name inside AI Studio (workspace constraint).
- Enforce Pakistani mobile validation (`03XXXXXXXXX` / `+923XXXXXXXXX`) and required garment size selection before adding sized items to the bag.
- Ensure responsive behavior from mobile (`375px`) through tablet and desktop (`1440px+`), keeping the floating WhatsApp button clear of controls and drawers.
