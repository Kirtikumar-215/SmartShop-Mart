/**
 * SmartShop Product Catalog & Safe CSV Parser Module
 * Loads, parses, validates, filters, and sorts products strictly from CSV.
 */
(function (root) {
  'use strict';

  var DEFAULT_PLACEHOLDER_IMAGE = 'images/placeholder-product.svg';

  var CATEGORY_ICON_MAP = {
    'personal care': 'bi-person-hearts',
    'oral care': 'bi-emoji-smile',
    'bath & body': 'bi-droplet',
    'hair care': 'bi-stars',
    'skin care': 'bi-brightness-high',
    'home cleaning': 'bi-bucket',
    grocery: 'bi-basket2',
    'snacks & food': 'bi-cookie',
    beverages: 'bi-cup-hot',
    'household essentials': 'bi-house-heart'
  };

  /**
   * RFC 4180 compliant CSV parser.
   * Handles quoted fields, escaped quotes (""), commas/newlines inside quotes,
   * UTF-8 BOM, and both CRLF and LF line endings.
   */
  function parseCsv(text) {
    if (typeof text !== 'string') return [];
    var clean = text.replace(/^\uFEFF/, '');
    var rows = [];
    var row = [];
    var field = '';
    var inQuotes = false;

    for (var i = 0; i < clean.length; i++) {
      var ch = clean[i];
      var next = clean[i + 1];

      if (inQuotes) {
        if (ch === '"') {
          if (next === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(field);
          field = '';
        } else if (ch === '\r') {
          if (next === '\n') i++;
          row.push(field);
          field = '';
          if (row.some(function (cell) { return cell.trim() !== ''; })) {
            rows.push(row);
          }
          row = [];
        } else if (ch === '\n') {
          row.push(field);
          field = '';
          if (row.some(function (cell) { return cell.trim() !== ''; })) {
            rows.push(row);
          }
          row = [];
        } else {
          field += ch;
        }
      }
    }

    if (field.length > 0 || row.length > 0) {
      row.push(field);
      if (row.some(function (cell) { return cell.trim() !== ''; })) {
        rows.push(row);
      }
    }

    return rows;
  }

  /**
   * Allows only safe relative asset paths or http(s) URLs.
   * Blocks javascript:, vbscript:, data:text/html, and protocol-relative tricks.
   */
  function sanitizeUrl(rawUrl, fallback) {
    var safeFallback = fallback || DEFAULT_PLACEHOLDER_IMAGE;
    if (typeof rawUrl !== 'string') return safeFallback;
    var trimmed = rawUrl.trim();
    if (!trimmed) return safeFallback;

    // Reject control characters and backslashes used to obfuscate URLs
    if (/[\u0000-\u001f\u007f]/.test(trimmed)) return safeFallback;

    var lower = trimmed.toLowerCase();
    if (
      lower.startsWith('javascript:') ||
      lower.startsWith('vbscript:') ||
      lower.startsWith('data:') ||
      lower.startsWith('//')
    ) {
      return safeFallback;
    }

    if (lower.startsWith('https://') || lower.startsWith('http://')) {
      try {
        var parsed = new URL(trimmed);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          return parsed.href;
        }
        return safeFallback;
      } catch (e) {
        return safeFallback;
      }
    }

    // Relative path (prevent directory traversal)
    if (trimmed.indexOf('..') !== -1) {
      return safeFallback;
    }
    return trimmed;
  }

  function normalizeAvailability(raw) {
    var value = String(raw || '').trim().toLowerCase();
    if (!value) return true;
    var outValues = ['out of stock', 'outofstock', 'unavailable', 'sold out', 'false', 'no', '0'];
    if (outValues.indexOf(value) !== -1) return false;
    var inValues = ['in stock', 'instock', 'available', 'yes', 'true', '1'];
    if (inValues.indexOf(value) !== -1) return true;
    return value.indexOf('out') === -1 && value.indexOf('unavail') === -1;
  }

  function parseBoolean(raw) {
    var value = String(raw || '').trim().toLowerCase();
    return value === 'true' || value === 'yes' || value === '1' || value === 'featured';
  }

  function roundMoney(amount) {
    return Math.round(Number(amount) * 100) / 100;
  }

  function parseAndValidateProducts(csvText) {
    var rows = parseCsv(csvText);
    var warnings = [];
    var errors = [];
    var products = [];

    if (rows.length === 0) {
      errors.push('CSV file is empty.');
      return { products: products, warnings: warnings, errors: errors };
    }

    var headers = rows[0].map(function (h) { return String(h || '').trim().toLowerCase(); });
    var required = ['id', 'name', 'category', 'price'];
    var missingCols = required.filter(function (col) { return headers.indexOf(col) === -1; });
    if (missingCols.length > 0) {
      errors.push('Missing required CSV columns: ' + missingCols.join(', '));
      return { products: products, warnings: warnings, errors: errors };
    }

    var colIndex = {};
    headers.forEach(function (h, i) { colIndex[h] = i; });

    var seenIds = Object.create(null);

    for (var r = 1; r < rows.length; r++) {
      var cells = rows[r];
      var rowNum = r + 1;

      var id = String(cells[colIndex.id] || '').trim();
      var name = String(cells[colIndex.name] || '').trim();
      var category = String(cells[colIndex.category] || '').trim();
      var rawPrice = String(cells[colIndex.price] || '').trim().replace(/[₹,\s]/g, '');
      var rawImage = colIndex.image !== undefined ? String(cells[colIndex.image] || '').trim() : '';
      var description = colIndex.description !== undefined ? String(cells[colIndex.description] || '').trim() : '';
      var rawAvailability = colIndex.availability !== undefined ? cells[colIndex.availability] : 'In Stock';
      var rawFeatured = colIndex.featured !== undefined ? cells[colIndex.featured] : 'false';

      if (!id || !name || !category) {
        warnings.push('Row ' + rowNum + ': skipped due to missing id, name, or category.');
        continue;
      }

      if (seenIds[id]) {
        warnings.push('Row ' + rowNum + ': duplicate product id "' + id + '" skipped.');
        continue;
      }

      var price = Number(rawPrice);
      if (!rawPrice || !Number.isFinite(price) || price < 0) {
        warnings.push('Row ' + rowNum + ': invalid price "' + rawPrice + '" for product "' + id + '".');
        continue;
      }

      seenIds[id] = true;
      var inStock = normalizeAvailability(rawAvailability);

      products.push({
        id: id,
        name: name,
        category: category,
        price: roundMoney(price),
        image: sanitizeUrl(rawImage, DEFAULT_PLACEHOLDER_IMAGE),
        description: description || 'Quality everyday product available at our store.',
        availability: inStock ? 'In Stock' : 'Out of Stock',
        inStock: inStock,
        featured: parseBoolean(rawFeatured),
        orderIndex: products.length
      });
    }

    return { products: products, warnings: warnings, errors: errors };
  }

  async function loadProducts(csvUrl) {
    var targetUrl = csvUrl || 'data/products.csv';
    var response = await fetch(targetUrl, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error('Could not load catalog (' + response.status + ' ' + response.statusText + ').');
    }
    var csvText = await response.text();
    var result = parseAndValidateProducts(csvText);
    if (result.errors.length > 0) {
      throw new Error(result.errors.join(' '));
    }
    return result;
  }

  function getCategoryIcon(categoryName) {
    var key = String(categoryName || '').trim().toLowerCase();
    return CATEGORY_ICON_MAP[key] || 'bi-tag';
  }

  function getCategories(products) {
    var map = Object.create(null);
    var order = [];
    (products || []).forEach(function (p) {
      if (!map[p.category]) {
        map[p.category] = { name: p.category, count: 0, icon: getCategoryIcon(p.category) };
        order.push(p.category);
      }
      map[p.category].count++;
    });
    return order.map(function (name) { return map[name]; });
  }

  function filterAndSortProducts(products, options) {
    var opts = options || {};
    var category = (opts.category || 'all').trim();
    var query = String(opts.query || '').trim().toLowerCase();
    var featuredOnly = Boolean(opts.featuredOnly);
    var inStockOnly = Boolean(opts.inStockOnly);
    var sort = opts.sort || 'default';

    var filtered = (products || []).filter(function (p) {
      if (category !== 'all' && p.category.toLowerCase() !== category.toLowerCase()) {
        return false;
      }
      if (featuredOnly && !p.featured) {
        return false;
      }
      if (inStockOnly && !p.inStock) {
        return false;
      }
      if (query) {
        var haystack = (p.name + ' ' + p.category + ' ' + p.description + ' ' + p.id).toLowerCase();
        var tokens = query.split(/\s+/).filter(Boolean);
        return tokens.every(function (token) { return haystack.indexOf(token) !== -1; });
      }
      return true;
    });

    filtered.sort(function (a, b) {
      if (sort === 'price-asc') return a.price - b.price || a.name.localeCompare(b.name);
      if (sort === 'price-desc') return b.price - a.price || a.name.localeCompare(b.name);
      if (sort === 'name-asc') return a.name.localeCompare(b.name);
      // Recommended: in-stock featured first, then original CSV order
      var scoreA = (a.inStock ? 2 : 0) + (a.featured ? 1 : 0);
      var scoreB = (b.inStock ? 2 : 0) + (b.featured ? 1 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return a.orderIndex - b.orderIndex;
    });

    return filtered;
  }

  function formatCurrency(amount, config) {
    var cfg = config || (typeof window !== 'undefined' && window.STORE_CONFIG) || {};
    var currency = cfg.CURRENCY || 'INR';
    var locale = cfg.CURRENCY_LOCALE || 'en-IN';
    var num = Number(amount);
    if (!Number.isFinite(num)) num = 0;
    var hasFraction = Math.abs(num - Math.round(num)) > 0.001;
    try {
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: currency,
        minimumFractionDigits: hasFraction ? 2 : 0,
        maximumFractionDigits: 2
      }).format(num);
    } catch (e) {
      return '₹' + (hasFraction ? num.toFixed(2) : Math.round(num));
    }
  }

  function attachImageFallback(imgEl, fallbackSrc) {
    var fallback = fallbackSrc || DEFAULT_PLACEHOLDER_IMAGE;
    imgEl.addEventListener('error', function onErr() {
      if (imgEl.dataset.fallbackApplied === '1') return;
      imgEl.dataset.fallbackApplied = '1';
      imgEl.src = fallback;
    });
  }

  var api = {
    DEFAULT_PLACEHOLDER_IMAGE: DEFAULT_PLACEHOLDER_IMAGE,
    parseCsv: parseCsv,
    sanitizeUrl: sanitizeUrl,
    normalizeAvailability: normalizeAvailability,
    parseAndValidateProducts: parseAndValidateProducts,
    loadProducts: loadProducts,
    getCategoryIcon: getCategoryIcon,
    getCategories: getCategories,
    filterAndSortProducts: filterAndSortProducts,
    formatCurrency: formatCurrency,
    attachImageFallback: attachImageFallback
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.SmartShopProducts = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
