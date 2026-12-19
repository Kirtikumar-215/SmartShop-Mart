# SmartShop — Production Launch Checklist

Do **not** deploy publicly until every item under **1. Critical Launch Blockers** is checked off.

---

## 1. Critical Launch Blockers (Must Complete Before Deploy)

- [ ] Replace `WHATSAPP_NUMBER` in `config/store-config.js` with your real Indian WhatsApp number (format: `91XXXXXXXXXX`, no `+`, spaces, or dashes).
- [ ] Replace `SHOP_NAME` with your actual store name.
- [ ] Replace `OWNER_NAME` with the real proprietor name.
- [ ] Replace `SHOP_ADDRESS` with your real shop address.
- [ ] Replace `SHOP_PHONE` with your real customer-facing phone number.
- [ ] Replace `EMAIL` (`hello@smartshopmart.example`) with a real email address — or remove the unused field.
- [ ] Verify `BUSINESS_HOURS`, `DELIVERY_NOTE`, `TAGLINE`, and `SHOP_DESCRIPTION` reflect real store policies.
- [ ] Replace all **47 sample rows** in `public/data/products.csv` with actual store inventory, live INR selling prices, real stock status (`In Stock` / `Out of Stock`), and chosen `featured` items.
- [ ] Remove/update the sample-prices disclaimer in the footer of `public/index.html`.
- [ ] Run `npm run build` and confirm **zero `PRE-LAUNCH WARNING` messages** and **zero CSV warnings**.

## 2. Assets & Performance (Strongly Recommended)

- [ ] Replace `public/images/logo.svg` with your real store logo (if custom branding exists).
- [ ] Replace sample SVG product packshots in `public/images/products/` with real square 1:1 product photos (`.jpg`/`.webp`, under 150 KB each) and update `image` paths in `products.csv`.
- [ ] Compress `hero-essentials.jpg`, `promo-cleaning.jpg`, and `promo-snacks.jpg` (currently ~1.46 MB combined) to ~100–160 KB WebP/JPEG each for fast mobile loading.
- [ ] Back up your finalized `public/data/products.csv`.

## 3. Repository & Netlify Deployment

- [ ] Initialize Git inside `D:\Downloads\SmartShop` (`git init`), verify `.gitignore` excludes `public/config/` and `tests/screenshots/`, make initial commit, and push to GitHub/GitLab/Bitbucket.
- [ ] Connect the repository in Netlify (`netlify.toml` auto-configures `command = "node scripts/build.js"` and `publish = "public"`).
- [ ] Confirm HTTPS is enabled on the Netlify site / custom domain.
- [ ] Verify Netlify response headers include `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `Cache-Control: no-store, must-revalidate` on `/data/products.csv` and `/config/store-config.js`.
- [ ] (Optional) Add `public/404.html`, `public/robots.txt`, and Open Graph (`og:title`, `og:description`, `og:image`) meta tags for rich WhatsApp link previews.

## 4. Pre-Launch Real-Device Verification

- [ ] Open the live Netlify URL on a real **Android** phone and **iPhone** (not just desktop DevTools).
- [ ] Place a real test order with multiple products, special characters, and optional notes.
- [ ] Confirm WhatsApp opens with the **real shop number**, complete itemized list, accurate INR prices, quantities, subtotals, and grand total.
- [ ] Confirm tapping Back without sending keeps the cart intact.
- [ ] Confirm tapping **"I've Sent It — Clear Cart"** clears the cart cleanly.
- [ ] Edit one product price in `public/data/products.csv`, redeploy, reload the page with that item already in the cart, and confirm the cart total recalculates using the new price.
- [ ] Re-run automated verification: `npm run test:unit` and `npm run test:e2e`.

## 5. Already Completed & Verified Technically

- [x] Centralized store configuration (`config/store-config.js`) with zero hardcoded shop info in `public/`
- [x] Single-source CSV catalog loader with RFC 4180 parsing & validation
- [x] Dynamic category filters, search, sorting, featured & in-stock toggles, empty state
- [x] `localStorage` cart synced to latest CSV prices using paise-safe arithmetic
- [x] Out-of-stock protection & Product Details modal
- [x] Customer form validation (Indian mobile numbers, name, address, optional notes)
- [x] Non-truncating WhatsApp Click-to-Chat message builder + large-order Copy Message tip
- [x] Explicit cart-clear confirmation flow
- [x] XSS protections (`createElement`/`textContent`, URL sanitizer, SVG safety scan, CSP header, SRI hashes on Bootstrap CSS/JS/Icons)
- [x] Malformed URL crash protection in `scripts/serve.js`
- [x] WCAG AA contrast fixes, `:focus-visible` outlines, `prefers-reduced-motion`, 36px+ button tap targets
- [x] Responsive verification at `320px`, `375px`, `425px`, `768px`, `1024px`, and `1440px`
- [x] Build-time placeholder detection warnings in `scripts/build.js`
