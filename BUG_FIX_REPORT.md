# BUG_FIX_REPORT.md — Implemented Fixes

All fixes preserved the existing UI design, Kannada typography, branding, app ID (`in.kannadacalendar.app`), and production AdMob IDs.

| # | Original Problem | Modified File | Implemented Solution | Verification |
|---|------------------|---------------|----------------------|--------------|
| 1 | Midnight bug (`h \|\| 9` turned `00:xx` into `09:xx`) | `src/utils/notifications.ts` | Replaced with strict `parseReminderTime()` validating `0 <= h <= 23` and `0 <= m <= 59` | Vitest tests for `00:00`, `00:30`, `06:00`, `07:30`, `12:00`, `23:59`, invalid inputs |
| 2 | Silent `catch {}` blocks & false enabled state | `src/utils/notifications.ts` | Added `recordDiagnostic()`, structured `ScheduleResult`, and only persist enabled flags when scheduling succeeds | Inspected & typed; error paths logged to diagnostics |
| 3 | 21-day cap, relative IDs, no channels | `src/utils/notifications.ts` | Expanded to 30 rolling daily slots keyed by `daily_YYYY-MM-DD`, added 3 Android channels (`daily_panchanga`, `festival_alerts`, `personal_reminders`) | Unit tested deterministic ID generation |
| 4 | Dropped 2nd festival on same date | `src/utils/notifications.ts` | Added `groupHolidaysByDate()` and merged all same-day festival titles into one notification | Tested on `2026-04-14` (Ambedkar Jayanthi + Souramana Ugadi) |
| 5 | Festival eve cap at 20 | `src/utils/notifications.ts` | Increased to 45 upcoming festival eve alerts sorted chronologically across year boundaries | Code verified |
| 6 | Fixed lunar synodic approximation | `src/utils/panchanga.ts` | Implemented Jean Meeus apparent geocentric Sun & Moon ecliptic longitudes (`floor(normalize360(moon - sun)/12) + 1`) + Lahiri ayanamsa | Verified against known New Moon (`2026-01-18`) & Full Moon (`2026-01-03`) |
| 7 | Hardcoded monthly sunrise/sunset | `src/utils/panchanga.ts`, `src/components/DayDetailsModal.tsx` | Replaced with NOAA solar sunrise/sunset computed from manual Karnataka city coordinates (8 cities, zero background location permission) | Verified Mangaluru sunrise > Bengaluru sunrise due to western longitude |
| 8 | Missing Nakshatra / Yoga / Karana / Tithi end time | `src/utils/panchanga.ts`, `src/components/DayDetailsModal.tsx` | Added sidereal Nakshatra, Yoga, half-tithi Karana, and bisection Tithi end-time search | Tested across month, year, and leap day (`2028-02-29`) boundaries |
| 9 | Rashi fetch lacked timeout, dedupe & schema validation | `src/utils/rashi.ts`, `src/components/RashiCard.tsx` | Added 6s `AbortController` timeout, `inflightRequests` dedupe map, `validateRashiPayload()`, and visible `Offline` badge when fallback is used | Vitest schema & fallback tests passed |
| 10 | AdMob lacked init concurrency guard & listeners | `src/utils/admob.ts` | Added `initPromise` lock, `Loaded` / `FailedToLoad` listeners, error logging, and kept production IDs intact | TypeScript & build verified |
| 11 | No automated festival DB validator | `scripts/validate-db.mjs` | Added strict validator checking date validity, duplicates, categories, required Kannada/English names, and snapshot parity | `npm run validate:db` passed (92/92 records, 0 errors) |
