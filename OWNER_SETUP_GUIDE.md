# SmartShop — Owner Configuration Guide

Use this step-by-step guide to replace the placeholder/sample shop details in **`config/store-config.js`** with your real store information before launching publicly.

> **Important:** Do **not** edit `public/config/store-config.js` directly — it is generated automatically by `npm run build` (and by Netlify during deployment). Always edit the single master file at:
>
> `D:\Downloads\SmartShop\config\store-config.js`

---

## Current Placeholder Fields to Review

Every field below was inspected in `config/store-config.js` and must be updated or confirmed with your real store details before launch.

| Field | Current Value in Repo | Status | Where It Appears on the Website |
| :--- | :--- | :--- | :--- |
| `SHOP_NAME` | `'SmartShop Mart'` | **Placeholder — Must Replace** | Browser tab title, header brand, contact heading, footer, copyright line, WhatsApp order message |
| `OWNER_NAME` | `'Rajesh Patel'` | **Placeholder — Must Replace** | Contact section ("Proprietor"), footer |
| `SHOP_ADDRESS` | `'Shop 12, Shanti Complex, Navrangpura, Ahmedabad, Gujarat 380009'` | **Placeholder — Must Replace** | Contact section ("Store Address"), footer |
| `SHOP_PHONE` | `'+91 98765 43210'` | **Placeholder — Must Replace** | Top bar call link, Contact section, footer, `tel:` dialer links |
| `WHATSAPP_NUMBER` | `'919876543210'` | **Placeholder — CRITICAL Must Replace** | WhatsApp Click-to-Chat order links (`https://wa.me/...`) and Contact "Chat on WhatsApp" button |
| `EMAIL` | `'hello@smartshopmart.example'` | **Placeholder (`.example`) — Replace or Remove** | Stored in config (currently not rendered on the storefront page — see note below) |
| `SHOP_LOGO` | `'images/logo.svg'` | **Generic Sample — Replace if You Have a Custom Logo** | Navbar logo, footer logo, browser favicon |
| `SHOP_DESCRIPTION` | `'Your trusted neighborhood retail store...'` | **Generic Copy — Review & Customize** | Hero subtitle, footer description, `<meta name="description">` SEO tag |
| `BUSINESS_HOURS` | `'Mon – Sun: 8:00 AM – 10:00 PM'` | **Generic Copy — Confirm Real Hours** | Top announcement bar, Contact section, footer |
| `DELIVERY_NOTE` | `'Same-day local delivery on orders placed before 7:00 PM...'` | **Generic Copy — Confirm Real Policy** | Contact section intro text |

### Additional Fields (Verify Before Launch)

| Field | Current Value | Notes |
| :--- | :--- | :--- |
| `TAGLINE` | `'Daily Essentials, Delivered Fast'` | Optional short subtitle under your store name in the header and footer |
| `CURRENCY` | `'INR'` | Keep `'INR'` for Indian Rupee pricing |
| `CURRENCY_LOCALE` | `'en-IN'` | Keep `'en-IN'` for Indian number formatting (e.g., `₹1,250`) |

---

## Exact Formatting Rules for Each Field

### 1. `SHOP_NAME`
Enter your exact registered or customer-facing store name inside single quotes:
```js
SHOP_NAME: '<Your Real Shop Name>',
```
- Avoid unescaped single quotes (`'`). If your shop name contains an apostrophe (e.g., `Patel's Mart`), either write `\'` (`'Patel\'s Mart'`) or wrap in double quotes (`"Patel's Mart"`).

### 2. `OWNER_NAME`
Enter the real proprietor or contact person's name:
```js
OWNER_NAME: '<Your Full Name>',
```

### 3. `SHOP_ADDRESS`
Enter your complete street address, complex/building, area, city, state, and PIN code:
```js
SHOP_ADDRESS: '<Shop No., Building, Street, Area, City, State PIN>',
```

### 4. `SHOP_PHONE`
Enter the customer-facing phone number as you want visitors to read it (spaces and `+91` are allowed here):
```js
SHOP_PHONE: '+91 <XXXXX XXXXX>',
```
- The website automatically strips spaces when building `tel:` click-to-call links.

### 5. `WHATSAPP_NUMBER` *(CRITICAL)*
Enter the WhatsApp Business or mobile number that will **receive customer orders**, using **Indian country code format with digits only** — no `+`, no spaces, no dashes:
```js
WHATSAPP_NUMBER: '91<10-digit-number>',
```
- Must be 12 digits for India (`91` followed by your 10-digit mobile number).
- Confirm that WhatsApp is actively registered on this exact number.
- After launching, place a real test order from another phone to verify the chat opens cleanly.

### 6. `EMAIL`
Currently `EMAIL` uses a placeholder `.example` domain and is **not yet displayed** in `public/index.html`. Choose one option:
- **Option A:** Replace `'hello@smartshopmart.example'` with your real business email address (if you plan to display it later or keep it for reference).
- **Option B:** Leave it removed/empty if your shop does not use email for customer support.

*(Note: Because `scripts/build.js` checks for `.example` domains, replacing or removing the `.example` value clears that pre-launch warning.)*

### 7. `SHOP_LOGO`
- If you want to use your own logo, copy the file to `D:\Downloads\SmartShop\public\images\` (recommended: square SVG or PNG, ~256×256 px, clean transparent background).
- Update `SHOP_LOGO` with the **relative path** (no leading `/`):
```js
SHOP_LOGO: 'images/my-shop-logo.png',
```
- If the file is missing or renamed accidentally, SmartShop falls back to `images/logo.svg`.

### 8. `SHOP_DESCRIPTION`
Write 1–2 clear sentences describing what your store sells and where you deliver. This text is shown in the hero banner, footer, and search-engine meta description.

### 9. `BUSINESS_HOURS`
Write your real opening days and hours (including any weekly holiday), for example:
```js
BUSINESS_HOURS: 'Mon – Sat: 8:30 AM – 9:30 PM | Sun: 9:00 AM – 2:00 PM',
```

### 10. `DELIVERY_NOTE`
State your real delivery cutoff time, delivery area/fee rules, and accepted payment methods (for example: Cash on Delivery / UPI on delivery).

---

## One Extra Text Check in `public/index.html`

After you replace all sample prices in `public/data/products.csv`, open `public/index.html` and update or remove this temporary disclaimer sentence in the footer:

> `Sample catalog prices must be updated before live launch.`

---

## How to Verify Your Configuration Locally

1. Save `config/store-config.js`.
2. Run the build validator:
   ```bash
   cd D:\Downloads\SmartShop
   npm run build
   ```
3. Confirm there are **no `PRE-LAUNCH WARNING` lines** and **0 errors**.
4. Start the local server:
   ```bash
   npm start
   ```
5. Open `http://127.0.0.1:4173` and verify:
   - Browser tab title shows your real shop name
   - Navbar, Contact section, and Footer show your real shop name, owner name, address, phone, and hours
   - Clicking **Call Store** dials your real phone number
   - Adding an item to the cart and submitting a test checkout opens `https://wa.me/91<your-number>?text=...` with your real shop name in the message
6. Re-run automated checks:
   ```bash
   npm run test:unit
   npm run test:e2e
   ```

> **Note:** Unit and E2E tests currently expect the sample `SmartShop Mart` / `919876543210` / 47-product fixtures in a couple of assertions. After switching to your real config and catalog, update those expected test values in `tests/test_e2e.py` so automated tests match your live store.
