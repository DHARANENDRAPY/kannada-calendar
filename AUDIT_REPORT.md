# AUDIT_REPORT.md — Kannada Panchanga Technical Audit

**Audit Date:** 2026-12-29  
**Backup Git Tag:** `pre-audit-backup`  
**App ID:** `in.kannadacalendar.app` | **Version:** `1.0.1` (`versionCode 2`)  
**SDK Config:** `minSdkVersion 24`, `compileSdkVersion 36`, `targetSdkVersion 36`

Every issue below was **verified directly against the actual source code** before making changes.

---

## Summary of Findings

| # | Severity | File | Function / Area | Root Cause |
|---|----------|------|-----------------|------------|
| 1 | **CRITICAL** | `src/utils/notifications.ts` | `schedulePersonalReminder` | `h || 9` replaces `0` (`12:xx AM` midnight hour) with `9` (`9:xx AM`) |
| 2 | **CRITICAL** | `src/utils/notifications.ts` | `requestAndEnableAllAlerts` | Sets `localStorage` enabled flags even if scheduling throws |
| 3 | **CRITICAL** | `src/utils/notifications.ts` | Multiple functions | 6 empty `catch {}` blocks silently swallow scheduling/cancel errors |
| 4 | **CRITICAL** | `src/utils/notifications.ts` | `scheduleDailyMorningPanchanga` | Only schedules 21 days (target: 30), uses `daily_slot_${i}` relative IDs, no notification channel |
| 5 | **HIGH** | `src/utils/notifications.ts` | `scheduleDailyMorningPanchanga` | `if (!holidayMap.has(h.date))` discards 2nd festival on same date (e.g., `2026-04-14`) |
| 6 | **HIGH** | `src/utils/notifications.ts` | `toggleFestivalEveAlerts` | `.slice(0, 20)` silently drops later upcoming festivals; no year-boundary re-sync |
| 7 | **HIGH** | `src/utils/notifications.ts` | Permission workflow | No `checkPermissions()` pre-check, no permanently-denied detection or Android app settings redirect |
| 8 | **HIGH** | `src/utils/notifications.ts` | Diagnostics / Testing | No structured notification log and no dev-only test helper |
| 9 | **CRITICAL** | `src/utils/panchanga.ts` | `getLunarDayIndex` | Uses mean synodic month (`29.530588853` days) instead of apparent Moon−Sun ecliptic longitude difference |
| 10 | **CRITICAL** | `src/utils/panchanga.ts` | `SUN_TIMES_BY_MONTH` | Hardcoded monthly Bengaluru sunrise/sunset table instead of location-aware solar calculation |
| 11 | **HIGH** | `src/utils/panchanga.ts` | `getDailyPanchanga` | Missing Nakshatra, Yoga, Karana, and Tithi start/end transition times |
| 12 | **HIGH** | `src/utils/rashi.ts` | `loadTodayRashiMap` | No request timeout (`AbortController`), no duplicate-request deduplication |
| 13 | **HIGH** | `src/utils/rashi.ts` | `loadTodayRashiMap` | Minimal JSON validation (`data?.readings`); stale date can be cached/displayed as fresh |
| 14 | **MEDIUM** | `src/utils/rashi.ts` | `loadTodayRashiMap` | Does not report data source (`remote` / `cache` / `offline_fallback`) to UI |
| 15 | **HIGH** | `src/utils/admob.ts` | `initAndShowBannerAd` | No in-flight init lock; silent `catch {}`; no banner load/failure listeners |
| 16 | **MEDIUM** | `src/utils/admob.ts` | `maybeShowInterstitial` | Unused after `.ics` removal; silent `catch {}` |
| 17 | **MEDIUM** | `data/karnataka-holidays-seed.json` | 2028–2029 movable dates | Estimated lunar/Islamic dates not explicitly tagged with verification status |
| 18 | **LOW** | `src/utils/db.ts` | `loadCalendarSnapshot` | No `AbortController` timeout on local fetch |

---

## Detailed Findings

### 1. Midnight Reminder Bug (`CRITICAL`)
- **File:** `src/utils/notifications.ts` (lines 229–234)
- **Exact problematic code:**
  ```ts
  if (note.time) {
    const [h, m] = note.time.split(':').map(Number);
    dt.setHours(h || 9, m || 0, 0, 0);
  }
  ```
- **Root cause:** JavaScript `0 || 9` evaluates to `9`, so `00:00` (12:00 AM) and `00:30` (12:30 AM) schedule at `09:00` / `09:30` AM.
- **Recommended correction:** Explicit integer parsing + `0 <= h <= 23` and `0 <= m <= 59` validation.
- **Verification method:** Automated unit tests covering `00:00`, `00:30`, `06:00`, `07:30`, `12:00`, and `23:59`.

