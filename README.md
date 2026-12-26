# ಕನ್ನಡ ಕ್ಯಾಲೆಂಡರ್ • Kannada Calendar (2026–2027)

An attractive, modern, bilingual (**ಕನ್ನಡ + English**) interactive calendar built specifically for the Kannada audience — completely **free**, fast, and offline-capable.

## Why "Fetch Once → Local SQLite DB"?

Free public holiday APIs can hit rate limits, go down, or miss regional Karnataka festivals (like **Ugadi**, **Varamahalakshmi Vrata**, **Bengaluru Karaga**, **Huthri**, **Bisu Parba**, **Nagara Panchami**, **Kanakadasa Jayanthi**, etc.).

This project solves that permanently with a **one-time sync pipeline**:

1. `npm run sync:db` (`scripts/sync-db.mjs`) fetches national holidays from the free **Nager.Date API** (`https://date.nager.at/api/v3/PublicHolidays/{year}/IN`, no API key needed).
2. It merges & deduplicates them with the curated official **Karnataka DPAR 2026–2027** seed dataset (`data/karnataka-holidays-seed.json`).
3. It stores the normalized dataset into a real **SQLite database** (`data/kannada_calendar.db` via `sql.js` — pure WASM, zero native build tools).
4. It exports a fast static snapshot (`public/data/calendar-db.json`) which the frontend loads once and caches in **IndexedDB** for instant offline access with **zero runtime API calls**.

## Features

- **Bilingual Switcher**: Toggle seamlessly between `ಕನ್ನಡ`, `Both`, and `EN`
- **Karnataka Weekend Rules**: Automatically marks all Sundays and **2nd / 4th Saturdays**
- **Complete Holiday Categories**: National, Karnataka Govt, Regional Festivals, and Restricted/Optional
- **Personal Reminders (IndexedDB)**: Add, complete, and delete private reminders/poojas/birthdays per date
- **Long Weekends Planner**: Auto-detects 3+ day consecutive holiday breaks for 2026–2027
- **Search & Category Filters**: Filter by Kannada or English name, region, or category
- **Calendar Export**: Export all holidays as `.ics` (for Google/Apple Calendar) or `.json` backup
- **Keyboard Navigation**: `←` / `→` to switch months, `T` to jump to Today

## Commands

```bash
# Install dependencies
npm install

# One-time free API fetch & build local SQLite DB + static snapshot
npm run sync:db

# Start local dev server
npm run dev

# Production build
npm run build
```

## Free Hosting

Because runtime reads from `public/data/calendar-db.json` + browser `IndexedDB`, you can deploy `dist/` for **\$0/month** on Netlify, Vercel, Cloudflare Pages, or GitHub Pages.
