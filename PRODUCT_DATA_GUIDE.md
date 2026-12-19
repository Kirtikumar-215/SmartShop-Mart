# SmartShop — Product Data & CSV Inventory Guide

All products, categories, prices, stock statuses, featured flags, descriptions, and image paths are managed through **one single file**:

`D:\Downloads\SmartShop\public\data\products.csv`

> **Current Status — SAMPLE DATA ONLY:**  
> All **47 rows** currently inside `public/data/products.csv` (IDs `P001`–`P047`, 10 categories, ₹28–₹340, 44 `In Stock`, 3 `Out of Stock`, 13 `featured`) are **fictional sample catalog entries** created for development and testing. Replace them with your real store inventory, live selling prices, and product photos before going live.

---

## 1. CSV Column Structure

The **first row** (header row) must keep these exact 8 column names in this order:

```csv
id,name,category,price,image,description,availability,featured
```

| Column | Required | Accepted Values | Rules & Notes |
| :--- | :---: | :--- | :--- |
| `id` | Yes | Unique text/code (e.g., `P001`, `SKU-104`) | Must be unique across the whole file. Duplicate IDs are skipped with a warning. Never reuse an old product's ID for a different item (customers may have old IDs in `localStorage`). |
| `name` | Yes | Product name + pack size | Example: `Colgate Strong Teeth Toothpaste 200g`. Wrap in `"..."` if it contains a comma. |
| `category` | Yes | Category label | Example: `Oral Care`, `Grocery`, `Beverages`. Spelling & capitalization define the category groups shown on the website. |
| `price` | Yes | Plain positive number in INR | Examples: `120`, `55`, `99.50`. Do **not** type `₹` or text like `Rs.` or `/-`. Negative/non-numeric prices are skipped with a warning. |
| `image` | No (recommended) | Relative path or `https://` URL | Recommended: `images/products/<slug>.jpg` (no leading `/`). If blank or broken, SmartShop automatically shows `images/placeholder-product.svg`. |
| `description` | No (recommended) | Short helpful summary | Shown in the Product Details modal and indexed by search. Wrap in `"..."` if it contains commas. |
| `availability` | No (default: In Stock) | `In Stock` or `Out of Stock` | Also accepts `available` / `unavailable`, `yes` / `no`, `true` / `false`, `1` / `0` (case-insensitive). |
| `featured` | No (default: false) | `true` or `false` | Set `true` to display the item in **Featured Products** and the **Featured Only** filter. Also accepts `yes` / `1` / `featured`. |

---

## 2. How to Add a New Product

> **Starter Template Available:** A blank blueprint with all 8 columns and formatting reminders is provided at **`templates/products-template.csv`** (stored outside `public/` so it is never published on your live website). Copy it as a starting point, replace every `<...>` placeholder row with real inventory, and save it to `public/data/products.csv`.

1. Make a quick backup copy of `public/data/products.csv` before large edits.
2. Open `public/data/products.csv` in **Excel**, **Google Sheets**, **LibreOffice Calc**, **VS Code**, or **Notepad**.
3. Scroll to the bottom and add a new row with a **unique `id`**:
   ```csv
   <NEW_ID>,"<Product Name, Size>",<Category>,<PRICE>,images/products/<image-file>.jpg,"<Short description>",In Stock,false
   ```
4. Save the file as **UTF-8 CSV** (`.csv`).
5. Run `npm run build` to verify there are **0 CSV errors and 0 warnings**.
6. Reload the website in your browser — the new product appears automatically in search, category filters, and the catalog.

---

## 3. How to Update Prices

1. Open `public/data/products.csv`.
2. Find the product row by `id` or `name`.
3. Update only the number in the `price` column (plain number, e.g., `125` or `125.50`).
4. Save and reload.

**Automatic Cart Price Safety:** Customers' browsers store only `{ id, quantity }` in `localStorage` — never old prices. Whenever a customer reloads the website, SmartShop recalculates every cart subtotal and grand total using the **latest price from `products.csv`**.

---

## 4. How to Add a New Category

You do **not** need to edit HTML, CSS, or JavaScript to add categories.

1. In `public/data/products.csv`, type the new category name in the `category` column (for example, `Baby Care`, `Dairy & Eggs`, or `Stationery`).
2. Keep spelling and capitalization **identical** for every product in that category (e.g., use `Baby Care` everywhere — avoid mixing `Baby Care` and `baby care`).
3. Save and reload.

