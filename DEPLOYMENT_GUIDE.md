# SmartShop — Netlify Deployment Guide

> **Pre-Deployment Gate:** Do **not** deploy publicly until every **CRITICAL** item in `PRODUCTION_AUDIT.md` (`C-01`, `C-02`, `C-03`) is replaced with your real shop details, real WhatsApp number, and real product catalog, and `npm run build` prints **0 `PRE-LAUNCH WARNING` lines**.

---

## 1. Verified Netlify Configuration (`netlify.toml`)

SmartShop is already configured for Netlify static hosting:

| Setting | Configured Value | Notes |
| :--- | :--- | :--- |
| **Build command** | `node scripts/build.js` | Validates `config/store-config.js` & `public/data/products.csv`, copies config to `public/config/store-config.js` |
| **Publish directory** | `public` | Publishes only storefront assets (excludes `tests/`, `scripts/`, `templates/`, docs, and `.git/`) |
| **404 handling** | `public/404.html` | Netlify serves `404.html` automatically with HTTP `404` status (no SPA `200` hijack needed) |
| **`robots.txt`** | `public/robots.txt` | Allows indexing `/` and disallows `/config/` |
| **Relative paths** | Verified | `css/style.css`, `js/*.js`, `config/store-config.js`, `data/products.csv`, `images/*` |

### Configured Response Headers
- **`/*` (All routes):**
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: SAMEORIGIN`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Content-Security-Policy` restricting scripts, styles, fonts, images, `connect-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'self'`, and `form-action 'self' https://wa.me`
- **`/data/products.csv`:** `Cache-Control: no-store, must-revalidate`, `Content-Type: text/csv; charset=utf-8` (ensures price/stock edits take effect immediately on reload)
- **`/config/store-config.js`:** `Cache-Control: no-store, must-revalidate` (ensures shop config updates reflect immediately)
- **`/images/*`:** `Cache-Control: public, max-age=604800` (7-day cache)
- **`/css/*`, `/js/*`:** `Cache-Control: public, max-age=86400` (1-day cache)

---

## 2. Social Sharing Metadata Note

Generic **Open Graph** (`og:type`, `og:title`, `og:description`, `og:image`, `og:locale`) and **Twitter Card** tags are configured in `public/index.html` and dynamically updated with `STORE_CONFIG` at runtime.

> **Important for WhatsApp / Social Link Previews:** Social crawlers do not run JavaScript and prefer **absolute HTTPS URLs** for `og:image`. Once your real Netlify domain is live (e.g., `https://your-shop.netlify.app`), update `og:title`, `og:description`, `og:image`, `twitter:title`, `twitter:description`, and `twitter:image` in `public/index.html` to use your real shop title, description, and full `https://your-domain/images/hero-essentials.jpg` URL.

---

## 3. Step-by-Step Deployment (When Ready & Authorized)

### Option A — Deploy via GitHub / GitLab / Bitbucket (Recommended)
1. Complete all items in `OWNER_SETUP_GUIDE.md` and `PRODUCT_DATA_GUIDE.md`.
2. Run local checks:
   ```bash
   cd D:\Downloads\SmartShop
   npm run build
   npm run test:unit
   npm run test:e2e
   ```
   *(Update expected sample assertions in `tests/test_e2e.py` after switching to live shop data.)*
3. Commit your real config, CSV, and product photos on branch `main`:
   ```bash
   git add -A
   git status
   git commit -m "chore: configure live store details and inventory"
   ```
   Confirm `public/config/store-config.js` is **not** listed in `git status`.
4. Create a private or public repository on GitHub/GitLab/Bitbucket and push (only when authorized):
   ```bash
   git remote add origin <YOUR_REPO_URL>
   git push -u origin main
   ```
5. In **Netlify**: click **Add new site → Import an existing project** → choose your repo.
6. Confirm Netlify reads `netlify.toml` (`node scripts/build.js` / `public`) and click **Deploy site**.

### Option B — Manual Netlify Drop (No Git Remote)
1. Run `npm run build` locally (this regenerates `public/config/store-config.js`).
2. Drag and drop **only** the `D:\Downloads\SmartShop\public\` folder onto Netlify Drop.

---

## 4. Post-Deployment Verification Checklist

- [ ] Load the live HTTPS URL on desktop, Android Chrome, and iOS Safari.
- [ ] Verify `/robots.txt` returns `200` and a nonexistent URL (e.g., `/does-not-exist`) returns `404` with `404.html`.
- [ ] Verify `data/products.csv` and `config/store-config.js` load with `200` and `no-store` cache headers in DevTools Network tab.
- [ ] Place a real test order with multiple items and notes; confirm WhatsApp opens with your real shop number and complete itemized message.
- [ ] Confirm cart is **not** cleared until clicking **"I've Sent It — Clear Cart"**.
- [ ] Confirm custom domain + HTTPS certificate (if using a custom domain).
- [ ] Share the live URL in a WhatsApp chat to verify link preview formatting.
