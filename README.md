# SmartShop — Reusable Multi-Category E-Commerce Template (`v1.0.0`)

A mobile-first, frontend-only, CSV-driven e-commerce storefront template with **WhatsApp Click-to-Chat** ordering, designed for independent local retail shops and **Netlify** static hosting.

> **Release Readiness Note (`v1.0.0` Template):**  
> This repository is **technically complete and verified as a reusable template**, with **sample store details and 47 sample Indian retail products**. It is **not** ready for live public deployment until a real shop replaces the placeholder configuration in `config/store-config.js`, replaces `public/data/products.csv` with real inventory and prices, and verifies real-device WhatsApp ordering.

---

## 1. Project Overview

SmartShop enables local retail shops to offer fast, clean, mobile-friendly product browsing and itemized WhatsApp ordering **without** a backend, database, user accounts, or online payment gateway.

Each shop runs as its **own separate deployment** with its own config, CSV catalog, WhatsApp number, and brand colors. It is **not** a multi-vendor marketplace.

### Project Structure

```text
SmartShop/
├── config/
│   └── store-config.js             # Single source of truth for shop details & theme
├── public/
│   ├── index.html                  # Main storefront page (Bootstrap 5 + OG/Twitter meta)
│   ├── 404.html                    # Standalone accessible 404 page
│   ├── robots.txt                  # Search engine crawl directives
│   ├── css/style.css               # Mobile-first custom styles & WCAG AA palette
│   ├── js/
│   │   ├── products.js             # RFC 4180 CSV parser, validation, filter & sort
│   │   ├── cart.js                 # localStorage cart synced to live CSV prices
│   │   ├── whatsapp.js             # WhatsApp message & wa.me URL generator
│   │   ├── checkout.js             # Customer form validation & confirmation flow
│   │   └── app.js                  # Safe DOM renderer, theming & event controller
│   ├── data/products.csv           # Single source of truth for products (sample data)
│   └── images/
│       ├── logo.svg                # Sample store logo & favicon
│       ├── placeholder-product.svg # Automatic fallback for missing images
│       ├── hero-essentials.jpg     # Optimized 16:9 hero banner (59.2 KB)
│       ├── promo-cleaning.jpg      # Optimized 16:9 promo banner (52.7 KB)
│       ├── promo-snacks.jpg        # Optimized 16:9 promo banner (85.3 KB)
│       └── products/               # 47 starter SVG packshots (replace with real photos)
├── templates/
│   └── products-template.csv       # Blank CSV blueprint (not published on Netlify)
├── scripts/
│   ├── build.js                    # Validates config/CSV/theme & syncs public/config/
│   ├── serve.js                    # Zero-dependency local dev server
│   └── generate-product-svgs.js    # Utility used to generate starter sample SVGs
├── tests/
│   ├── unit.test.js                # 12 Node unit tests (zero external deps)
│   └── test_e2e.py                 # 12 Playwright Chromium E2E tests
├── netlify.toml                    # Build, publish, CSP & cache header config
├── package.json
└── README.md
```

---

## 2. Features

- **Dynamic CSV Catalog:** Loads all products, categories, counts, prices, Featured highlights, and Trending picks directly from `public/data/products.csv`.
- **Search, Filters & Sorting:** Multi-token search, category tiles & filter pills, Featured Only & In Stock toggles, price/name sorting, active filter chips, and empty search state.
- **Product Details Modal:** Full description, availability badge, quantity stepper, and direct add-to-cart.
- **Persistent Cart:** `localStorage` stores only `{ id, quantity }` and always recalculates subtotals and grand total from the latest CSV prices using integer-paise math. Out-of-stock/removed items are flagged and excluded from totals.
- **WhatsApp Click-to-Chat Ordering:** Validates customer name, 10-digit Indian mobile number (`+91` / spaces / `0` supported), delivery address, and optional notes. Opens `https://wa.me/<WHATSAPP_NUMBER>?text=<ENCODED_MESSAGE>` with the full itemized order — **never** clears the cart automatically until the customer explicitly confirms.
- **Mobile-First & Accessible:** Zero horizontal overflow across `320px`–`1440px`, sticky mobile cart bar, WCAG AA color contrast, `:focus-visible` outlines, `prefers-reduced-motion`, and 36px+ touch targets.
- **Security Hardening:** Safe DOM rendering (`createElement` / `textContent`, zero `innerHTML` with dynamic data), URL sanitization, RFC 4180 CSV validation, SRI hashes on all CDN assets, CSP & security headers in `netlify.toml`, and malformed-URL handling in `scripts/serve.js`.
- **SEO & Social Sharing:** `robots.txt`, standalone `404.html`, favicon, dynamic `<meta name="description">`, and Open Graph / Twitter Card metadata.

