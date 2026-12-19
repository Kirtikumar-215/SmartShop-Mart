# SmartShop E-Commerce Website

A mobile-first, multi-category retail shopping website built with **HTML5, CSS3, Vanilla JavaScript, and Bootstrap 5**. All products are managed through a single CSV file, all shop details live in a single config file, and customer orders open cleanly in **WhatsApp Click-to-Chat** — with no backend, no database, no login, and no payment gateway.

> **Important Before Going Live:** All 47 products and INR prices in `public/data/products.csv` are realistic **sample data**. Replace them with your actual store inventory, photos, and live prices before launching to customers. Also update `config/store-config.js` with your real shop name, owner name, address, phone, and WhatsApp number.

---

## Project Structure

```text
SmartShop/
├── public/
│   ├── index.html                  # Main storefront page
│   ├── css/
│   │   └── style.css               # Mobile-first custom styles
│   ├── js/
│   │   ├── products.js             # Safe CSV parser, validation, filtering & sorting
│   │   ├── cart.js                 # localStorage cart synced to latest CSV prices
│   │   ├── whatsapp.js             # WhatsApp Click-to-Chat message & URL builder
│   │   ├── checkout.js             # Form validation & confirmation flow
│   │   └── app.js                  # UI rendering & event controller
│   ├── data/
│   │   └── products.csv            # SINGLE SOURCE OF TRUTH for all products
│   └── images/
│       ├── logo.svg                # Store logo
│       ├── placeholder-product.svg # Automatic fallback for missing images
│       ├── hero-essentials.jpg     # Homepage hero banner
│       ├── promo-cleaning.jpg      # Home cleaning promotional banner
│       ├── promo-snacks.jpg        # Snacks & tea promotional banner
│       └── products/               # Local product packshot images
├── config/
│   └── store-config.js             # SINGLE SOURCE OF TRUTH for shop details
├── scripts/
│   ├── build.js                    # Validates config & CSV, syncs config to public/config/
│   ├── serve.js                    # Zero-dependency local dev server
│   └── generate-product-svgs.js    # Optional starter SVG generator for sample products
├── tests/
│   ├── unit.test.js                # Node unit tests (CSV, cart, XSS URL, WhatsApp)
│   └── test_e2e.py                 # Playwright end-to-end tests across viewports
├── netlify.toml                    # Netlify static hosting & cache headers
├── package.json
└── README.md
```

---

## 1. How to Run the Website Locally

Because browsers block loading `products.csv` via `fetch()` on `file://` URLs, run the built-in local server:

```bash
cd D:\Downloads\SmartShop
npm start
```

Then open **http://127.0.0.1:4173** in your browser.

- Changes to `public/data/products.csv` appear immediately when you refresh the page.
- Changes to `config/store-config.js` appear immediately when you refresh the page (the dev server serves `/config/store-config.js` directly from `config/store-config.js`).

> Alternatively, if you use Python: run `npm run build` first, then `python -m http.server 4173 --directory public`.

---

## 2. How to Add a New Product

Open `public/data/products.csv` in Excel, Google Sheets, LibreOffice Calc, or Notepad/VS Code, and add a new row at the bottom using these columns:

```csv
id,name,category,price,image,description,availability,featured
```

Example:

```csv
P048,"Tata Tea Premium 1kg",Beverages,540,images/products/tata-tea-premium.jpg,"Rich Assam tea blend for strong morning chai.",In Stock,true
```

Tips:
- Every `id` must be unique (e.g., `P048`, `P049`).
- Wrap any text containing a **comma** inside double quotes (`"..."`), such as `"Whisper Ultra Clean Pads (XL, Pack of 15)"`.
- `price` must be a plain number in INR (e.g., `120` or `99.50` — no need to type `₹`).
- `availability`: use `In Stock` or `Out of Stock`.
- `featured`: use `true` to highlight the product in the Featured Products section, or `false`.
- Save the file and reload the browser. No HTML or JavaScript changes are needed.

---

## 3. How to Edit Product Prices

1. Open `public/data/products.csv`.
2. Find the product row (by `id` or `name`).
3. Change the number in the `price` column.
4. Save the file.

After reloading the website:
- The product card, featured section, trending section, search results, and product details modal automatically show the new price.
- Any customer who already has that product in their shopping cart automatically gets recalculated totals using the **new CSV price** (cart only stores product IDs and quantities).

---

