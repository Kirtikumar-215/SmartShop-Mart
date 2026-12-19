# SmartShop — Production Readiness Audit

**Audit Date:** 2026-12-19  
**Workspace:** `D:\Downloads\SmartShop`  
**Architecture:** Static frontend only (HTML5, CSS3, Vanilla JS, Bootstrap 5, CSV catalog, WhatsApp Click-to-Chat, Netlify)  
**Overall Deployment Status:** **NOT READY FOR PRODUCTION** — **3 CRITICAL blockers** remain that require real shop-owner data before deploying live.

---

## Executive Summary

Technically, the SmartShop codebase, CSV pipeline, cart calculation logic, WhatsApp ordering flow, XSS protections, Netlify configuration, and mobile/desktop responsiveness are **healthy and verified**. All 12 unit tests and all 12 Playwright end-to-end tests pass with zero console or page errors.

During this audit, several safe technical, security, and accessibility issues were discovered and fixed immediately (SRI hash on Bootstrap Icons, CSP header in `netlify.toml`, `serve.js` malformed-URL crash guard, WCAG AA color contrast fixes, mobile tap-target and keyboard focus improvements, dynamic `<meta name="description">`, large-order WhatsApp notice, and build-time placeholder warnings).

However, **placeholder store identity, a sample WhatsApp number, and sample catalog pricing/artwork** are still present. Do **not** deploy to production until every `CRITICAL` finding below is resolved by the shop owner.

---

## Findings Summary by Severity

| Severity | Open (Owner Action Required) | Fixed During Audit | Total |
| :--- | :---: | :---: | :---: |
| **CRITICAL** | 3 | 0 | 3 |
| **HIGH** | 2 | 1 | 3 |
| **MEDIUM** | 3 | 4 | 7 |
| **LOW** | 2 | 3 | 5 |

---

## CRITICAL Findings (Production Blockers)

### C-01 — Placeholder WhatsApp Number Configured
- **File:** `config/store-config.js` (`WHATSAPP_NUMBER: '919876543210'`)
- **Status:** **OPEN — OWNER ACTION REQUIRED**
- **Risk:** Live customer orders would be routed to a dummy sample number instead of the shop.
- **Required Fix:** Replace with the real shop WhatsApp Business/mobile number using Indian country code format without `+`, spaces, or dashes (e.g., `91XXXXXXXXXX`). Test an end-to-end WhatsApp message from a real phone before launch.

### C-02 — Placeholder Shop Identity & Contact Details
- **File:** `config/store-config.js`
  - `SHOP_NAME: 'SmartShop Mart'`
  - `OWNER_NAME: 'Rajesh Patel'`
  - `SHOP_ADDRESS: 'Shop 12, Shanti Complex, Navrangpura, Ahmedabad, Gujarat 380009'`
  - `SHOP_PHONE: '+91 98765 43210'`
  - `EMAIL: 'hello@smartshopmart.example'` (placeholder `.example` domain)
  - `BUSINESS_HOURS` and `DELIVERY_NOTE` should also be confirmed against actual store policy.
- **Status:** **OPEN — OWNER ACTION REQUIRED**
- **Risk:** Customers would see fictional contact details, address, owner name, and email domain.
- **Required Fix:** Replace all fields with verified store details. Rebuild via `npm run build` so `public/config/store-config.js` updates (or let Netlify run `node scripts/build.js` on deploy).

### C-03 — Sample Product Catalog, Prices & Stock Status
- **File:** `public/data/products.csv` (47 sample records, ₹28–₹340)
- **Status:** **OPEN — OWNER ACTION REQUIRED**
- **Risk:** Live customers could order items at incorrect sample prices or unavailable stock states (currently 44 `In Stock`, 3 `Out of Stock`: `P019`, `P034`, `P045`).
- **Required Fix:** Replace all 47 rows with real inventory, live selling prices, accurate `In Stock` / `Out of Stock` availability, and intended `featured` items.

---

## HIGH Findings

