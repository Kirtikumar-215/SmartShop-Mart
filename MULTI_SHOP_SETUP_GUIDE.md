# SmartShop — Multi-Shop Independent Setup Guide

SmartShop is designed as a **reusable single-shop storefront template**. Each local retail business gets its **own separate folder/repository, its own catalog CSV, its own WhatsApp number, and its own Netlify deployment**.

> **Architecture Note:** This is **not** a multi-vendor marketplace. There is no shared backend, no database, no shared customer data, and no cross-shop shopping cart.

---

## Workflow Overview

```text
Copy Template Folder  →  Edit config/store-config.js  →  Replace products.csv & images
        →  Optional promo/footer text  →  npm run build & test  →  Independent Netlify Deploy
```

---

## Step 1 — Copy the Template for a New Shop

Create a brand-new folder outside this template (do **not** overwrite your master template):

```powershell
# Example on Windows PowerShell
Copy-Item -Recurse "D:\Downloads\SmartShop" "D:\Downloads\<NewShopFolder>"
Remove-Item -Recurse -Force "D:\Downloads\<NewShopFolder>\.git"
Remove-Item -Recurse -Force "D:\Downloads\<NewShopFolder>\public\config" -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force "D:\Downloads\<NewShopFolder>\tests\screenshots" -ErrorAction SilentlyContinue
```

Then initialize a fresh Git repository for the new shop (when ready):

```powershell
cd "D:\Downloads\<NewShopFolder>"
git init -b main
```

---

## Step 2 — Update Centralized Shop Configuration (`config/store-config.js`)

Edit **`config/store-config.js`** inside the new shop folder — do **not** edit `public/config/store-config.js` directly.

Update every field with the new shop's real information:

```js
SHOP_NAME: '<Shop Name>',
OWNER_NAME: '<Owner Full Name>',
SHOP_ADDRESS: '<Full Store Address with PIN>',
SHOP_PHONE: '+91 <XXXXX XXXXX>',
WHATSAPP_NUMBER: '91<10-digit-number>', // Digits only, no +, spaces, or dashes
SHOP_LOGO: 'images/<shop-logo-file>',
SHOP_DESCRIPTION: '<1-2 sentence store description>',
CURRENCY: 'INR',
CURRENCY_LOCALE: 'en-IN',
TAGLINE: '<Short tagline>',
BUSINESS_HOURS: '<Real opening hours>',
DELIVERY_NOTE: '<Real delivery cutoff, area & payment policy>',
EMAIL: '<Real email or remove this line>',

// Unique brand colors (6-digit hex codes)
THEME: {
  BRAND_COLOR: '#0e6f4e',
  BRAND_DARK_COLOR: '#094a34',
  MINT_COLOR: '#ebf5f0'
},

// Unique key keeps localStorage carts separated even during local testing
CART_STORAGE_KEY: '<unique_shop_slug>_cart_v1'
```

### Brand Color Tip
Pick a **dark-enough primary color** for `BRAND_COLOR` so white button text stays easy to read (aim for WCAG AA contrast `>= 4.5:1`). `THEME.BRAND_COLOR` automatically updates buttons, active filters, category icons, accents, and the mobile browser toolbar (`theme-color`).

---

## Step 3 — Replace the Product Catalog (`public/data/products.csv`)

1. Start from **`templates/products-template.csv`** (or replace all sample rows inside `public/data/products.csv`).
2. Keep the exact header row:
   ```csv
   id,name,category,price,image,description,availability,featured
   ```
3. Fill every product with the new shop's real SKU ID, name, category, plain INR price, image path, description, `In Stock` / `Out of Stock`, and `featured` (`true`/`false`).
4. Save as **UTF-8 CSV**, quoting any value containing commas.
5. **No JavaScript edits are required** — categories, counts, search, sorting, Trending, and Featured update automatically.

---

## Step 4 — Replace Logo, Product Photos & Banners

1. **Logo:** Place the shop's square logo in `public/images/` (e.g., `public/images/my-logo.png` or `.svg`) and set `SHOP_LOGO` in `config/store-config.js`.
2. **Product photos:** Clear sample SVGs in `public/images/products/` (once replaced) and add real authorized 1:1 product photos (`600×600 px`, `.jpg`/`.webp`, ≤150 KB each) using kebab-case filenames matching the `image` column in `products.csv`.
3. **Promotional banners (optional):** Replace `hero-essentials.jpg`, `promo-cleaning.jpg`, and `promo-snacks.jpg` with compressed 16:9 banners (~50–150 KB each) matching the new shop's departments.

---

## Step 5 — Customize Storefront Copy (Optional Static Sections)

Update these shop-type-specific lines in **`public/index.html`** if the new shop sells a different category mix (e.g., bakery, stationery, pharmacy, hardware):

1. **Hero headline** (`<h1>` inside `.hero-section`).
2. **Two promotional banners** (headline, text, button label, and `data-jump-category="..."`).  
   *(If a `data-jump-category` does not exist in the new shop's CSV, clicking it safely jumps to **All Products** instead of showing an empty screen.)*
3. **Footer disclaimer** — remove/update `"Sample catalog prices must be updated before live launch."` once real inventory is live.
4. **Open Graph & Twitter tags** — update `og:title`, `og:description`, `twitter:title`, `twitter:description`, and set `og:image` / `twitter:image` to the full `https://<shop-domain>/images/hero-essentials.jpg` URL after launch.
5. **`public/404.html`** (optional) — update `--brand` / `--brand-dark` to match `THEME.BRAND_COLOR`.

---

## Step 6 — Validate & Test the New Shop Locally

```powershell
cd "D:\Downloads\<NewShopFolder>"
npm run build
npm run test:unit
npm start
```

Verify:
- `npm run build` exits with `0` and shows **0 CSV errors**, **0 CSV warnings**, and **0 `PRE-LAUNCH WARNING` lines**.
- Open `http://127.0.0.1:4173` and verify branding, colors, categories, search, cart totals, and mobile layout.
- Submit a test checkout and confirm `https://wa.me/91<new-shop-number>?text=...` contains the new shop's name and accurate itemized totals.
- Update fixture expectations in `tests/test_e2e.py` to match the new shop's config and product count, then run `npm run test:e2e`.

---

## Step 7 — Deploy Each Shop Independently on Netlify

1. Create a **separate Git repository** for the new shop (or use manual Netlify Drop on `public/` after `npm run build`).
2. Create a **separate Netlify site** for that shop:
   - **Build command:** `node scripts/build.js`
   - **Publish directory:** `public`
3. Attach the shop's own Netlify subdomain or custom domain.
4. Confirm HTTPS, `no-store` headers on `/data/products.csv` and `/config/store-config.js`, and `404.html` behavior.
5. Place a real test WhatsApp order from both **Android** and **iOS** devices before sharing the link with customers.

---

## Data Isolation Guarantee

- Every shop runs on its **own origin** (domain/subdomain), so browser `localStorage` carts never mix across shops.
- Each shop also has a configurable `CART_STORAGE_KEY` in `config/store-config.js` so local developer testing across multiple shops on `localhost` stays isolated.
- No customer names, phone numbers, or addresses are ever stored on a server or sent to any third party — orders go strictly from the customer's device to that shop's own WhatsApp number.
