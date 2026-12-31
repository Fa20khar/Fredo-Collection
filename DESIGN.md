# Design System & Visual Guidelines — VELMORA

## 1. Design Aesthetics & Visual Identity
**VELMORA** (`WEAR YOUR ELEGANCE.`) follows a refined editorial fashion aesthetic tailored for modern Pakistani menswear and womenswear. Layouts emphasize generous whitespace, strong typographic hierarchy, crisp product photography, minimal shadows, and restrained motion (respecting `prefers-reduced-motion`).

## 2. Official Color Palette (`src/index.css`)
| CSS Token | Hex | Role | Usage |
|---|---|---|---|
| `--color-emerald-primary` | `#064E3B` | Primary Brand | Primary CTAs, active accents, focus rings, scrollbar hover |
| `--color-emerald-deep` | `#022C22` | Deep Emerald | Dark hero/editorial bands, headers, high-contrast surfaces |
| `--color-gold-champagne` | `#D4AF37` | Champagne Gold | Logo on dark backgrounds, fine highlights, luxury accents |
| `--color-gold-soft` | `#C5A45A` | Soft Gold | Scrollbar thumb, subtle borders, secondary accents |
| `--color-gold-light` | `#E8D59E` | Light Gold | Delicate accents on deep emerald surfaces |
| `--color-luxury-black` | `#0B0B0B` | Primary Text | Body copy, headings, high-contrast ink |
| `--color-off-white` | `#F8F7F2` | Secondary Surface | Warm editorial bands, drawer/scrollbar track, soft cards |
| `--color-pure-white` | `#FFFFFF` | Primary Canvas | Main page background, product cards, printable invoices |
| `--color-muted-gray` | `#777777` | Secondary Text | Supporting descriptions, metadata, captions |
| `--color-border-hairline` | `#E6E3DA` | Hairline Borders | Dividers, form inputs, subtle card outlines |
| `--color-sale-crimson` | `#9B1C1C` | Sale Accent | Discount pricing and sale labels |

## 3. Logo & Typography
- **Logo (`BrandLogo.tsx`)**: Custom `V` monogram paired with an uppercase serif **VELMORA** wordmark — rendered in champagne gold (`#D4AF37`) on deep emerald/dark surfaces and deep emerald (`#022C22` / `#064E3B`) on light backgrounds. Campaign logo asset: `/images/velmora_logo.jpg`.
- **Headings (`--font-serif`)**: `Playfair Display`, fallback `Cormorant Garamond`, Georgia, serif.
- **Display (`--font-display`)**: `Cormorant Garamond`, fallback `Playfair Display`, Georgia, serif.
- **Body (`--font-sans`)**: `Manrope`, system-ui, -apple-system, sans-serif.
- **Numeric Values**: Tabular numerals (`tabular-nums`) for aligned PKR pricing (`Rs. X,XXX`), cart totals, and invoice columns.

## 4. Layout & Print Rules
- **3-Zone Sticky Header (`Navbar.tsx`)**: Brand wordmark, clean navigation links, and search/wishlist/bag controls with responsive mobile menu.
- **Editorial Restraint**: Avoid cluttered rounded pills for metadata, heavy gradients, or excessive drop shadows.
- **Contrast & Accessibility**: Ensure readable contrast over photography scrims, preserve accessible `:focus-visible` outlines (`2px solid #064E3B`), and honor `prefers-reduced-motion`.
- **Clean Invoice Printing**: `@media print` hides `<header>`, `<footer>`, and `.no-print` elements so `/order-confirmation/:orderNumber` prints cleanly on white backgrounds.
- **Authentic Media**: Uses real ladies' and gents' product photography stored under `/public/images/`, backed by `SafeImage.tsx` fallbacks.
