/**
 * Generates crisp, studio-styled local SVG product packshots for every row
 * in public/data/products.csv whose image path ends with .svg under
 * public/images/products/.
 *
 * Run: node scripts/generate-product-svgs.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CSV_PATH = path.join(ROOT, 'public', 'data', 'products.csv');
const OUT_DIR = path.join(ROOT, 'public', 'images', 'products');

fs.mkdirSync(OUT_DIR, { recursive: true });

function parseCsvLine(line) {
  const fields = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  fields.push(cur);
  return fields;
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapLabel(text, maxChars = 13, maxLines = 2) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? current + ' ' + w : w;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines.slice(0, maxLines).map((l) => (l.length > maxChars + 2 ? l.slice(0, maxChars) + '…' : l));
}

const STYLES = {
  P001: { shape: 'tube', c1: '#D92626', c2: '#A31616', accent: '#FFFFFF', bg: '#FDF2F2', brand: 'Colgate', title: 'Strong Teeth', weight: '200g' },
  P002: { shape: 'tube', c1: '#E11D48', c2: '#9F1239', accent: '#FFE4E6', bg: '#FFF1F2', brand: 'Closeup', title: 'Everfresh Gel', weight: '150g' },
  P003: { shape: 'tube', c1: '#1D4ED8', c2: '#1E3A8A', accent: '#DBEAFE', bg: '#EFF6FF', brand: 'Pepsodent', title: 'Germicheck', weight: '200g' },
  P004: { shape: 'tube', c1: '#0F766E', c2: '#115E59', accent: '#CCFBF1', bg: '#F0FDFA', brand: 'Sensodyne', title: 'Fresh Mint', weight: '70g' },
  P005: { shape: 'blister', c1: '#0284C7', c2: '#0369A1', accent: '#E0F2FE', bg: '#F0F9FF', brand: 'Oral-B', title: 'Toothbrush', weight: 'Pack of 4' },
  P006: { shape: 'soap', c1: '#DB2777', c2: '#9D174D', accent: '#FCE7F3', bg: '#FDF2F8', brand: 'Lux', title: 'Velvet Touch', weight: '3 × Bar' },
  P007: { shape: 'soap', c1: '#2563EB', c2: '#1E40AF', accent: '#FFFFFF', bg: '#F1F5FD', brand: 'Dove', title: 'Cream Bar', weight: '3 × Bar' },
  P008: { shape: 'soap', c1: '#DC2626', c2: '#991B1B', accent: '#FEE2E2', bg: '#FEF2F2', brand: 'Lifebuoy', title: 'Total 10', weight: '4 × Bar' },
  P009: { shape: 'soap', c1: '#15803D', c2: '#166534', accent: '#DCFCE7', bg: '#F0FDF4', brand: 'Dettol', title: 'Original Soap', weight: '4 × Bar' },
  P010: { shape: 'pouch', c1: '#16A34A', c2: '#166534', accent: '#DCFCE7', bg: '#F0FDF4', brand: 'Dettol', title: 'Handwash Refill', weight: '750ml' },
  P011: { shape: 'bottle', c1: '#0284C7', c2: '#1E40AF', accent: '#E0F2FE', bg: '#EFF8FF', brand: 'H & S', title: 'Cool Menthol', weight: '340ml' },
  P012: { shape: 'bottle', c1: '#0EA5E9', c2: '#0369A1', accent: '#E0F2FE', bg: '#F0F9FF', brand: 'Clinic Plus', title: 'Strong & Long', weight: '340ml' },
  P013: { shape: 'bottle', c1: '#B45309', c2: '#78350F', accent: '#FEF3C7', bg: '#FFFBEB', brand: 'Pantene', title: 'Silky Smooth', weight: '340ml' },
  P014: { shape: 'bottle', c1: '#1D4ED8', c2: '#1E3A8A', accent: '#DBEAFE', bg: '#EFF6FF', brand: 'Parachute', title: 'Coconut Oil', weight: '500ml' },
  P015: { shape: 'bottle', c1: '#166534', c2: '#14532D', accent: '#DCFCE7', bg: '#F0FDF4', brand: 'Dabur', title: 'Amla Oil', weight: '275ml' },
  P016: { shape: 'jar', c1: '#EC4899', c2: '#BE185D', accent: '#FCE7F3', bg: '#FDF2F8', brand: "Pond's", title: 'Day Cream', weight: '50g' },
  P017: { shape: 'bottle', c1: '#92400E', c2: '#5C2809', accent: '#FDE68A', bg: '#FEF9EE', brand: 'Vaseline', title: 'Cocoa Lotion', weight: '400ml' },
  P018: { shape: 'jar', c1: '#1E40AF', c2: '#172554', accent: '#DBEAFE', bg: '#EFF6FF', brand: 'Nivea', title: 'Soft Cream', weight: '200ml' },
  P019: { shape: 'tube', c1: '#15803D', c2: '#065F46', accent: '#D1FAE5', bg: '#ECFDF5', brand: 'Himalaya', title: 'Neem Wash', weight: '150ml' },
  P020: { shape: 'bottle', c1: '#15803D', c2: '#14532D', accent: '#FDE68A', bg: '#F0FDF4', brand: 'Dettol', title: 'Antiseptic', weight: '250ml' },
  P021: { shape: 'can', c1: '#1D4ED8', c2: '#1E3A8A', accent: '#BFDBFE', bg: '#EFF6FF', brand: 'Nivea', title: 'Fresh Active', weight: '150ml' },
  P022: { shape: 'box', c1: '#7E22CE', c2: '#581C87', accent: '#F3E8FF', bg: '#FAF5FF', brand: 'Whisper', title: 'Ultra Clean', weight: '15 Pads' },
  P023: { shape: 'blister', c1: '#0F172A', c2: '#334155', accent: '#38BDF8', bg: '#F1F5F9', brand: 'Gillette', title: 'Guard Razor', weight: '3 Blades' },
  P024: { shape: 'pouch', c1: '#1D4ED8', c2: '#1E3A8A', accent: '#FACC15', bg: '#EFF6FF', brand: 'Surf Excel', title: 'Easy Wash', weight: '1kg' },
  P025: { shape: 'bottle', c1: '#CA8A04', c2: '#854D0E', accent: '#FEF08A', bg: '#FEFCE8', brand: 'Vim', title: 'Dishwash Gel', weight: '500ml' },
  P026: { shape: 'cleaner', c1: '#1E40AF', c2: '#172554', accent: '#EF4444', bg: '#EFF6FF', brand: 'Harpic', title: 'Power Plus', weight: '1L' },
  P027: { shape: 'bottle', c1: '#EA580C', c2: '#9A3412', accent: '#FFEDD5', bg: '#FFF7ED', brand: 'Lizol', title: 'Floor Citrus', weight: '1L' },
  P028: { shape: 'spray', c1: '#0284C7', c2: '#075985', accent: '#BAE6FD', bg: '#F0F9FF', brand: 'Colin', title: 'Glass Cleaner', weight: '500ml' },
  P029: { shape: 'pouch', c1: '#0284C7', c2: '#0369A1', accent: '#FFFFFF', bg: '#F0F9FF', brand: 'Tata Salt', title: 'Iodized Salt', weight: '1kg' },
  P030: { shape: 'pouch', c1: '#B91C1C', c2: '#7F1D1D', accent: '#FDE68A', bg: '#FEF5EE', brand: 'Aashirvaad', title: 'Chakki Atta', weight: '5kg' },
  P031: { shape: 'bottle', c1: '#D97706', c2: '#92400E', accent: '#FEF3C7', bg: '#FFFBEB', brand: 'Fortune', title: 'Sunlite Oil', weight: '1L' },
  P032: { shape: 'pouch', c1: '#15803D', c2: '#14532D', accent: '#FEF08A', bg: '#F0FDF4', brand: 'India Gate', title: 'Basmati Rice', weight: '1kg' },
  P033: { shape: 'pouch', c1: '#CA8A04', c2: '#854D0E', accent: '#FEF9C3', bg: '#FEFCE8', brand: 'Tata', title: 'Toor Dal', weight: '1kg' },
  P034: { shape: 'jar', c1: '#D97706', c2: '#92400E', accent: '#FEF3C7', bg: '#FFFBEB', brand: 'Amul', title: 'Pure Ghee', weight: '500ml' },
  P035: { shape: 'box', c1: '#D97706', c2: '#92400E', accent: '#FEF08A', bg: '#FFFBEB', brand: 'Parle-G', title: 'Gold Biscuits', weight: '1kg' },
  P036: { shape: 'box', c1: '#1D4ED8', c2: '#1E3A8A', accent: '#FDE68A', bg: '#EFF6FF', brand: 'Good Day', title: 'Cashew', weight: '600g' },
  P037: { shape: 'pouch', c1: '#EAB308', c2: '#CA8A04', accent: '#DC2626', bg: '#FEFCE8', brand: 'Maggi', title: 'Masala Pack', weight: '6-Pack' },
  P038: { shape: 'pouch', c1: '#DC2626', c2: '#991B1B', accent: '#FDE68A', bg: '#FEF2F2', brand: "Haldiram's", title: 'Aloo Bhujia', weight: '400g' },
  P039: { shape: 'pouch', c1: '#DC2626', c2: '#991B1B', accent: '#FEE2E2', bg: '#FEF2F2', brand: 'Kissan', title: 'Tomato Sauce', weight: '500g' },
  P040: { shape: 'box', c1: '#166534', c2: '#064E3B', accent: '#FDE047', bg: '#ECFDF5', brand: 'Tata Tea', title: 'Gold Leaf', weight: '500g' },
  P041: { shape: 'box', c1: '#B91C1C', c2: '#7F1D1D', accent: '#FEE2E2', bg: '#FEF2F2', brand: 'Red Label', title: 'Assam Tea', weight: '500g' },
  P042: { shape: 'jar', c1: '#15803D', c2: '#14532D', accent: '#FEF08A', bg: '#F0FDF4', brand: 'Bru', title: 'Instant Coffee', weight: '100g' },
  P043: { shape: 'carton', c1: '#EA580C', c2: '#C2410C', accent: '#FEF08A', bg: '#FFF7ED', brand: 'Real', title: 'Mixed Fruit', weight: '1L' },
  P044: { shape: 'blister', c1: '#16A34A', c2: '#15803D', accent: '#FACC15', bg: '#F0FDF4', brand: 'Scotch-Brite', title: 'Scrub Pad', weight: 'Pack of 3' },
  P045: { shape: 'bottle', c1: '#B91C1C', c2: '#7F1D1D', accent: '#FDE047', bg: '#FEF2F2', brand: 'Goodknight', title: 'Liquid Refill', weight: '45ml' },
  P046: { shape: 'blister', c1: '#18181B', c2: '#3F3F46', accent: '#D97706', bg: '#F4F4F5', brand: 'Duracell', title: 'AA Alkaline', weight: 'Pack of 4' },
  P047: { shape: 'box', c1: '#0F766E', c2: '#115E59', accent: '#CCFBF1', bg: '#F0FDFA', brand: 'Origami', title: 'Soft Tissues', weight: '100 Pulls' }
};

function renderLabel(x, y, brand, title, weight, lightText = true) {
  const titleLines = wrapLabel(title, 13, 2);
  const bColor = lightText ? '#FFFFFF' : '#111827';
  const tColor = lightText ? 'rgba(255,255,255,0.92)' : '#374151';
  const badgeBg = lightText ? 'rgba(255,255,255,0.22)' : 'rgba(17,24,39,0.08)';
  const badgeText = lightText ? '#FFFFFF' : '#111827';
  const dyBase = titleLines.length === 2 ? y + 18 : y + 23;
  return `
    <text x="${x}" y="${y}" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="16" font-weight="800" fill="${bColor}" letter-spacing="0.2">${escapeXml(brand)}</text>
    ${titleLines
      .map(
        (line, i) =>
          `<text x="${x}" y="${dyBase + i * 15}" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="12" font-weight="600" fill="${tColor}">${escapeXml(line)}</text>`
      )
      .join('')}
    <rect x="${x - 32}" y="${y + 44}" width="64" height="20" rx="10" fill="${badgeBg}"/>
    <text x="${x}" y="${y + 58}" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="10.5" font-weight="700" fill="${badgeText}">${escapeXml(weight)}</text>
  `;
}

function buildPackshotSvg(style, name) {
  const { shape, c1, c2, accent, bg, brand, title, weight } = style;
  let pack = '';

  switch (shape) {
    case 'tube':
      pack = `
        <rect x="86" y="48" width="148" height="22" rx="4" fill="${c2}"/>
        <path d="M88 68h144l-14 148c-2 10-8 16-18 16h-80c-10 0-16-6-18-16L88 68z" fill="url(#g)"/>
        <rect x="132" y="232" width="56" height="24" rx="5" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
        <line x1="142" y1="234" x2="142" y2="254" stroke="#E2E8F0" stroke-width="2"/>
        <line x1="154" y1="234" x2="154" y2="254" stroke="#E2E8F0" stroke-width="2"/>
        <line x1="166" y1="234" x2="166" y2="254" stroke="#E2E8F0" stroke-width="2"/>
        <line x1="178" y1="234" x2="178" y2="254" stroke="#E2E8F0" stroke-width="2"/>
        <path d="M98 84h20l-6 116h-6z" fill="#FFFFFF" opacity="0.18"/>
        <rect x="108" y="96" width="104" height="92" rx="14" fill="rgba(0,0,0,0.12)"/>
        ${renderLabel(160, 122, brand, title, weight)}
      `;
      break;
    case 'soap':
      pack = `
        <rect x="58" y="88" width="204" height="140" rx="22" fill="url(#g)"/>
        <rect x="58" y="88" width="204" height="140" rx="22" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2"/>
        <path d="M58 122 Q160 88 262 122 L262 108 Q160 74 58 108 Z" fill="${accent}" opacity="0.35"/>
        <rect x="78" y="108" width="164" height="100" rx="16" fill="rgba(255,255,255,0.12)"/>
        ${renderLabel(160, 136, brand, title, weight)}
      `;
      break;
    case 'bottle':
      pack = `
        <rect x="134" y="42" width="52" height="28" rx="8" fill="${c2}"/>
        <rect x="128" y="64" width="64" height="12" rx="4" fill="#FFFFFF" opacity="0.9"/>
        <path d="M128 76 C100 84 96 106 96 124 V240 C96 254 106 262 120 262 H200 C214 262 224 254 224 240 V124 C224 106 220 84 192 76 Z" fill="url(#g)"/>
        <path d="M108 118 V238" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" opacity="0.16"/>
        <rect x="106" y="122" width="108" height="104" rx="14" fill="rgba(0,0,0,0.14)"/>
        ${renderLabel(160, 150, brand, title, weight)}
      `;
      break;
    case 'spray':
      pack = `
        <path d="M132 48 H198 L206 66 H162 V88 H138 V66 H120 Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
        <path d="M196 50 H212 V62 H196 Z" fill="${c1}"/>
        <path d="M142 66 L124 88" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/>
        <path d="M126 88 C100 98 96 118 96 134 V242 C96 254 106 262 118 262 H202 C214 262 224 254 224 242 V134 C224 118 220 98 194 88 Z" fill="url(#g)"/>
        <rect x="106" y="126" width="108" height="102" rx="14" fill="rgba(255,255,255,0.14)"/>
        ${renderLabel(160, 154, brand, title, weight)}
      `;
      break;
    case 'cleaner':
      pack = `
        <path d="M148 42 H188 L194 74 H142 Z" fill="${accent}"/>
        <path d="M140 72 C110 88 94 118 94 148 V244 C94 255 103 262 114 262 H206 C217 262 226 255 226 244 V134 C226 106 206 86 192 72 Z" fill="url(#g)"/>
        <rect x="106" y="124" width="108" height="106" rx="14" fill="rgba(0,0,0,0.16)"/>
        ${renderLabel(160, 152, brand, title, weight)}
      `;
      break;
    case 'pouch':
      pack = `
        <path d="M84 62 Q160 52 236 62 L248 248 Q160 264 72 248 Z" fill="url(#g)"/>
        <rect x="86" y="64" width="148" height="12" rx="4" fill="rgba(0,0,0,0.15)"/>
        <path d="M90 236 Q160 248 230 236" stroke="rgba(255,255,255,0.25)" stroke-width="3" fill="none"/>
        <path d="M98 92 L114 92 L106 218 L92 218 Z" fill="#FFFFFF" opacity="0.12"/>
        <rect x="96" y="102" width="128" height="108" rx="16" fill="rgba(0,0,0,0.14)"/>
        ${renderLabel(160, 130, brand, title, weight)}
      `;
      break;
    case 'jar':
      pack = `
        <rect x="96" y="66" width="128" height="32" rx="10" fill="${c2}"/>
        <rect x="92" y="90" width="136" height="12" rx="4" fill="#FFFFFF" opacity="0.88"/>
        <rect x="82" y="100" width="156" height="154" rx="28" fill="url(#g)"/>
        <rect x="96" y="120" width="128" height="106" rx="16" fill="rgba(255,255,255,0.14)"/>
        ${renderLabel(160, 148, brand, title, weight)}
      `;
      break;
    case 'can':
      pack = `
        <rect x="130" y="42" width="60" height="30" rx="10" fill="${c2}"/>
        <rect x="108" y="70" width="104" height="190" rx="20" fill="url(#g)"/>
        <path d="M120 82 V246" stroke="#FFFFFF" stroke-width="10" opacity="0.18"/>
        <rect x="114" y="114" width="92" height="102" rx="12" fill="rgba(0,0,0,0.14)"/>
        ${renderLabel(160, 142, brand, title, weight)}
      `;
      break;
    case 'carton':
      pack = `
        <polygon points="94,74 160,44 226,74" fill="${c2}"/>
        <rect x="94" y="74" width="132" height="186" rx="8" fill="url(#g)"/>
        <circle cx="192" cy="64" r="7" fill="#FFFFFF"/>
        <rect x="106" y="112" width="108" height="110" rx="14" fill="rgba(0,0,0,0.12)"/>
        ${renderLabel(160, 140, brand, title, weight)}
      `;
      break;
    case 'blister':
      pack = `
        <rect x="76" y="48" width="168" height="216" rx="18" fill="url(#g)"/>
        <rect x="142" y="60" width="36" height="12" rx="6" fill="${bg}"/>
        <rect x="94" y="92" width="132" height="148" rx="14" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.35)" stroke-width="2"/>
        ${renderLabel(160, 134, brand, title, weight)}
      `;
      break;
    default:
      pack = `
        <rect x="68" y="76" width="184" height="168" rx="18" fill="url(#g)"/>
        <path d="M68 112 H252" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
        <rect x="88" y="108" width="144" height="106" rx="14" fill="rgba(0,0,0,0.12)"/>
        ${renderLabel(160, 136, brand, title, weight)}
      `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="320" height="320" role="img" aria-label="${escapeXml(name)}">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
    <radialGradient id="sh" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="rgba(15,23,42,0.22)"/>
      <stop offset="100%" stop-color="rgba(15,23,42,0)"/>
    </radialGradient>
  </defs>
  <rect width="320" height="320" fill="${bg}"/>
  <circle cx="268" cy="54" r="34" fill="${accent}" opacity="0.28"/>
  <circle cx="54" cy="264" r="40" fill="${accent}" opacity="0.22"/>
  <ellipse cx="160" cy="274" rx="86" ry="13" fill="url(#sh)"/>
  ${pack}
</svg>
`;
}

const raw = fs.readFileSync(CSV_PATH, 'utf8').replace(/^\uFEFF/, '');
const lines = raw.split(/\r?\n/).filter((l) => l.trim());
const header = parseCsvLine(lines[0]);
const idx = Object.fromEntries(header.map((h, i) => [h.trim(), i]));

let count = 0;
for (let i = 1; i < lines.length; i++) {
  const cols = parseCsvLine(lines[i]);
  const id = (cols[idx.id] || '').trim();
  const name = (cols[idx.name] || '').trim();
  const image = (cols[idx.image] || '').trim();
  if (!id || !image.startsWith('images/products/') || !image.endsWith('.svg')) continue;

  const style = STYLES[id] || {
    shape: 'box',
    c1: '#0E6F4E',
    c2: '#094A34',
    accent: '#D1FAE5',
    bg: '#ECFDF5',
    brand: name.split(' ')[0] || 'SmartShop',
    title: name.split(' ').slice(1, 3).join(' ') || 'Product',
    weight: ''
  };

  const outFile = path.join(ROOT, 'public', image);
  fs.writeFileSync(outFile, buildPackshotSvg(style, name), 'utf8');
  count++;
}

console.log(`Generated ${count} product packshot SVGs in ${OUT_DIR}`);
