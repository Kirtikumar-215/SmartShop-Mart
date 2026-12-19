/**
 * SmartShop WhatsApp Click-to-Chat Order Formatter
 * Builds complete, properly encoded WhatsApp order messages from
 * centralized store config, validated customer details, and latest cart totals.
 */
(function (root) {
  'use strict';

  function formatMoney(amount, config) {
    if (typeof root !== 'undefined' && root.SmartShopProducts && root.SmartShopProducts.formatCurrency) {
      return root.SmartShopProducts.formatCurrency(amount, config);
    }
    var cfg = config || {};
    var num = Number(amount || 0);
    var hasFraction = Math.abs(num - Math.round(num)) > 0.001;
    try {
      return new Intl.NumberFormat(cfg.CURRENCY_LOCALE || 'en-IN', {
        style: 'currency',
        currency: cfg.CURRENCY || 'INR',
        minimumFractionDigits: hasFraction ? 2 : 0,
        maximumFractionDigits: 2
      }).format(num);
    } catch (e) {
      return '₹' + (hasFraction ? num.toFixed(2) : Math.round(num));
    }
  }

  /**
   * Normalizes a WhatsApp number for wa.me links.
   * Strips non-digits and prepends India country code (91) if 10 digits provided.
   */
  function normalizeWhatsAppNumber(raw) {
    var digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 11 && digits.charAt(0) === '0') {
      digits = '91' + digits.slice(1);
    } else if (digits.length === 10) {
      digits = '91' + digits;
    }
    return digits;
  }

  /**
   * Generates the complete formatted order text without truncation.
   */
  function formatOrderMessage(params) {
    var opts = params || {};
    var config = opts.config || {};
    var customer = opts.customer || {};
    var summary = opts.summary || { validItems: [], validItemCount: 0, grandTotal: 0 };

    var shopName = String(config.SHOP_NAME || 'SmartShop').trim();
    var lines = [];

    lines.push('NEW ORDER');
    lines.push('');
    lines.push('Shop: ' + shopName);
    lines.push('');
    lines.push('Customer Details:');
    lines.push('Name: ' + String(customer.name || '').trim());
    lines.push('Phone: ' + String(customer.phone || '').trim());
    lines.push('Address: ' + String(customer.address || '').trim());
    lines.push('');
    lines.push('ORDER ITEMS:');
    lines.push('');

    (summary.validItems || []).forEach(function (item, idx) {
      lines.push(idx + 1 + '. ' + item.name);
      lines.push('   Price: ' + formatMoney(item.price, config));
      lines.push('   Quantity: ' + item.quantity);
      lines.push('   Subtotal: ' + formatMoney(item.subtotal, config));
      lines.push('');
    });

    lines.push('-------------------------');
    lines.push('TOTAL ITEMS: ' + summary.validItemCount);
    lines.push('GRAND TOTAL: ' + formatMoney(summary.grandTotal, config));
    lines.push('-------------------------');

    var notes = String(customer.notes || '').trim();
    if (notes) {
      lines.push('');
      lines.push('Customer Notes: ' + notes);
    }

    lines.push('');
    lines.push('Thank you for your order!');

    return lines.join('\n');
  }

  function buildWhatsAppUrl(whatsappNumber, message) {
    var normalized = normalizeWhatsAppNumber(whatsappNumber);
    if (!normalized || normalized.length < 11) {
      throw new Error('Invalid store WhatsApp number configured in config/store-config.js.');
    }
    return 'https://wa.me/' + normalized + '?text=' + encodeURIComponent(String(message || ''));
  }

  function buildGeneralInquiryUrl(config) {
    var cfg = config || {};
    var message = 'Hello ' + (cfg.SHOP_NAME || 'SmartShop') + ', I would like to inquire about products and availability.';
    return buildWhatsAppUrl(cfg.WHATSAPP_NUMBER, message);
  }

  var api = {
    normalizeWhatsAppNumber: normalizeWhatsAppNumber,
    formatOrderMessage: formatOrderMessage,
    buildWhatsAppUrl: buildWhatsAppUrl,
    buildGeneralInquiryUrl: buildGeneralInquiryUrl
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.SmartShopWhatsApp = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
