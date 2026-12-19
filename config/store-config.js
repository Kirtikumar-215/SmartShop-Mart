/**
 * SmartShop Centralized Store Configuration
 * ------------------------------------------------------------------
 * Update your shop details here once. All changes automatically apply
 * to the header, footer, contact section, page title, and WhatsApp
 * order messages after rebuilding/reloading.
 *
 * WHATSAPP_NUMBER format: Country code + 10-digit mobile number
 * without "+", spaces, or dashes (example for India: 919876543210).
 */
(function (root) {
  'use strict';

  var STORE_CONFIG = {
    SHOP_NAME: 'SmartShop Mart',
    OWNER_NAME: 'Rajesh Patel',
    SHOP_ADDRESS: 'Shop 12, Shanti Complex, Navrangpura, Ahmedabad, Gujarat 380009',
    SHOP_PHONE: '+91 98765 43210',
    WHATSAPP_NUMBER: '919876543210',
    SHOP_LOGO: 'images/logo.svg',
    SHOP_DESCRIPTION:
      'Your trusted neighborhood retail store for daily groceries, personal care, home cleaning, snacks, beverages, and household essentials — delivered fresh to your doorstep.',
    CURRENCY: 'INR',
    CURRENCY_LOCALE: 'en-IN',
    TAGLINE: 'Daily Essentials, Delivered Fast',
    BUSINESS_HOURS: 'Mon – Sun: 8:00 AM – 10:00 PM',
    DELIVERY_NOTE: 'Same-day local delivery on orders placed before 7:00 PM. Pay on delivery or via UPI upon confirmation.',
    EMAIL: 'hello@smartshopmart.example',

    // Optional per-shop branding colors (6-digit hex codes)
    THEME: {
      BRAND_COLOR: '#0e6f4e',
      BRAND_DARK_COLOR: '#094a34',
      MINT_COLOR: '#ebf5f0'
    },

    // Optional per-shop cart storage key (keep unique when testing multiple shops on localhost)
    CART_STORAGE_KEY: 'smartshop_cart_v1'
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = STORE_CONFIG;
  }
  if (root) {
    root.STORE_CONFIG = STORE_CONFIG;
  }
})(typeof window !== 'undefined' ? window : globalThis);