### H-01 — Git Repository Not Initialized
- **Location:** `D:\Downloads\SmartShop\` (no `.git/` folder found)
- **Status:** **OPEN — OWNER ACTION REQUIRED**
- **Impact:** Netlify continuous Git deployment cannot run until the project is initialized, committed, and pushed to GitHub/GitLab/Bitbucket.
- **Note:** `.gitignore` is properly configured (`public/config/`, `node_modules/`, `.netlify/`, `tests/screenshots/`, etc. are already ignored).

### H-02 — Sample SVG Packshots Instead of Real Product Photos
- **Location:** `public/images/products/*.svg` (47 generated vector packshots)
- **Status:** **OPEN — RECOMMENDED BEFORE LAUNCH**
- **Impact:** While all 47 SVG packshots load crisply with zero broken links or copyright issues, real store photos increase customer trust and conversion.
- **Action:** Replace with optimized square 1:1 `.jpg`/`.webp` photos following the naming convention in `README.md` (`images/products/<slug>.jpg`) and update the `image` column in `products.csv`.

### H-03 — Missing `Content-Security-Policy` Header & Bootstrap Icons SRI Hash
- **Files:** `netlify.toml`, `public/index.html`
- **Status:** **FIXED**
- **What Changed:**
  - Added a strict `Content-Security-Policy` header in `netlify.toml` allowing only `'self'`, jsDelivr CDN (Bootstrap CSS/JS/Icons), Google Fonts, `https:`/`data:` images, `object-src 'none'`, `frame-ancestors 'self'`, and `form-action 'self' https://wa.me`.
  - Added the verified SHA-384 `integrity` attribute (`sha384-XGjxtQfXaH2tnPFa9x+ruJTuLE3Aa6LhHSWRr1XeTyhezb4abCG4ccI5AkVDxqC+`) to the Bootstrap Icons 1.11.3 CDN stylesheet.

---

## MEDIUM Findings

### M-01 — Editorial Banner JPEG Sizes (1.46 MB Combined)
- **Files:** `public/images/hero-essentials.jpg` (474 KB), `promo-cleaning.jpg` (460 KB), `promo-snacks.jpg` (561 KB) — representing ~91% of the 1.69 MB `public/` payload.
- **Status:** **OPEN**
- **Impact:** Slower First/Largest Contentful Paint on 3G/4G mobile connections.
- **Recommendation:** Compress banners to WebP or optimized JPEG (~100–160 KB each) while preserving visual quality. Left untouched during audit to avoid unintended visual degradation.

### M-02 — Unused `EMAIL` Field in `store-config.js`
- **File:** `config/store-config.js` (`EMAIL: 'hello@smartshopmart.example'`)
- **Status:** **OPEN**
- **Impact:** Configured in `store-config.js` but not rendered in `index.html`. Either wire it to the Contact/Footer section with a real email address or remove it from `store-config.js`.

### M-03 — Very Large Orders Can Produce Long `wa.me` URLs
- **Verification:** Stress-tested all 44 in-stock items at qty 2 → message length **4,232 chars**, encoded `https://wa.me/...` URL length **7,384 chars**.
- **Status:** **MITIGATED (FIXED)**
- **Impact:** Some older mobile browsers or WhatsApp redirect proxies can trim `wa.me` URLs longer than ~4,000 characters.
- **What Changed:** Added a non-blocking warning notice (`#longOrderNotice`) on the confirmation screen whenever the encoded URL exceeds 4,000 characters, guiding the customer to use **Copy Message** if WhatsApp trims any text. Messages are never truncated.

### M-04 — WCAG AA Color Contrast Below 4.5:1 on Two Accent Controls
- **File:** `public/css/style.css`
- **Status:** **FIXED**
- **Findings:** White text on `#1fa855` (WhatsApp button: 3.09:1), `#168a45` (hover: 4.42:1), and `#d97706` (cart count badge: 3.19:1) failed WCAG AA normal-text contrast.
- **What Changed:** Darkened `--whatsapp` to `#12803e` (**5.02:1**), `--whatsapp-dark` to `#0e6631` (**7.09:1**), and `.cart-badge` to `#b45309` (**5.02:1**).

### M-05 — Local Dev Server Uncaught `URIError` on Malformed URLs
- **File:** `scripts/serve.js`
- **Status:** **FIXED**
- **Issue:** Sending a malformed percent-encoded path (e.g., `/%E0%A4%A`) threw an uncaught `URIError` inside `decodeURIComponent()`.
- **What Changed:** Wrapped in `try/catch` to return `HTTP 400 Bad Request` cleanly. Verified live (`400` returned, subsequent `200` healthy).

### M-06 — Pre-Launch Placeholder Config Warning Missing in Build
- **File:** `scripts/build.js`
- **Status:** **FIXED**
- **What Changed:** `npm run build` now emits a prominent `PRE-LAUNCH WARNING` listing any remaining sample values (`WHATSAPP_NUMBER`, `OWNER_NAME`, `SHOP_NAME`, `.example` email).

### M-07 — Mobile Footer Disclaimer Mentions Sample Prices
- **File:** `public/index.html` (`"Sample catalog prices must be updated before live launch."`)
- **Status:** **OPEN — OWNER ACTION REQUIRED**
- **Action:** Update or remove that footer note once real prices and inventory are loaded in `public/data/products.csv`.

---

## LOW Findings

### L-01 — Static `<meta name="description">` Not Synced to `STORE_CONFIG`
- **File:** `public/js/app.js`
- **Status:** **FIXED** — `applyStoreConfig()` now dynamically updates `<meta name="description">` from `STORE_CONFIG.SHOP_DESCRIPTION`.

### L-02 — Mobile Tap Target Height on "View Details" Button (24px)
- **File:** `public/css/style.css`
- **Status:** **FIXED** — increased `.btn-details` `min-height` to `36px` with centered flex alignment.

### L-03 — Missing Explicit `:focus-visible` Outlines & `prefers-reduced-motion`
- **File:** `public/css/style.css`
- **Status:** **FIXED** — added keyboard `:focus-visible` outline rings for custom interactive controls and a `@media (prefers-reduced-motion: reduce)` rule.

### L-04 — Static Footer Note / Local CSV Backup Reminder
- **Status:** **OPEN (Advisory)** — keep a backup copy of `public/data/products.csv` before bulk Excel edits, and save as UTF-8 CSV (without losing double quotes on fields with commas).

### L-05 — No Custom `404.html` / `robots.txt` / Open Graph Tags
- **Status:** **OPEN (Optional Enhancement)** — adding `public/404.html`, `public/robots.txt`, and `og:title`/`og:image` tags improves link previews when sharing the storefront URL on WhatsApp.

---

## Verification of Core Architecture Requirements

| Check | Result | Notes |
| :--- | :---: | :--- |
| Centralized config (`config/store-config.js`) | PASS | Byte-identical SHA-256 sync with `public/config/store-config.js` |
| Hardcoded shop details in HTML/JS | PASS | 0 occurrences of sample name/owner/address/phone/WhatsApp in `public/` |
| CSV catalog integrity (all 47 rows) | PASS | 0 warnings, 0 errors, 0 duplicate IDs/names, 10 categories, ₹28–₹340 |
| Image assets integrity | PASS | 47/47 product SVGs exist, 0 missing images, 0 orphaned SVGs |
| SVG XSS safety scan | PASS | 0 hits for `<script`, `onload=`, `onerror=`, `javascript:` |
| JS XSS safety scan | PASS | 0 actual `innerHTML`/`outerHTML`/`document.write`/`eval()`/`new Function` calls |
| `target="_blank"` safety | PASS | All external links include `rel="noopener noreferrer"` |
| Cart price source of truth | PASS | Only `{ id, quantity }` persisted in `localStorage`; recalculated from live CSV |
| Manual WhatsApp confirmation flow | PASS | Cart is never cleared automatically when WhatsApp opens |
| Netlify build & cache headers | PASS | `publish = "public"`, `command = "node scripts/build.js"`, `no-store` for CSV & config |
| `.gitignore` coverage | PASS | Excludes `public/config/`, `node_modules/`, `.netlify/`, `tests/screenshots/` |
