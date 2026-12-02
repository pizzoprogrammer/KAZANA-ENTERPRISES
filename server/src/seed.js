import bcrypt from 'bcryptjs';
import { pool, q } from './db.js';
import { saveProduct, ProductIn } from './routes/products.js';

const S4 = (a, b, c, d) => ({ '3x6': a, '4x6': b, '5x6': c, '6x6': d });
const SEED = [
  { name: 'Comfort Foam Mattress', cat: 'Mattresses', col: '#c9d6e3', sizes: S4(8500, 11000, 13500, 16000), hot: true, off: 12, spec: ['High-density foam', '8 inches · 30D', '5 years'], d: 'Firm, supportive everyday mattress with a breathable quilted cover.' },
  { name: 'Orthopedic Spring Mattress', cat: 'Mattresses', col: '#d6dccf', sizes: S4(14000, 17500, 21000, 25000), spec: ['Pocket spring + memory foam top', '10 inches', '10 years'], d: 'Targeted back support with a plush memory-foam top layer.' },
  { name: 'Cotton-Rich Duvet', cat: 'Duvets', col: '#e5d9cf', sizes: S4(2800, 3500, 4200, 5000), hot: true, off: 15, spec: ['Cotton-blend, hollow-fibre fill', '350 GSM', '1 year'], d: 'Soft, warm and easy to wash.' },
  { name: 'Square Mosquito Net', cat: 'Nets', col: '#dfe5ea', sizes: S4(900, 1200, 1500, 1800), spec: ['Fine polyester mesh', 'Treated, 156 holes/sq in', '6 months'], d: 'Lightweight hanging net with a single-point hook.' },
  { name: 'Memory Foam Pillow', cat: 'Pillows', col: '#ece3d5', sizes: { Single: 900, Pair: 1700 }, spec: ['Shredded memory foam', 'Medium loft', '6 months'], d: 'Contours to your neck and keeps its shape.' },
  { name: 'Cotton Bedsheet Set', cat: 'Bedsheets', col: '#d3dcd9', sizes: S4(1500, 1900, 2300, 2700), spec: ['Brushed cotton', 'Fitted + flat + 2 cases', '—'], d: 'Crisp, breathable set that softens with every wash.' },
  { name: 'Woolen Blanket', cat: 'Blankets', col: '#e2d3d0', sizes: S4(1800, 2400, 3000, 3600), spec: ['Wool-acrylic blend', 'Heavyweight', '3 months'], d: 'Cosy, long-lasting warmth in a neutral plaid.' },
  { name: 'Shaggy Bedroom Carpet', cat: 'Carpets', col: '#d9d2e0', sizes: { '5x8': 3800, '7x10': 6500 }, spec: ['Polyester shag', '30mm pile', '—'], d: 'Soft underfoot with a non-slip backing.' },
  { name: 'Waterproof Mattress Protector', cat: 'Accessories', col: '#d5e0e0', sizes: S4(1200, 1600, 2000, 2400), spec: ['Terry cotton top, PU backing', 'Fitted skirt', '1 year'], d: 'Keeps your mattress clean, dry and allergen-free.' },
  { name: 'Mattress + Duvet Bundle', cat: 'Bundles', col: '#cfd9d0', sizes: { '5x6': 17000, '6x6': 19500 }, hot: true, off: 18, spec: ['Foam mattress + cotton duvet', '8 inches · 350 GSM', '5 years (mattress)'], d: 'Our bestselling combo, delivered together.' },
];

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env');
await q(
  `INSERT INTO admins (email, password_hash) VALUES ($1,$2) ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
  [ADMIN_EMAIL.toLowerCase(), await bcrypt.hash(ADMIN_PASSWORD, 10)]);
console.log('Admin ready:', ADMIN_EMAIL);

if ((await q('SELECT COUNT(*) FROM products')).rows[0].count === '0') {
  for (const p of SEED) await saveProduct(null, ProductIn.parse(p));
  console.log(`Seeded ${SEED.length} products.`);
} else console.log('Products already exist, skipping product seed.');
await pool.end();
