import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SEED_PATH = path.join(ROOT, 'data', 'karnataka-holidays-seed.json');
const DB_JSON_PATH = path.join(ROOT, 'public', 'data', 'calendar-db.json');

const VALID_CATEGORIES = new Set(['national', 'state_govt', 'regional', 'restricted']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(dateStr) {
  if (!DATE_RE.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf-8'));
const dbJson = JSON.parse(fs.readFileSync(DB_JSON_PATH, 'utf-8'));

const errors = [];
const seenIds = new Set();
const byDate = new Map();
const byYear = new Map();

for (let i = 0; i < seed.length; i++) {
  const h = seed[i];
  if (!isRealDate(h.date)) errors.push(`seed[${i}] invalid date: ${h.date}`);
  if (!h.nameEn || typeof h.nameEn !== 'string') errors.push(`seed[${i}] missing nameEn`);
  if (!h.nameKn || typeof h.nameKn !== 'string') errors.push(`seed[${i}] missing nameKn`);
  if (!VALID_CATEGORIES.has(h.category)) errors.push(`seed[${i}] invalid category: ${h.category}`);

  const key = `${h.date}__${String(h.nameEn).toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  if (seenIds.has(key)) errors.push(`Duplicate entry: ${key}`);
  seenIds.add(key);

  const list = byDate.get(h.date) || [];
  list.push(h.nameEn);
  byDate.set(h.date, list);

  const yr = h.date.slice(0, 4);
  byYear.set(yr, (byYear.get(yr) || 0) + 1);
}

if (dbJson.holidays.length !== seed.length) {
  errors.push(`DB snapshot count (${dbJson.holidays.length}) != seed count (${seed.length})`);
}

console.log(`[validate-db] Seed records: ${seed.length}`);
console.log(`[validate-db] Snapshot records: ${dbJson.holidays.length}`);
console.log('[validate-db] By year:', Object.fromEntries(Array.from(byYear.entries()).sort()));

const multiDates = Array.from(byDate.entries()).filter(([, names]) => names.length > 1);
console.log(`[validate-db] Multi-festival dates (${multiDates.length}):`);
for (const [d, names] of multiDates) {
  console.log(`  - ${d}: ${names.join(' | ')}`);
}

if (errors.length > 0) {
  console.error('[validate-db] ERRORS FOUND:');
  for (const e of errors) console.error('  x', e);
  process.exit(1);
}

console.log('[validate-db] ALL CHECKS PASSED (0 errors).');
