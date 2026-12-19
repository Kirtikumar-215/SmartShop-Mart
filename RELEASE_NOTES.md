# SmartShop Template — Release Notes (`v1.0.0`)

**Version:** `1.0.0` (Reusable Template Release — *not* a live production store deployment)  
**Release Preparation Date:** 2026-12-19  
**Workspace:** `D:\Downloads\SmartShop`  
**Package Name:** `smartshop-ecommerce`

> **Important:** `v1.0.0` marks the **technically verified reusable storefront template**. It ships intentionally with sample store details, a dummy WhatsApp number (`919876543210`), and 47 sample Indian retail products. Replace all sample data before deploying any live customer-facing store.

---

## Highlights

- **Frontend-Only Architecture:** HTML5, CSS3, Vanilla JavaScript, and Bootstrap 5.3.3 — zero backend, zero database, zero npm runtime dependencies, Netlify-ready static output.
- **Single-Source CSV Catalog:** `public/data/products.csv` drives all products, categories, counts, Featured highlights, Trending picks, search, sorting, availability, and pricing. Includes RFC 4180 parser, validation, duplicate-ID skipping, and `templates/products-template.csv`.
- **Single-Source Shop Config & Theming:** `config/store-config.js` centralizes store identity, contact info, WhatsApp number, currency/locale, `THEME` brand colors (validated 6-digit hex codes), and `CART_STORAGE_KEY` for per-shop local isolation.
- **Cart & WhatsApp Click-to-Chat Ordering:** `localStorage` stores only `{ id, quantity }` and always recalculates totals from live CSV prices using integer-paise math. Validates customer name, 10-digit Indian mobile number, address, and optional notes. Opens `https://wa.me/<number>?text=<encoded-message>` with full itemized order and requires explicit customer confirmation before clearing the cart.
- **Security & Robustness:** Safe DOM rendering (`createElement` / `textContent`, zero `innerHTML` with dynamic data), URL sanitizer, SHA-384 SRI hashes on Bootstrap CSS, JS, and Icons, `Content-Security-Policy` + security headers in `netlify.toml`, `no-store` caching on CSV/config, and malformed-URL handling (`HTTP 400`) in `scripts/serve.js`.
- **Accessibility & Mobile-First UX:** Verified zero horizontal overflow from `320px` to `1440px`, sticky mobile cart bar, WCAG AA contrast (`5.02:1+` on interactive controls), `:focus-visible` outlines, `prefers-reduced-motion`, 36px+ touch targets, dynamic `<meta name="description">`.
- **Media Optimization & SEO:** Progressive JPEG optimization reduced editorial banners from `1,495.1 KB` to `197.2 KB` (**−86.8%**); total `public/images/` dropped **−81.9%** (`1,584.6 KB → 286.7 KB`). Includes `public/robots.txt`, standalone `public/404.html`, favicon, and Open Graph / Twitter Card metadata.
- **Multi-Shop Reusable Documentation:** Complete suite of guides for owners, inventory editors, deployment, and independent multi-shop cloning.

---

## Phase Progression

- **Phase 1:** Full storefront application, CSV engine, 47 sample products, local assets, build/dev scripts, unit & Playwright E2E tests.
- **Phase 2:** Production readiness audit, SRI + CSP hardening, WCAG AA contrast fixes, `serve.js` crash fix, tap targets, reduced motion, build placeholder warnings.
- **Phase 3:** `OWNER_SETUP_GUIDE.md`, `PRODUCT_DATA_GUIDE.md`, secret scan, local Git initialization (`main`, initial commit `1e8367a`).
- **Phase 4:** Asset audit, banner optimization (−86.8%), `templates/products-template.csv`, `robots.txt`, `404.html`, OG/Twitter meta tags, `DEPLOYMENT_GUIDE.md`.
- **Phase 5:** `THEME` & `CART_STORAGE_KEY` centralization, white-label placeholder cleanup, promo-category fallback, `MULTI_SHOP_SETUP_GUIDE.md`, `REUSABLE_TEMPLATE_AUDIT.md`.
- **Phase 6:** Final project/Git review, finalized `README.md`, `RELEASE_NOTES.md`, `RELEASE_CHECKLIST.md`, `PHASE6_REPORT.md`, full regression verification.

---

## Known Limitations (Unchanged for `v1.0.0`)

- Sample store info, dummy WhatsApp number, unused `.example` `EMAIL`, and 47 sample products/SVG packshots are still present pending real owner data.
- No backend order tracking, inventory auto-deduction, or online payment gateway.
- Relative `og:image` must be converted to an absolute `https://` URL per live shop domain.
- Older mobile browsers may trim `wa.me` URLs over ~4,000 characters (mitigated with **Copy Message** button and `#longOrderNotice`).
- Test assertions in `tests/test_e2e.py` reference the sample catalog/config and should be updated for each live shop deployment.
