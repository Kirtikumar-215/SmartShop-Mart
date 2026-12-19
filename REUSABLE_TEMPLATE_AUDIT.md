# SmartShop — Reusable Multi-Shop Template Audit

**Audit Date:** 2026-12-19  
**Workspace:** `D:\Downloads\SmartShop`  
**Model:** Independent per-shop deployment template (**NOT** a multi-vendor marketplace, **NO** shared backend, **NO** shared customer data, **NO** cross-shop carts)

---

## 1. Centralized Configuration Coverage (`config/store-config.js`)

| Property | Dynamic Binding Location | Customizable Without Editing Code? | Status |
| :--- | :--- | :---: | :--- |
| `SHOP_NAME` | `<title>`, navbar, contact heading, footer, copyright, OG/Twitter titles, WhatsApp messages | Yes | Centralized (placeholder value still present) |
| `OWNER_NAME` | Contact section, footer | Yes | Centralized (placeholder value still present) |
| `SHOP_ADDRESS` | Contact section, footer | Yes | Centralized (placeholder value still present) |
| `SHOP_PHONE` | Top announcement bar, Contact section, footer, `tel:` links | Yes | Centralized (placeholder value still present) |
| `WHATSAPP_NUMBER` | Order `wa.me` URLs + Contact inquiry button | Yes | Centralized (sample `919876543210` still present) |
| `EMAIL` | Not currently rendered in `index.html` | Config only | Placeholder `.example` domain — replace or remove |
| `SHOP_LOGO` | Header logo, footer logo, favicon (with safe fallback) | Yes | Centralized (generic SVG mark) |
| `SHOP_DESCRIPTION` | Hero subtitle, footer bio, `<meta name="description">`, OG/Twitter descriptions | Yes | Centralized (generic copy) |
| `TAGLINE` | Navbar subtitle, footer subtitle, `<title>` | Yes | Centralized |
| `BUSINESS_HOURS` | Top bar, Contact section, footer | Yes | Centralized (generic hours) |
| `DELIVERY_NOTE` | Contact section | Yes | Centralized (generic note) |
| `CURRENCY` / `CURRENCY_LOCALE` | All prices, subtotals, grand totals, WhatsApp messages (`Intl.NumberFormat`) | Yes | Centralized (`INR` / `en-IN`) |
| `THEME` *(added Phase 5)* | `:root` `--brand`, `--brand-dark`, `--mint`, and `<meta name="theme-color">` | Yes (3 hex codes, validated) | Centralized |
| `CART_STORAGE_KEY` *(added Phase 5)* | Per-shop `localStorage` isolation key | Yes | Centralized (defaults to `smartshop_cart_v1`) |

---

## 2. Remaining Hardcoded / Shop-Specific Strings Audited

| File | Finding | Classification | Action Taken |
| :--- | :--- | :--- | :--- |
| `public/images/placeholder-product.svg` | Contained `"SmartShop Product"` text | Template brand leak | **FIXED** — changed to neutral `"Photo Unavailable"` |
| `public/js/app.js` | Fallback `CONFIG.SHOP_NAME \|\| 'SmartShop'` | Minor fallback literal | **FIXED** — changed to neutral `'Store'` |
| `public/js/app.js` | Promo jump buttons assumed `"Home Cleaning"` / `"Snacks & Food"` always exist | Cross-industry friction | **FIXED** — falls back gracefully to `'all'` if a custom shop's CSV omits that category |
| `public/index.html` | Two promotional banners reference grocery/cleaning copy & `data-jump-category` | Optional copy customization | Documented in `MULTI_SHOP_SETUP_GUIDE.md` |
| `public/index.html` | Generic OG/Twitter meta tags say `"SmartShop — Everyday Essentials Store"` before JS runs | Pre-JS social crawler fallback | Documented — update static tags + absolute `og:image` per live shop domain |
| `public/index.html` | Temporary footer notice `"Sample catalog prices must be updated before live launch."` | Pre-launch reminder | Documented — remove per live shop once real catalog is entered |
| `public/index.html` | `meta name="theme-color"` static initial value `#0E6F4E` | Pre-JS mobile chrome | Dynamically updated by `THEME.BRAND_COLOR` on load |
| `public/404.html` | Uses static default brand green (`#0e6f4e`) and neutral `"Store"` title | Standalone zero-JS page | Already shop-neutral; optionally match shop colors when cloning |
| `public/js/whatsapp.js` | Fallback `'SmartShop'` only if `CONFIG.SHOP_NAME` is blank | Defensive fallback | Safe; never appears when `SHOP_NAME` is configured |
| `public/data/products.csv` | 47 sample Indian grocery/personal-care rows | Sample catalog | Clearly marked sample data; replace per shop |
| `public/images/products/*.svg` | 47 sample SVG packshots | Sample graphics | Replace per shop with real product photos |

---

## 3. Product Catalog Reusability Verification

- **No JS changes needed for a new catalog:** `public/js/products.js` dynamically loads `data/products.csv`, derives categories and counts, builds filter pills, category tiles, footer shortcuts, search index, Trending picks, and Featured highlights strictly from CSV.
- **No JS changes needed for pricing/currency:** All prices and cart totals calculate from live CSV values using integer-paise math and `STORE_CONFIG.CURRENCY` / `CURRENCY_LOCALE`.
- **Template ready:** `templates/products-template.csv` (outside `public/`) provides a clean starter schema verified with `0` errors and `0` warnings.
- **Unknown category resilience:** Any new category name (e.g., `Bakery`, `Hardware`, `Medicines`, `Stationery`) automatically receives a fallback Bootstrap tag icon (`bi-tag`).

---

## 4. Isolation & Security Check for Multi-Shop Use

- **Zero shared customer data:** No backend, no database, no analytics, no third-party tracking.
- **Cart isolation:** Separate deployed domains/subdomains automatically isolate `localStorage` per browser origin; `CART_STORAGE_KEY` adds extra protection when testing multiple shop clones locally on the same `localhost` origin.
- **Build-time validation:** `scripts/build.js` validates required config keys, Indian WhatsApp number format, optional `THEME` hex colors (strict `/^#[0-9a-fA-F]{6}$/`), and every CSV row.
- **Runtime sanitization:** `app.js` validates `THEME` hex strings before writing CSS custom properties; all CSV/user strings render via `textContent` / `createElement`.