SmartShop automatically creates:
- The category card in **Shop by Category**
- The filter pill and item count in the catalog
- The category shortcut in the footer

*(Note: Built-in Bootstrap icons exist for the 10 sample categories. Any brand-new category automatically receives a clean tag icon.)*

---

## 5. How to Update Availability (In Stock / Out of Stock)

- To mark a product temporarily unavailable: change `availability` from `In Stock` to `Out of Stock`.
  - Its card displays a red **Out of Stock** badge.
  - The **Add to Cart** button is automatically disabled.
  - Customers can still click **View Details** to read about it.
  - If a customer already had that item in their cart from earlier, it is flagged in the cart warning banner and **excluded from the order total**.
- To restore it: change `Out of Stock` back to `In Stock`.

---

## 6. How to Add Real Product Images

### Naming Convention
Store all local product images inside:
```text
D:\Downloads\SmartShop\public\images\products\
```
Use **lowercase kebab-case filenames** matching the product:
```text
images/products/<brand-product-size>.jpg
```

### Recommended Image Specs
- **Format:** `.jpg`, `.webp`, or `.png`
- **Aspect ratio:** **1:1 square** (e.g., `600 × 600 px`) on a clean light/white background
- **File size:** Keep each photo under **150 KB** for fast loading on mobile networks
- **CSV path:** Relative path without a leading slash: `images/products/my-product.jpg`
- **Fallback:** Missing or broken paths automatically fall back to `public/images/placeholder-product.svg` without showing broken browser icons.

### Editorial Banners (Optional Replacement)
The 3 homepage banner images live in `public/images/`:
- `hero-essentials.jpg`
- `promo-cleaning.jpg`
- `promo-snacks.jpg`

*(Audit tip: These 3 sample banners total ~1.46 MB. Compressing them to ~100–160 KB WebP/JPEG each will noticeably improve mobile load speed.)*

---

## 7. Valid CSV Formatting Rules (Avoid Common Mistakes)

1. **Always wrap text containing commas in double quotes (`"..."`)**:
   - Wrong: `P022,Whisper Pads (XL, Pack of 15),Personal Care,185,...` (shifts every column!)
   - Right: `P022,"Whisper Pads (XL, Pack of 15)",Personal Care,185,...`
2. **Escape double quotes inside a quoted field by doubling them (`""`)**:
   - Example: `"Fresh ""Premium"" Quality Pack"`
3. **Never add extra blank columns or remove header columns.**
4. **Always save as UTF-8 CSV** (in Excel: *File → Save As → CSV UTF-8 (Comma delimited)*).
5. **Avoid `..` traversal or `javascript:` URLs** in the `image` column — SmartShop's URL sanitizer blocks unsafe paths and substitutes the placeholder image.
6. **Avoid renaming product `id`s** once the store is live. Add a new `id` for new SKUs instead.

---

## 8. Validate After Every CSV Edit

Before committing or deploying any inventory update, run:

```bash
cd D:\Downloads\SmartShop
npm run build
npm run test:unit
```

Check the output for:
- `Products: <your real count>`
- `0` CSV errors and `0` CSV warnings
- If you see a warning such as `Row 14: invalid price` or `duplicate product id`, fix that row in `public/data/products.csv` and re-run `npm run build`.

---

## 9. Snapshot of Current Sample Data (Replace Before Launch)

| Category | Sample Count | Sample Notes |
| :--- | :---: | :--- |
| Oral Care | 5 | `P001`–`P005` (sample prices) |
| Bath & Body | 5 | `P006`–`P010` (sample prices) |
| Hair Care | 5 | `P011`–`P015` (sample prices) |
| Skin Care | 4 | `P016`–`P019` (`P019` sample `Out of Stock`) |
| Personal Care | 4 | `P020`–`P023` (sample prices) |
| Home Cleaning | 5 | `P024`–`P028` (sample prices) |
| Grocery | 6 | `P029`–`P034` (`P034` sample `Out of Stock`) |
| Snacks & Food | 5 | `P035`–`P039` (sample prices) |
| Beverages | 4 | `P040`–`P043` (sample prices) |
| Household Essentials | 4 | `P044`–`P047` (`P045` sample `Out of Stock`) |
| **Total** | **47** | **13 marked `featured = true` (all sample data)** |
