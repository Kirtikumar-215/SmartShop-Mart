# SmartShop `v1.0.0` — Release Checklist

Clear separation between what is **technically verified**, what **requires real shop input**, and what **requires explicit authorization**.

---

## A. Technically Verified (Complete)

- [x] Frontend-only architecture preserved (HTML5, CSS3, Vanilla JS, Bootstrap 5, CSV, WhatsApp)
- [x] `npm run build` validates config, `THEME` hex colors, CSV rows, and syncs `config/store-config.js` → `public/config/store-config.js`
- [x] `npm run test:unit` passes (**12/12**)
- [x] `python -u tests/test_e2e.py` passes (**12/12**) with zero console/page errors
- [x] Responsive check clean across `320×568`, `375×812`, `425×812`, `768×1024`, `1024×768`, `1440×900`
- [x] Cart persists `{ id, quantity }` only and recalculates totals against live CSV prices
- [x] Manual WhatsApp confirmation flow never clears the cart automatically
- [x] Zero broken HTML refs, zero broken CSV image refs, zero unreferenced public assets
- [x] Zero secret hits, zero `.env` files, `public/config/` & `tests/screenshots/` properly gitignored
- [x] Initial Git commit `1e8367a` intact on branch `main`
- [x] `README.md`, `OWNER_SETUP_GUIDE.md`, `PRODUCT_DATA_GUIDE.md`, `MULTI_SHOP_SETUP_GUIDE.md`, `DEPLOYMENT_GUIDE.md`, `ASSET_AUDIT.md`, `PRODUCTION_AUDIT.md`, `REUSABLE_TEMPLATE_AUDIT.md`, and `RELEASE_NOTES.md` complete
- [x] Editorial banners optimized (−86.8%, `1,495.1 KB → 197.2 KB`)
- [x] Security hardening active (safe DOM APIs, URL sanitizer, CSP header, SRI hashes, `serve.js` malformed-URL guard)
- [x] Accessibility checks clean (WCAG AA contrast `5.02:1+`, `:focus-visible`, `prefers-reduced-motion`, alt text, labels, heading hierarchy)

## B. Requires Real Shop Information (Owner Input — Blocker for Live Launch)

- [ ] Replace `WHATSAPP_NUMBER` (`919876543210`) in `config/store-config.js` (`C-01`)
- [ ] Replace `SHOP_NAME`, `OWNER_NAME`, `SHOP_ADDRESS`, `SHOP_PHONE` (`C-02`)
- [ ] Replace or remove unused `EMAIL` (`hello@smartshopmart.example`)
- [ ] Confirm real `SHOP_DESCRIPTION`, `TAGLINE`, `BUSINESS_HOURS`, `DELIVERY_NOTE`
- [ ] Replace `SHOP_LOGO` if shop has a custom logo
- [ ] Confirm `THEME` colors match shop branding (keep `>= 4.5:1` contrast)
- [ ] Set unique `CART_STORAGE_KEY` per cloned shop (when reusing for multiple shops)
- [ ] Update static Open Graph / Twitter metadata with live shop title & absolute `https://` `og:image` URL

## C. Requires Real Inventory & Photos (Owner Input — Blocker for Live Launch)

- [ ] Replace all 47 sample rows in `public/data/products.csv` with real products, live INR prices, and real availability (`C-03`)
- [ ] Remove/update the footer sample-price disclaimer in `public/index.html`
- [ ] Replace starter SVG packshots in `public/images/products/` with authorized square 1:1 photos (≤150 KB each) (`H-02`)
- [ ] Confirm promo banner headlines & `data-jump-category` targets fit the shop's departments
- [ ] Re-run `npm run build` and confirm **0 CSV errors, 0 CSV warnings, and 0 `PRE-LAUNCH WARNING` lines**
- [ ] Update sample fixture assertions in `tests/test_e2e.py` and re-run `npm run test:unit` & `npm run test:e2e`

## D. Requires Explicit Authorization (Git / Tag / Deploy)

- [ ] Review uncommitted Phase 4–6 working-tree diff (`git status` / `git diff`)
- [ ] Commit Phase 4, Phase 5, and Phase 6 changes cleanly (see recommended commit structure in `PHASE6_REPORT.md`)
- [ ] Optionally tag the finalized template release (`git tag -a v1.0.0 -m "SmartShop reusable template v1.0.0"`)
- [ ] Configure Git remote (`git remote add origin <URL>`) and push to GitHub/GitLab/Bitbucket
- [ ] Create Netlify site (`node scripts/build.js` / publish `public`) and deploy
- [ ] Perform real-device Android & iOS live WhatsApp ordering test on the deployed HTTPS URL
