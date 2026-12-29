import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SEED_PATH = path.join(ROOT, 'data', 'karnataka-holidays-seed.json');
const DB_PATH = path.join(ROOT, 'data', 'kannada_calendar.db');
const PUBLIC_JSON_PATH = path.join(ROOT, 'public', 'data', 'calendar-db.json');

const YEARS = [2026, 2027, 2028, 2029];

async function fetchNagerHolidays(year) {
  const url = `https://date.nager.at/api/v3/PublicHolidays/${year}/IN`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (res.status === 204) {
      console.log(`[sync-db] Nager.Date API has no entries (HTTP 204) for IN/${year} — using Karnataka DPAR local DB.`);
      return { year, source: 'nager_204_fallback_to_curated_db', items: [] };
    }

    if (!res.ok) {
      console.warn(`[sync-db] Nager.Date API returned HTTP ${res.status} for ${year}`);
      return { year, source: 'api_unavailable', items: [] };
    }

    const text = await res.text();
    const data = text ? JSON.parse(text) : [];
    console.log(`[sync-db] Fetched ${data.length} records from free Nager.Date API for ${year}`);
    return { year, source: url, items: Array.isArray(data) ? data : [] };
  } catch (err) {
    console.warn(`[sync-db] Could not reach Nager.Date API for ${year}: ${err.message}`);
    return { year, source: 'offline_seed_fallback', items: [] };
  }
}

async function run() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.mkdirSync(path.dirname(PUBLIC_JSON_PATH), { recursive: true });

  const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf-8'));

  // One-time fetch from free public holiday API (no key required)
  const apiResults = [];
  for (const year of YEARS) {
    apiResults.push(await fetchNagerHolidays(year));
  }

  // Merge Karnataka curated dataset + API national records without duplicates
  const map = new Map();

  for (const item of seed) {
    const key = `${item.date}__${item.nameEn.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    map.set(key, {
      id: key,
      date: item.date,
      year: Number(item.date.slice(0, 4)),
      month: Number(item.date.slice(5, 7)),
      day: Number(item.date.slice(8, 10)),
      nameEn: item.nameEn,
      nameKn: item.nameKn,
      category: item.category,
      region: item.region || 'All Karnataka',
      panchanga: item.panchanga || '',
      descriptionEn: item.descriptionEn || '',
      descriptionKn: item.descriptionKn || '',
      verificationStatus: item.verificationStatus || 'verified_panchanga',
      source: 'karnataka_dpar_curated',
    });
  }

  let apiAddedCount = 0;
  const existingDates = new Set(seed.map((s) => s.date));

  for (const result of apiResults) {
    for (const apiItem of result.items) {
      if (!apiItem?.date || !apiItem?.name) continue;
      // Only add API entries whose date isn't already richly covered in our Karnataka seed
      if (existingDates.has(apiItem.date)) continue;

      const key = `${apiItem.date}__${apiItem.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
      if (!map.has(key)) {
        map.set(key, {
          id: key,
          date: apiItem.date,
          year: Number(apiItem.date.slice(0, 4)),
          month: Number(apiItem.date.slice(5, 7)),
          day: Number(apiItem.date.slice(8, 10)),
          nameEn: apiItem.name,
          nameKn: apiItem.localName || apiItem.name,
          category: 'national',
          region: 'All India',
          panchanga: '',
          descriptionEn: `Public holiday synced from Nager.Date free API (${apiItem.types?.join(', ') || 'Public'}).`,
          descriptionKn: `ಉಚಿತ Nager.Date API ನಿಂದ ಸಂಗ್ರಹಿಸಲಾದ ಸಾರ್ವಜನಿಕ ರಜೆ.`,
          source: 'nager_date_api',
        });
        apiAddedCount += 1;
      }
    }
  }

  const merged = Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));

  // Build real SQLite database file on disk using sql.js (pure WASM, zero native build tools)
  const SQL = await initSqlJs();
  const db = new SQL.Database();

  db.run(`
    CREATE TABLE IF NOT EXISTS holidays (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      day INTEGER NOT NULL,
      name_en TEXT NOT NULL,
      name_kn TEXT NOT NULL,
      category TEXT NOT NULL,
      region TEXT,
      panchanga TEXT,
      description_en TEXT,
      description_kn TEXT,
      source TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_holidays_year_month ON holidays(year, month);
    CREATE INDEX IF NOT EXISTS idx_holidays_date ON holidays(date);
    CREATE TABLE IF NOT EXISTS sync_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const stmt = db.prepare(`
    INSERT OR REPLACE INTO holidays
      (id, date, year, month, day, name_en, name_kn, category, region, panchanga, description_en, description_kn, source)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const h of merged) {
    stmt.run([
      h.id,
      h.date,
      h.year,
      h.month,
      h.day,
      h.nameEn,
      h.nameKn,
      h.category,
      h.region,
      h.panchanga,
      h.descriptionEn,
      h.descriptionKn,
      h.source,
    ]);
  }
  stmt.free();

  const syncedAt = new Date().toISOString();
  const metaEntries = {
    syncedAt,
    years: JSON.stringify(YEARS),
    totalRecords: String(merged.length),
    apiAddedRecords: String(apiAddedCount),
    apiProvider: 'Nager.Date Free Public Holiday API + Karnataka DPAR Curated Seed',
    dbEngine: 'SQLite (sql.js) → Static JSON Snapshot',
  };

  const metaStmt = db.prepare(`INSERT OR REPLACE INTO sync_meta (key, value) VALUES (?, ?)`);
  for (const [k, v] of Object.entries(metaEntries)) {
    metaStmt.run([k, v]);
  }
  metaStmt.free();

  // Persist SQLite .db binary
  const binary = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(binary));
  db.close();

  // Persist static JSON snapshot for fast, zero-API frontend loading
  const snapshot = {
    meta: {
      syncedAt,
      years: YEARS,
      totalRecords: merged.length,
      apiAddedRecords: apiAddedCount,
      apiProvider: metaEntries.apiProvider,
      dbEngine: metaEntries.dbEngine,
      sqliteFile: 'data/kannada_calendar.db',
      apiStatusByYear: apiResults.map((r) => ({
        year: r.year,
        source: r.source,
        fetchedCount: r.items.length,
      })),
    },
    holidays: merged,
  };

  fs.writeFileSync(PUBLIC_JSON_PATH, JSON.stringify(snapshot, null, 2), 'utf-8');

  console.log(`[sync-db] Saved ${merged.length} holidays into SQLite DB: ${path.relative(ROOT, DB_PATH)}`);
  console.log(`[sync-db] Exported fast frontend snapshot: ${path.relative(ROOT, PUBLIC_JSON_PATH)}`);
}

run().catch((err) => {
  console.error('[sync-db] Failed:', err);
  process.exit(1);
});
