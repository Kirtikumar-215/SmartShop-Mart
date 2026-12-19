# SmartShop — Product & Media Asset Audit

**Audit Date:** 2026-12-19  
**Workspace:** `D:\Downloads\SmartShop\public\images\`  
**Total Assets Audited:** 52 files (3 promotional JPEG banners, 2 brand/fallback SVGs, 47 product packshot SVGs)

---

## 1. Executive Summary

- **Zero broken or missing assets:** All 47 CSV rows reference valid local files inside `public/images/products/`.
- **Zero orphaned product images:** No unused files inside `public/images/products/`.
- **Zero duplicate visuals:** SHA-256 check across all 52 image files returned **0 duplicates**.
- **Banner optimization completed:** Compressed all 3 editorial banners in-place with Pillow progressive JPEG encoding (`quality=78`, `optimize=True`, `progressive=True`, `4:2:0`), reducing banner weight from **1,495.1 KB → 197.2 KB (−86.8% / 1.30 MB saved)** while keeping exact `1344×756` (16:9) resolution and visual clarity.
- **Remaining asset blocker before live launch:** All 47 product graphics in `public/images/products/` are starter vector packshots (SVGs) — replace with real, authorized square product photographs for production.

---

## 2. Promotional & Editorial Banners (Optimized)

| File | Dimensions | Aspect Ratio | Before | After | Reduction | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `public/images/hero-essentials.jpg` | `1344 × 756` | `1.78` (16:9) | 473.7 KB | **59.2 KB** | **−87.5%** | Optimized & visually verified |
| `public/images/promo-cleaning.jpg` | `1344 × 756` | `1.78` (16:9) | 460.1 KB | **52.7 KB** | **−88.6%** | Optimized & visually verified |
| `public/images/promo-snacks.jpg` | `1344 × 756` | `1.78` (16:9) | 561.4 KB | **85.3 KB** | **−84.8%** | Optimized & visually verified |
| **Total Banners** | — | — | **1,495.1 KB** | **197.2 KB** | **−86.8%** | Paths & aspect ratios preserved |

- All 3 banners are clean, text-free, watermark-free generated imagery stored locally under `public/images/`.
- Recommended optional upgrade: convert to `.webp` if even smaller byte sizes are desired later (not required at 52–85 KB each).

---

## 3. Brand & Utility SVGs

| File | ViewBox / Ratio | Size | Role | Status |
| :--- | :---: | :---: | :--- | :--- |
| `public/images/logo.svg` | `64 × 64` (1:1) | 0.7 KB | Store logo, header, footer, favicon, `404.html` | Generic starter mark — replace if shop has a custom logo |
| `public/images/placeholder-product.svg` | `320 × 320` (1:1) | 1.0 KB | Automatic `onerror` fallback for missing/broken product images | Production-ready |

---

## 4. Product Graphics (`public/images/products/`)

- **Count:** 47 local SVG files (matching `P001`–`P047` in `public/data/products.csv`)
- **Aspect Ratio:** All 47 use `viewBox="0 0 320 320"` (`1:1` square, displayed with `object-fit: contain`)
- **File Sizes:** Min `1,703 B`, Max `2,256 B`, Total **`87.8 KB`**
- **Duplicate Visuals:** `0` duplicate SHA-256 hashes
- **Missing Real Photos:** **47 of 47** are starter illustrated packshots (no real product photographs yet).

### Starter Graphic Categories to Replace with Real Photos

| Category | Count | Sample Product IDs | Target Photo Spec |
| :--- | :---: | :--- | :--- |
| Oral Care | 5 | `P001`–`P005` | Square 1:1, 600×600 px, ≤150 KB |
| Bath & Body | 5 | `P006`–`P010` | Square 1:1, 600×600 px, ≤150 KB |
| Hair Care | 5 | `P011`–`P015` | Square 1:1, 600×600 px, ≤150 KB |
| Skin Care | 4 | `P016`–`P019` | Square 1:1, 600×600 px, ≤150 KB |
| Personal Care | 4 | `P020`–`P023` | Square 1:1, 600×600 px, ≤150 KB |
| Home Cleaning | 5 | `P024`–`P028` | Square 1:1, 600×600 px, ≤150 KB |
| Grocery | 6 | `P029`–`P034` | Square 1:1, 600×600 px, ≤150 KB |
| Snacks & Food | 5 | `P035`–`P039` | Square 1:1, 600×600 px, ≤150 KB |
| Beverages | 4 | `P040`–`P043` | Square 1:1, 600×600 px, ≤150 KB |
| Household Essentials | 4 | `P044`–`P047` | Square 1:1, 600×600 px, ≤150 KB |

### Photo Replacement Rules
- Use **only** photographs you took yourself or have legal permission/license to use. Do **not** copy copyrighted images from random sites.
- Save files using lowercase kebab-case naming: `public/images/products/<brand-product-size>.jpg` (or `.webp`).
- Update the matching `image` column in `public/data/products.csv` (`images/products/<filename>.jpg`).
- Do **not** download or hotlink untrusted external URLs; local images load faster and never break.

---

## 5. Total `public/images/` Weight Comparison

| Metric | Before Phase 4 | After Phase 4 | Change |
| :--- | :---: | :---: | :---: |
| Editorial banners (3 JPG) | 1,495.1 KB | 197.2 KB | **−1,297.9 KB (−86.8%)** |
| Brand + fallback (2 SVG) | 1.7 KB | 1.7 KB | 0% |
| Product packshots (47 SVG) | 87.8 KB | 87.8 KB | 0% |
| **Total `public/images/`** | **1,584.6 KB** | **286.7 KB** | **−81.9%** |