---

## 3. Requirements

- **Runtime for hosting:** Any static host (configured for **Netlify**). No server, database, or runtime dependencies.
- **Local development & build:** [Node.js](https://nodejs.org/) `>= 18.0.0` (tested on `v26.12.1`).
- **End-to-end tests (optional):** Python `3.x` with `playwright` installed (tested on Python `3.14.5`, headless Chromium).
- **No `npm install` packages required** — the project uses zero npm dependencies.

---

## 4. Installation

Clone or copy the template folder:

```bash
cd D:\Downloads\SmartShop
node -v   # confirm Node.js >= 18
```

No package installation is needed.

---

## 5. Local Development

Start the built-in zero-dependency dev server (required because browsers block `fetch('data/products.csv')` over `file://`):

```bash
npm start
```

Open **http://127.0.0.1:4173**.

- Edits to `public/data/products.csv` reflect immediately on refresh.
- Edits to `config/store-config.js` reflect immediately on refresh (mapped directly by `scripts/serve.js`).

> Alternative with Python: run `npm run build` first, then `python -m http.server 4173 --directory public`.

---

## 6. Store Configuration

Edit **only** `config/store-config.js` (never edit the generated `public/config/store-config.js`).

Configurable fields:
- `SHOP_NAME`, `OWNER_NAME`, `SHOP_ADDRESS`, `SHOP_PHONE`, `WHATSAPP_NUMBER`
- `SHOP_LOGO`, `SHOP_DESCRIPTION`, `TAGLINE`, `BUSINESS_HOURS`, `DELIVERY_NOTE`, `EMAIL` (optional; currently unused in UI)
- `CURRENCY` (`'INR'`), `CURRENCY_LOCALE` (`'en-IN'`)
- `THEME`: `{ BRAND_COLOR, BRAND_DARK_COLOR, MINT_COLOR }` (6-digit hex codes, validated at build and runtime)
- `CART_STORAGE_KEY`: per-shop `localStorage` key (default `'smartshop_cart_v1'`)

See [OWNER_SETUP_GUIDE.md](OWNER_SETUP_GUIDE.md) for exact field-by-field instructions.

---

## 7. CSV Product Management

Manage all products in `public/data/products.csv` with these 8 columns:

```csv
id,name,category,price,image,description,availability,featured
```

- Start a new shop catalog from `templates/products-template.csv`.
- Adding a new category name automatically generates its tile, filter pill, count, and footer shortcut — no code edits required.
- Wrap fields containing commas in double quotes (`"..."`) and save as **UTF-8 CSV**.
- Run `npm run build` after edits to validate every row.

See [PRODUCT_DATA_GUIDE.md](PRODUCT_DATA_GUIDE.md) for complete rules and examples.

---

## 8. Product Image Management

- Store local images under `public/images/products/` using lowercase kebab-case naming (e.g., `images/products/<brand-product-size>.jpg`).
- Recommended specs: square **1:1**, `600×600 px`, `.jpg`/`.webp`, under **150 KB** each.
- Missing or broken paths fall back automatically to `public/images/placeholder-product.svg`.
- Homepage banners in `public/images/` are optimized 16:9 progressive JPEGs (`hero-essentials.jpg`: 59.2 KB, `promo-cleaning.jpg`: 52.7 KB, `promo-snacks.jpg`: 85.3 KB).

See [ASSET_AUDIT.md](ASSET_AUDIT.md) for full asset inventory and replacement guidance.

---

## 9. WhatsApp Setup

Set `WHATSAPP_NUMBER` in `config/store-config.js` using country code + 10-digit mobile number with **no `+`, spaces, or dashes**:

```js
WHATSAPP_NUMBER: '91<10-digit-number>',
```

When a customer clicks **Place Order on WhatsApp**, SmartShop validates the cart and customer fields, formats the complete itemized order, opens `https://wa.me/<WHATSAPP_NUMBER>?text=<ENCODED_MESSAGE>`, displays the message preview with a **Copy Message** button (plus a gentle tip if URL exceeds 4,000 chars), and keeps the cart safely intact until the customer clicks **"I've Sent It — Clear Cart"**.

---

## 10. Testing

```bash
# Validate config, THEME hex colors, CSV, and sync public/config/
npm run build

# Run 12 Node unit tests (CSV, validation, URL sanitizer, cart math, WhatsApp)
npm run test:unit

# Run 12 Playwright Chromium E2E tests (UI, filters, cart, checkout, XSS, responsive)
npm run test:e2e
```

---

## 11. Netlify Deployment

`netlify.toml` is pre-configured:
- **Build command:** `node scripts/build.js`
- **Publish directory:** `public`
- **Headers:** `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, `no-store` for `products.csv` & `store-config.js`, caching for static assets.
- **404 page:** Netlify automatically serves `public/404.html` with HTTP `404`.

See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for Git-connected and manual Netlify Drop steps.

---

## 12. Multi-Shop Reuse

To launch a separate storefront for a different local retail shop, copy the template folder, remove `.git`, update `config/store-config.js` (including a unique `CART_STORAGE_KEY` and `THEME`), replace `public/data/products.csv` and images, customize promo banner copy in `public/index.html`, run tests, and deploy independently to its own Netlify site.

See [MULTI_SHOP_SETUP_GUIDE.md](MULTI_SHOP_SETUP_GUIDE.md) for the full workflow.

---

## 13. Known Limitations

- **Frontend-only / no order tracking backend:** Customers must manually tap **Send** inside WhatsApp; there is no database, inventory auto-deduction, or online payment gateway.
- **Sample data shipped in template:** Sample store identity, placeholder WhatsApp number (`919876543210`), placeholder `.example` email (unused in UI), and 47 sample products/SVG packshots must be replaced before live launch.
- **Social link previews require absolute URLs:** Update `og:image` / `twitter:image` in `public/index.html` to full `https://<live-domain>/images/hero-essentials.jpg` after deployment because crawlers do not run JavaScript.
- **Very large orders (`wa.me` URL length):** All 44 in-stock items at qty 2 generate a 7,384-char encoded URL; older mobile browsers may trim URLs above ~4,000 chars (mitigated by the **Copy Message** button and warning notice).
- **CDN dependency:** Bootstrap 5.3.3, Bootstrap Icons 1.11.3 (all with SHA-384 SRI hashes), and Google Fonts load from public CDNs.
- **Test assertions tied to sample fixtures:** Update expected shop name, WhatsApp number, and product count assertions in `tests/test_e2e.py` after loading a real store's data.

---

## Documentation Index

- [OWNER_SETUP_GUIDE.md](OWNER_SETUP_GUIDE.md) — field-by-field store config guide
- [PRODUCT_DATA_GUIDE.md](PRODUCT_DATA_GUIDE.md) — CSV inventory & image guide
- [MULTI_SHOP_SETUP_GUIDE.md](MULTI_SHOP_SETUP_GUIDE.md) — cloning for independent shops
- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) — Netlify deployment walkthrough
- [ASSET_AUDIT.md](ASSET_AUDIT.md) — image audit & optimization log
- [PRODUCTION_AUDIT.md](PRODUCTION_AUDIT.md) — Phase 2 security/a11y/data audit
- [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md) — pre-launch checklist
- [REUSABLE_TEMPLATE_AUDIT.md](REUSABLE_TEMPLATE_AUDIT.md) — Phase 5 reusability audit
- [RELEASE_NOTES.md](RELEASE_NOTES.md) — `v1.0.0` template release notes
- [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) — release & post-config checklist
- [FINAL_TEST_REPORT.md](FINAL_TEST_REPORT.md) — Phase 2 audit & test report
- [PHASE3_REPORT.md](PHASE3_REPORT.md) / [PHASE4_REPORT.md](PHASE4_REPORT.md) / [PHASE5_REPORT.md](PHASE5_REPORT.md) / [PHASE6_REPORT.md](PHASE6_REPORT.md)
