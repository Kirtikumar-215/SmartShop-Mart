/**
 * SmartShop Cart Module
 * Persists only { id, quantity } in localStorage and ALWAYS recalculates
 * prices, subtotals, availability, and totals from the latest CSV catalog.
 */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'smartshop_cart_v1';
  var MAX_QTY = 99;

  function toPaise(amount) {
    return Math.round(Number(amount || 0) * 100);
  }

  function fromPaise(paise) {
    return Math.round(paise) / 100;
  }

  function clampQty(qty) {
    var n = Math.floor(Number(qty));
    if (!Number.isFinite(n) || n < 1) return 0;
    return Math.min(n, MAX_QTY);
  }

  function createCartManager(options) {
    var opts = options || {};
    var storage = opts.storage || (typeof window !== 'undefined' ? window.localStorage : null);
    var storageKey = opts.storageKey || STORAGE_KEY;
    var catalogMap = Object.create(null);
    var rawItems = loadRaw();
    var listeners = [];

    function loadRaw() {
      if (!storage) return [];
      try {
        var text = storage.getItem(storageKey);
        if (!text) return [];
        var parsed = JSON.parse(text);
        if (!Array.isArray(parsed)) return [];
        var clean = [];
        var seen = Object.create(null);
        parsed.forEach(function (entry) {
          if (!entry || typeof entry.id !== 'string') return;
          var id = entry.id.trim();
          var qty = clampQty(entry.quantity);
          if (!id || qty <= 0 || seen[id]) return;
          seen[id] = true;
          clean.push({ id: id, quantity: qty });
        });
        return clean;
      } catch (e) {
        return [];
      }
    }

    function persist() {
      if (!storage) return;
      try {
        storage.setItem(storageKey, JSON.stringify(rawItems));
      } catch (e) {
        // Storage quota or privacy mode fallback: keep in-memory state working
      }
    }

    function emit() {
      var summary = getSummary();
      listeners.forEach(function (fn) {
        try {
          fn(summary);
        } catch (e) {
          // Isolate listener errors
        }
      });
    }

    function setCatalog(products) {
      catalogMap = Object.create(null);
      (products || []).forEach(function (p) {
        if (p && p.id) {
          catalogMap[p.id] = p;
        }
      });
      emit();
    }

    function findIndex(id) {
      for (var i = 0; i < rawItems.length; i++) {
        if (rawItems[i].id === id) return i;
      }
      return -1;
    }

    function getItemQuantity(id) {
      var idx = findIndex(id);
      return idx >= 0 ? rawItems[idx].quantity : 0;
    }

    function addItem(productId, quantity) {
      var id = String(productId || '').trim();
      var qtyToAdd = clampQty(quantity === undefined ? 1 : quantity);
      if (!id || qtyToAdd <= 0) {
        return { ok: false, reason: 'invalid' };
      }

      var product = catalogMap[id];
      if (Object.keys(catalogMap).length > 0) {
        if (!product) return { ok: false, reason: 'not_found' };
        if (!product.inStock) return { ok: false, reason: 'out_of_stock' };
      }

      var idx = findIndex(id);
      if (idx >= 0) {
        var nextQty = Math.min(rawItems[idx].quantity + qtyToAdd, MAX_QTY);
        rawItems[idx].quantity = nextQty;
      } else {
        rawItems.push({ id: id, quantity: qtyToAdd });
      }
      persist();
      emit();
      return { ok: true, quantity: getItemQuantity(id) };
    }

    function setQuantity(productId, quantity) {
      var id = String(productId || '').trim();
      var idx = findIndex(id);
      if (idx < 0) return { ok: false, reason: 'not_found' };

      var nextQty = clampQty(quantity);
      if (nextQty <= 0) {
        rawItems.splice(idx, 1);
      } else {
        rawItems[idx].quantity = nextQty;
      }
      persist();
      emit();
      return { ok: true, quantity: nextQty };
    }

    function increment(productId) {
      var current = getItemQuantity(productId);
      if (current >= MAX_QTY) return { ok: false, reason: 'max_qty' };
      return setQuantity(productId, current + 1);
    }

    function decrement(productId) {
      var current = getItemQuantity(productId);
      if (current <= 0) return { ok: false, reason: 'not_found' };
      return setQuantity(productId, current - 1);
    }

    function removeItem(productId) {
      var id = String(productId || '').trim();
      var idx = findIndex(id);
      if (idx < 0) return false;
      rawItems.splice(idx, 1);
      persist();
      emit();
      return true;
    }

    function removeUnavailable() {
      var before = rawItems.length;
      rawItems = rawItems.filter(function (entry) {
        var product = catalogMap[entry.id];
        return Boolean(product && product.inStock);
      });
      if (rawItems.length !== before) {
        persist();
        emit();
      }
      return before - rawItems.length;
    }

    function clear() {
      rawItems = [];
      persist();
      emit();
    }

    function getSummary() {
      var items = [];
      var validItems = [];
      var unavailableItems = [];
      var totalItems = 0;
      var validItemCount = 0;
      var grandTotalPaise = 0;

      rawItems.forEach(function (entry) {
        var product = catalogMap[entry.id];
        if (!product) {
          var missingItem = {
            id: entry.id,
            name: 'Unavailable Product (' + entry.id + ')',
            category: 'Catalog',
            price: 0,
            image: 'images/placeholder-product.svg',
            quantity: entry.quantity,
            subtotal: 0,
            inStock: false,
            missing: true
          };
          items.push(missingItem);
          unavailableItems.push(missingItem);
          totalItems += entry.quantity;
          return;
        }

        var unitPaise = toPaise(product.price);
        var subtotalPaise = unitPaise * entry.quantity;
        var item = {
          id: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          image: product.image,
          quantity: entry.quantity,
          subtotal: fromPaise(subtotalPaise),
          inStock: product.inStock,
          missing: false
        };

        items.push(item);
        totalItems += entry.quantity;

        if (product.inStock) {
          validItems.push(item);
          validItemCount += entry.quantity;
          grandTotalPaise += subtotalPaise;
        } else {
          unavailableItems.push(item);
        }
      });

      return {
        items: items,
        validItems: validItems,
        unavailableItems: unavailableItems,
        totalItems: totalItems,
        validItemCount: validItemCount,
        grandTotal: fromPaise(grandTotalPaise)
      };
    }

    function onChange(listener) {
      if (typeof listener !== 'function') return function () {};
      listeners.push(listener);
      return function unsubscribe() {
        var idx = listeners.indexOf(listener);
        if (idx >= 0) listeners.splice(idx, 1);
      };
    }

    return {
      MAX_QTY: MAX_QTY,
      setCatalog: setCatalog,
      getItemQuantity: getItemQuantity,
      addItem: addItem,
      setQuantity: setQuantity,
      increment: increment,
      decrement: decrement,
      removeItem: removeItem,
      removeUnavailable: removeUnavailable,
      clear: clear,
      getSummary: getSummary,
      onChange: onChange
    };
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    MAX_QTY: MAX_QTY,
    createCartManager: createCartManager
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.SmartShopCart = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