### 2. Silent Notification Failures & False Enabled State (`CRITICAL`)
- **File:** `src/utils/notifications.ts` (lines 97–102, 179, 203, 214, 246, 256, 312)
- **Exact problematic code:** Empty `catch {}` blocks; `localStorage.setItem(DAILY_PREF_KEY, 'true')` runs unconditionally after calling `scheduleDailyMorningPanchanga`.
- **Root cause:** Exceptions from `LocalNotifications.schedule` are swallowed, hiding failures from both developers and users.
- **Recommended correction:** Return structured `{ ok, scheduledCount, error }` results, write structured logs, and only persist enabled state when scheduling succeeds.
- **Verification method:** Automated tests mocking granted, denied, and rejected scheduling calls.

### 3. Limited 21-Day Window, Duplicate Risk & Dropped Same-Day Festivals (`HIGH`)
- **File:** `src/utils/notifications.ts` (lines 112–126, 118–120, 276–305)
- **Root cause:** Window stops at 21 days; `holidayMap.has(h.date)` keeps only the first holiday per date; `eve` list slices to 20. No dedicated Android notification channel created (`createChannel`).
- **Recommended correction:** Schedule 30 rolling daily slots keyed by deterministic date hash (`daily_YYYY-MM-DD`), create Android notification channels (`daily_panchanga`, `festival_alerts`, `personal_reminders`), combine multiple same-day festivals into a single rich message, and schedule all upcoming festivals up to Android's safe alarm limit (50).

### 4. Approximate Panchanga & Hardcoded Sunrise/Sunset (`CRITICAL`)
- **File:** `src/utils/panchanga.ts` (lines 73–86, 148–158)
- **Exact problematic code:** `SUN_TIMES_BY_MONTH` hardcoded table and `age = ((daysSince % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH`.
- **Root cause:** Ignores elliptical orbital anomalies of the Moon & Sun (equation of center, evection, variation) and ignores geographic latitude/longitude.
- **Recommended correction:** Implement Jean Meeus *Astronomical Algorithms* low-precision solar/lunar apparent ecliptic longitude equations (`sunLongitude`, `moonLongitude` with major periodic terms), compute `Tithi = floor(normalize360(moonLon - sunLon) / 12) + 1`, Nakshatra, Yoga, Karana, exact Tithi start/end transitions via root search, and NOAA solar sunrise/sunset from user-selected Karnataka city coordinates. Document accuracy bounds honestly.

### 5. Rashi Fetch Timeout, Validation & Source Disclosure (`HIGH`)
- **File:** `src/utils/rashi.ts` (lines 136–182)
- **Root cause:** No `AbortController` timeout, no in-flight promise deduplication, no strict schema check on each of the 12 Rashi entries, and no `source` indicator (`remote` / `cache` / `offline_fallback`).
- **Recommended correction:** Add 6-second timeout, in-flight promise map, strict runtime validator, date-freshness check, and return `{ readings, source, date, isStale }`.

### 6. AdMob Initialization Guards & Event Logging (`HIGH`)
- **File:** `src/utils/admob.ts` (lines 1–70)
- **Root cause:** No concurrency lock during `AdMob.initialize`, no `Loaded` / `FailedToLoad` event listeners, empty `catch {}` blocks.
- **Recommended correction:** Track `initPromise`, attach banner event listeners with structured diagnostics, return accurate load results, and keep existing production App ID (`ca-app-pub-8706484990836394~1298994868`) and Banner ID (`ca-app-pub-8706484990836394/1392841125`) unchanged.

### 7. Festival Database Verification (`MEDIUM`)
- **File:** `data/karnataka-holidays-seed.json`, `scripts/sync-db.mjs`
- **Finding:** 92 records present (2026: 35, 2027: 25, 2028: 16, 2029: 16). One multi-festival date (`2026-04-14`: Ambedkar Jayanthi + Souramana Ugadi / Bisu Parba). No invalid dates or missing Kannada/English names.
- **Recommended correction:** Add explicit `verificationStatus` metadata (`verified_dpar`, `verified_panchanga`, `estimated_moon_sighting`), strict build-time validation script, and clear UI note for years outside curated coverage.

### 8. Android / Privacy Configuration
- **App ID:** `in.kannadacalendar.app` — verified intact.
- **Permissions (`AndroidManifest.xml`):** `INTERNET`, `AD_ID`, `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `VIBRATE`. No unnecessary background location permission.
- **AdMob:** App ID `ca-app-pub-8706484990836394~1298994868`, Banner ID `ca-app-pub-8706484990836394/1392841125`, `app-ads.txt` matches `pub-8706484990836394`.
- **Privacy Policy:** `public/privacy-policy.html` accurately discloses Google AdMob Advertising ID and local-only IndexedDB reminders.
