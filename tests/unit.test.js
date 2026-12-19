/**
 * SmartShop Unit Test Suite (Zero dependencies — uses Node assert)
 * Run: npm run test:unit
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const storeConfig = require(path.join(ROOT, 'config', 'store-config.js'));
const Products = require(path.join(ROOT, 'public', 'js', 'products.js'));
const CartModule = require(path.join(ROOT, 'public', 'js', 'cart.js'));
const WhatsApp = require(path.join(ROOT, 'public', 'js', 'whatsapp.js'));
const Checkout = require(path.join(ROOT, 'public', 'js', 'checkout.js'));

function createMemoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k)
  };
}

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  PASS  ' + name);
  } catch (err) {
    failed++;
    console.error('  FAIL  ' + name);
    console.error('        ' + err.message);
  }
}

console.log('Running SmartShop Unit Tests...\n');

// --- Store Config ---
test('Centralized store-config.js has all required fields', () => {
  const required = [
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
  for (const key of required) {
    assert.ok(storeConfig[key] && String(storeConfig[key]).trim().length > 0, `Missing ${key}`);
  }
  assert.strictEqual(storeConfig.CURRENCY, 'INR');
  assert.strictEqual(storeConfig.CURRENCY_LOCALE, 'en-IN');
});

// --- CSV Parsing & Validation ---
test('parseCsv handles BOM, CRLF, quoted commas, and escaped quotes', () => {
  const csv = '\uFEFFid,name,description\r\n1,"Item, One","He said ""fresh""\nand crisp"\r\n2,Item Two,Plain';
  const rows = Products.parseCsv(csv);
  assert.strictEqual(rows.length, 3);
  assert.deepStrictEqual(rows[1], ['1', 'Item, One', 'He said "fresh"\nand crisp']);
  assert.deepStrictEqual(rows[2], ['2', 'Item Two', 'Plain']);
});

test('parseAndValidateProducts rejects bad prices, missing fields, and duplicate IDs', () => {
  const csv = [
    'id,name,category,price,image,description,availability,featured',
    'A1,Good Soap,Bath & Body,55,images/a1.svg,Clean soap,In Stock,true',
    'A1,Duplicate Soap,Bath & Body,60,images/dup.svg,Dup,In Stock,false',
    'A2,Bad Price,Grocery,-10,images/a2.svg,Neg,In Stock,false',
    'A3,NaN Price,Grocery,abc,images/a3.svg,Bad,In Stock,false',
    ',No ID,Grocery,20,images/x.svg,No id,In Stock,false',
    'A4,Out Item,Oral Care,120,,No image,Out of Stock,no'
  ].join('\n');

  const res = Products.parseAndValidateProducts(csv);
  assert.strictEqual(res.errors.length, 0);
  assert.strictEqual(res.products.length, 2);
  assert.strictEqual(res.warnings.length, 4);
  assert.strictEqual(res.products[0].id, 'A1');
  assert.strictEqual(res.products[0].featured, true);
  assert.strictEqual(res.products[1].id, 'A4');
  assert.strictEqual(res.products[1].inStock, false);
  assert.strictEqual(res.products[1].image, Products.DEFAULT_PLACEHOLDER_IMAGE);
});

test('parseAndValidateProducts errors on missing required columns', () => {
  const res = Products.parseAndValidateProducts('id,name\n1,Test');
  assert.strictEqual(res.errors.length, 1);
  assert.match(res.errors[0], /category.*price/);
});

test('sanitizeUrl blocks dangerous schemes and traversal', () => {
  const fallback = Products.DEFAULT_PLACEHOLDER_IMAGE;
  assert.strictEqual(Products.sanitizeUrl('javascript:alert(1)'), fallback);
  assert.strictEqual(Products.sanitizeUrl('JAVASCRIPT:alert(1)'), fallback);
  assert.strictEqual(Products.sanitizeUrl('vbscript:msgbox(1)'), fallback);
  assert.strictEqual(Products.sanitizeUrl('data:text/html,<script>alert(1)</script>'), fallback);
  assert.strictEqual(Products.sanitizeUrl('//evil.example/x.png'), fallback);
  assert.strictEqual(Products.sanitizeUrl('../../secret.png'), fallback);
  assert.strictEqual(Products.sanitizeUrl('images/products/soap.svg'), 'images/products/soap.svg');
  assert.strictEqual(Products.sanitizeUrl('https://cdn.example.com/a.jpg'), 'https://cdn.example.com/a.jpg');
});

test('Real public/data/products.csv has 40+ products, 10 categories, and all local assets exist', () => {
  const csvPath = path.join(ROOT, 'public', 'data', 'products.csv');
  const csvText = fs.readFileSync(csvPath, 'utf8');
  const res = Products.parseAndValidateProducts(csvText);

  assert.strictEqual(res.errors.length, 0);
  assert.strictEqual(res.warnings.length, 0, 'Unexpected warnings: ' + res.warnings.join('; '));
  assert.ok(res.products.length >= 40, `Expected >=40 products, got ${res.products.length}`);

  const categories = Products.getCategories(res.products).map((c) => c.name);
  const expectedCategories = [
    'Personal Care',
    'Oral Care',
    'Bath & Body',
    'Hair Care',
    'Skin Care',
    'Home Cleaning',
    'Grocery',
    'Snacks & Food',
    'Beverages',
    'Household Essentials'
  ];
  for (const cat of expectedCategories) {
    assert.ok(categories.includes(cat), `Missing category: ${cat}`);
  }

  for (const p of res.products) {
    assert.ok(p.price > 0, `Invalid price for ${p.id}`);
    const fullImg = path.join(ROOT, 'public', p.image);
    assert.ok(fs.existsSync(fullImg), `Missing local image for ${p.id}: ${fullImg}`);
  }
});

test('filterAndSortProducts supports category, multi-token search, featured, stock, and price sorting', () => {
  const sample = [
    { id: '1', name: 'Colgate Toothpaste', category: 'Oral Care', price: 120, description: 'Strong teeth', inStock: true, featured: true, orderIndex: 0 },
    { id: '2', name: 'Lux Soap', category: 'Bath & Body', price: 55, description: 'Floral', inStock: true, featured: false, orderIndex: 1 },
    { id: '3', name: 'Amul Ghee', category: 'Grocery', price: 335, description: 'Pure butter', inStock: false, featured: false, orderIndex: 2 },
    { id: '4', name: 'Dove Cream Bar', category: 'Bath & Body', price: 195, description: 'Gentle', inStock: true, featured: true, orderIndex: 3 }
  ];

  assert.strictEqual(Products.filterAndSortProducts(sample, { category: 'Bath & Body' }).length, 2);
  assert.strictEqual(Products.filterAndSortProducts(sample, { query: 'colgate teeth' }).length, 1);
  assert.strictEqual(Products.filterAndSortProducts(sample, { featuredOnly: true }).length, 2);
  assert.strictEqual(Products.filterAndSortProducts(sample, { inStockOnly: true }).length, 3);

  const asc = Products.filterAndSortProducts(sample, { sort: 'price-asc' });
  assert.deepStrictEqual(asc.map((p) => p.price), [55, 120, 195, 335]);

  const desc = Products.filterAndSortProducts(sample, { sort: 'price-desc' });
  assert.deepStrictEqual(desc.map((p) => p.price), [335, 195, 120, 55]);
});

// --- Cart Manager ---
test('Cart persists IDs/qty only and recalculates totals using latest CSV prices', () => {
  const storage = createMemoryStorage();
  const catalogV1 = [
    { id: 'P1', name: 'Colgate', category: 'Oral Care', price: 120, inStock: true, image: 'a.svg' },
    { id: 'P2', name: 'Lux', category: 'Bath & Body', price: 55.25, inStock: true, image: 'b.svg' },
    { id: 'P3', name: 'Ghee', category: 'Grocery', price: 335, inStock: false, image: 'c.svg' }
  ];

  const cart1 = CartModule.createCartManager({ storage });
  cart1.setCatalog(catalogV1);
  assert.strictEqual(cart1.addItem('P1', 2).ok, true);
  assert.strictEqual(cart1.addItem('P2', 3).ok, true);
  assert.strictEqual(cart1.addItem('P3', 1).ok, false); // Out of stock rejected
  assert.strictEqual(cart1.addItem('P1', -5).ok, false); // Negative qty rejected

  const s1 = cart1.getSummary();
  assert.strictEqual(s1.validItemCount, 5);
  assert.strictEqual(s1.grandTotal, 405.75); // 240 + 165.75

  // Ensure stored JSON doesn't keep stale prices
  const storedRaw = JSON.parse(storage.getItem(CartModule.STORAGE_KEY));
  assert.strictEqual(storedRaw[0].price, undefined);

  // Reload cart with updated CSV price (P1 raised 120 -> 130) & P2 now out of stock
  const catalogV2 = [
    { id: 'P1', name: 'Colgate', category: 'Oral Care', price: 130, inStock: true, image: 'a.svg' },
    { id: 'P2', name: 'Lux', category: 'Bath & Body', price: 55.25, inStock: false, image: 'b.svg' }
  ];
  const cart2 = CartModule.createCartManager({ storage });
  cart2.setCatalog(catalogV2);
  const s2 = cart2.getSummary();
  assert.strictEqual(s2.validItemCount, 2);
  assert.strictEqual(s2.unavailableItems.length, 1);
  assert.strictEqual(s2.grandTotal, 260); // 2 * 130
});

test('Cart increment, decrement, remove, clamp MAX_QTY, and clear work cleanly', () => {
  const cart = CartModule.createCartManager({ storage: createMemoryStorage() });
  cart.setCatalog([{ id: 'P1', name: 'Soap', category: 'Bath', price: 50, inStock: true, image: 'x.svg' }]);

  cart.addItem('P1', 1);
  cart.increment('P1');
  assert.strictEqual(cart.getItemQuantity('P1'), 2);
  cart.decrement('P1');
  assert.strictEqual(cart.getItemQuantity('P1'), 1);
  cart.setQuantity('P1', 500);
  assert.strictEqual(cart.getItemQuantity('P1'), CartModule.MAX_QTY);
  cart.decrement('P1');
  assert.strictEqual(cart.getItemQuantity('P1'), 98);
  cart.setQuantity('P1', 0);
  assert.strictEqual(cart.getItemQuantity('P1'), 0);

  cart.addItem('P1', 2);
  assert.strictEqual(cart.removeItem('P1'), true);
  cart.addItem('P1', 3);
  cart.clear();
  assert.strictEqual(cart.getSummary().totalItems, 0);
});

// --- Checkout Validation ---
test('validateCustomerDetails validates Indian phone formats and required fields', () => {
  const bad = Checkout.validateCustomerDetails({ name: 'A', phone: '12345', address: 'Hi' });
  assert.strictEqual(bad.valid, false);
  assert.ok(bad.errors.name && bad.errors.phone && bad.errors.address);

  const good1 = Checkout.validateCustomerDetails({
    name: 'Rahul Sharma',
    phone: '+91 98765 43210',
    address: 'Navrangpura, Ahmedabad 380009',
    notes: 'Leave at gate'
  });
  assert.strictEqual(good1.valid, true);
  assert.strictEqual(good1.sanitized.phone, '9876543210');

  const good2 = Checkout.validateCustomerDetails({
    name: 'Priya',
    phone: '09123456789',
    address: 'Satellite Road, Ahmedabad'
  });
  assert.strictEqual(good2.valid, true);
  assert.strictEqual(good2.sanitized.phone, '9123456789');
});

// --- WhatsApp Order Formatting & URL ---
test('WhatsApp message includes shop name, customer, every item, subtotals, total, and encodes cleanly', () => {
  const summary = {
    validItems: [
      { name: 'Colgate Toothpaste & Brush', price: 120, quantity: 2, subtotal: 240 },
      { name: 'Lux Soap', price: 55, quantity: 3, subtotal: 165 }
    ],
    validItemCount: 5,
    grandTotal: 405
  };

  const msg = WhatsApp.formatOrderMessage({
    config: { SHOP_NAME: 'My Test Mart', CURRENCY: 'INR', CURRENCY_LOCALE: 'en-IN' },
    customer: { name: 'Rahul', phone: '9876543210', address: 'Ahmedabad #12', notes: 'Call before delivery' },
    summary
  });

  assert.ok(msg.includes('Shop: My Test Mart'));
  assert.ok(msg.includes('Name: Rahul'));
  assert.ok(msg.includes('Phone: 9876543210'));
  assert.ok(msg.includes('Address: Ahmedabad #12'));
  assert.ok(msg.includes('1. Colgate Toothpaste & Brush'));
  assert.ok(msg.includes('Subtotal: ₹240'));
  assert.ok(msg.includes('2. Lux Soap'));
  assert.ok(msg.includes('Subtotal: ₹165'));
  assert.ok(msg.includes('TOTAL ITEMS: 5'));
  assert.ok(msg.includes('GRAND TOTAL: ₹405'));
  assert.ok(msg.includes('Customer Notes: Call before delivery'));

  const url = WhatsApp.buildWhatsAppUrl('9876543210', msg);
  assert.ok(url.startsWith('https://wa.me/919876543210?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.strictEqual(decoded, msg);
});

test('WhatsApp number normalization supports +91, spaces, leading 0, and plain 10-digit', () => {
  assert.strictEqual(WhatsApp.normalizeWhatsAppNumber('+91 98765 43210'), '919876543210');
  assert.strictEqual(WhatsApp.normalizeWhatsAppNumber('09876543210'), '919876543210');
  assert.strictEqual(WhatsApp.normalizeWhatsAppNumber('9876543210'), '919876543210');
  assert.strictEqual(WhatsApp.normalizeWhatsAppNumber('919876543210'), '919876543210');
});

console.log(`\nUnit Test Summary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