## 4. How to Create a New Category

You do **not** need to edit any code to create a new category.

1. Open `public/data/products.csv`.
2. Type the new category name in the `category` column (for example, `Baby Care` or `Dairy & Eggs`).
3. Save and reload.

SmartShop automatically creates:
- The category tile in **Shop by Category**
- The filter pill in the catalog bar
- The category count and footer shortcut

---

## 5. How to Add Product Images

### Naming Convention
Place product images inside `public/images/products/` using lowercase kebab-case filenames matching the product name:

```text
public/images/products/<brand-or-product-slug>.jpg
```

Examples:
- `public/images/products/colgate-strong-teeth.jpg`
- `public/images/products/surf-excel-easy-wash.png`
- `public/images/products/tata-salt.webp`

Recommended image guidelines:
- Square **1:1 aspect ratio** (e.g., 600×600 px) with a clean white or light neutral background
- File size under **150 KB** for fast mobile loading
- Reference the image in `public/data/products.csv` as `images/products/your-file.jpg` (relative path, no leading `/`)
- If an image path is blank or fails to load, SmartShop automatically falls back to `public/images/placeholder-product.svg`.

---

## 6. How to Change Shop Name

Open `config/store-config.js` and edit:

```js
SHOP_NAME: 'Your Actual Shop Name',
```

Reload (or rebuild before deploying). This automatically updates the page title, navbar brand, contact heading, footer, copyright line, and WhatsApp order message.

---

## 7. How to Change Owner Name

In `config/store-config.js`:

```js
OWNER_NAME: 'Your Name',
```

Automatically updates the Contact section and Footer.

---

## 8. How to Change Shop Address

In `config/store-config.js`:

```js
SHOP_ADDRESS: 'Shop 5, Main Market, Your Area, City, State 380001',
```

Automatically updates the Contact section and Footer.

You can also update `SHOP_PHONE`, `BUSINESS_HOURS`, `DELIVERY_NOTE`, `TAGLINE`, `SHOP_DESCRIPTION`, `SHOP_LOGO`, `CURRENCY`, and `CURRENCY_LOCALE` in the same file.

---

## 9. How to Configure WhatsApp Number

In `config/store-config.js`:

```js
WHATSAPP_NUMBER: '919876543210',
```

Format rules:
- Use your country code followed by your 10-digit mobile number **without `+`, spaces, or dashes**.
- For India (`+91`), a mobile number like `98765 43210` becomes `919876543210`.
- If a 10-digit number is entered, the app automatically prepends `91`.

When a customer clicks **Place Order on WhatsApp**, SmartShop validates the cart and customer fields, generates the complete itemized order message, and opens:

```text
https://wa.me/WHATSAPP_NUMBER?text=ENCODED_MESSAGE
```

The customer must manually tap **Send** in WhatsApp. SmartShop **never** clears the cart just because WhatsApp was opened — the cart is cleared only if the customer clicks **"I've Sent It — Clear Cart"**.

---

## 10. How to Deploy on Netlify

### Option A: Deploy via Git (Recommended)
1. Push this `SmartShop` folder to a GitHub, GitLab, or Bitbucket repository.
2. Sign in to [Netlify](https://www.netlify.com/) and click **Add new site → Import an existing project**.
3. Choose your repository.
4. Netlify automatically detects `netlify.toml`:
   - **Build command:** `node scripts/build.js`
   - **Publish directory:** `public`
5. Click **Deploy site**.

Whenever you edit `public/data/products.csv` or `config/store-config.js` and push to Git, Netlify automatically validates your catalog, copies the latest config into `public/config/store-config.js`, and redeploys.

### Option B: Manual Drag-and-Drop Deploy
1. Run `npm run build` locally (this validates CSV and updates `public/config/store-config.js`).
2. Drag and drop the `public/` folder into Netlify Drop (**Sites → Add new site → Deploy manually**).

---

## Running Automated Tests

Run unit tests (CSV parsing, validation, XSS URL filtering, cart totals, WhatsApp formatting):

```bash
npm run test:unit
```

Run Playwright end-to-end tests (catalog loading, search, filters, sorting, cart persistence, live CSV price override, checkout validation, WhatsApp URL, confirmation flow, missing image fallback, missing CSV handling, XSS safety, and mobile responsiveness across 320px–1440px):

```bash
npm run test:e2e
```

(Requires Python 3 with `playwright` installed.)
