/**
 * SmartShop Static Build Script (Netlify & Local Production)
 * ------------------------------------------------------------------
 * 1. Validates centralized config/store-config.js
 * 2. Syncs config/store-config.js -> public/config/store-config.js
 * 3. Validates public/data/products.csv using the exact runtime parser
 *
 * Run: npm run build
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CONFIG_SRC = path.join(ROOT, 'config', 'store-config.js');
const CONFIG_DEST_DIR = path.join(ROOT, 'public', 'config');
const CONFIG_DEST = path.join(CONFIG_DEST_DIR, 'store-config.js');
const CSV_PATH = path.join(ROOT, 'public', 'data', 'products.csv');

const Products = require(path.join(ROOT, 'public', 'js', 'products.js'));
const WhatsApp = require(path.join(ROOT, 'public', 'js', 'whatsapp.js'));

function runBuild() {
  if (!fs.existsSync(CONFIG_SRC)) {
    throw new Error('Missing centralized store config at: ' + CONFIG_SRC);
  }

  delete require.cache[require.resolve(CONFIG_SRC)];
  const config = require(CONFIG_SRC);

  const requiredConfigKeys = [
    'SHOP_NAME',
    'OWNER_NAME',
    'SHOP_ADDRESS',
    'SHOP_PHONE',
    'WHATSAPP_NUMBER',
    'SHOP_LOGO',
    'SHOP_DESCRIPTION',
    'CURRENCY',
    'CURRENCY_LOCALE'
  ];

  const missingKeys = requiredConfigKeys.filter((k) => !config[k] || String(config[k]).trim() === '');
  if (missingKeys.length > 0) {
    throw new Error('Missing required store-config.js fields: ' + missingKeys.join(', '));
  }

  const normalizedWa = WhatsApp.normalizeWhatsAppNumber(config.WHATSAPP_NUMBER);
  if (!normalizedWa || normalizedWa.length < 11) {
    throw new Error('Invalid WHATSAPP_NUMBER in config/store-config.js: ' + config.WHATSAPP_NUMBER);
  }

  // Optional THEME hex validation
  if (config.THEME && typeof config.THEME === 'object') {
    ['BRAND_COLOR', 'BRAND_DARK_COLOR', 'MINT_COLOR'].forEach((key) => {
      const val = config.THEME[key];
      if (val && !/^#[0-9a-fA-F]{6}$/.test(String(val).trim())) {
        throw new Error(`Invalid hex color for THEME.${key} in config/store-config.js: ${val}`);
      }
    });
  }

  // Copy canonical config into publish/config/
  fs.mkdirSync(CONFIG_DEST_DIR, { recursive: true });
  fs.copyFileSync(CONFIG_SRC, CONFIG_DEST);

  // Validate CSV catalog
  if (!fs.existsSync(CSV_PATH)) {
    throw new Error('Missing product catalog at: ' + CSV_PATH);
  }
  const csvText = fs.readFileSync(CSV_PATH, 'utf8');
  const parsed = Products.parseAndValidateProducts(csvText);

  if (parsed.errors.length > 0) {
    throw new Error('CSV validation failed: ' + parsed.errors.join(' | '));
  }

  const categories = Products.getCategories(parsed.products);

  console.log('SmartShop build succeeded!');
  console.log('  Store Name: ' + config.SHOP_NAME);
  console.log('  WhatsApp:   ' + normalizedWa);
  console.log('  Products:   ' + parsed.products.length);
  console.log('  Categories: ' + categories.length + ' (' + categories.map((c) => c.name).join(', ') + ')');
  console.log('  Synced:     config/store-config.js -> public/config/store-config.js');
  if (parsed.warnings.length > 0) {
    console.warn('  CSV Warnings:');
    parsed.warnings.forEach((w) => console.warn('    - ' + w));
  }

  // Pre-launch reminder for placeholder/sample configuration
  const placeholders = [];
  if (normalizedWa === '919876543210') placeholders.push('WHATSAPP_NUMBER is still sample number 919876543210');
  if (String(config.OWNER_NAME).trim() === 'Rajesh Patel') placeholders.push('OWNER_NAME is still sample value "Rajesh Patel"');
  if (String(config.SHOP_NAME).trim() === 'SmartShop Mart') placeholders.push('SHOP_NAME is still sample value "SmartShop Mart"');
  if (String(config.EMAIL || '').includes('.example')) placeholders.push('EMAIL uses placeholder domain (.example)');
  if (placeholders.length > 0) {
    console.warn('\n  PRE-LAUNCH WARNING (replace before live production deploy):');
    placeholders.forEach((w) => console.warn('    - ' + w));
  }
}

try {
  runBuild();
} catch (err) {
  console.error('Build failed:', err.message);
  process.exit(1);
}
