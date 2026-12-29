# SECOND_PHASE_AUDIT.md

**Audit Date:** 2026-12-29  
**App ID:** `in.kannadacalendar.app` | **Version:** `1.0.1` (`versionCode 2`)  
**AdMob App ID:** `ca-app-pub-8706484990836394~1298994868` (unchanged)  
**AdMob Banner ID:** `ca-app-pub-8706484990836394/1392841125` (unchanged)

Legend:
- **PASS (Automated)** — Verified by executing automated Vitest tests or validator scripts.
- **PASS (Static)** — Verified by inspecting actual source code and TypeScript compilation.
- **NOT TESTED** — Requires physical Android hardware (0 devices attached via `adb devices -l` during this phase).

| Item | Area | Verification Type | Status | Evidence / Notes |
|---|---|---|---|---|
| 1.1 | `checkPermissions()` before request | Static | **PASS (Static)** | `requestNotificationPermission()` calls `LocalNotifications.checkPermissions()` first in `src/utils/notifications.ts`. |
| 1.2 | Permanently denied UI + Open Settings button | Static | **PASS (Static)** | `notifDenied` banner + native `KannadaCalendarNative.openNotificationSettings()` in `MainActivity.java` using `Settings.ACTION_APP_NOTIFICATION_SETTINGS`. |
| 1.3 | Notification channels created | Static | **PASS (Static)** | 3 channels (`daily_panchanga`, `festival_alerts`, `personal_reminders`) created via `ensureNotificationChannels()`. |
| 1.4 | Exact-alarm behaviour | Static | **PASS (Static)** | Uses inexact `allowWhileIdle: true` (does NOT declare `SCHEDULE_EXACT_ALARM`, avoiding Play Store exact-alarm policy rejection). Delivery may drift slightly under OEM Doze. |
| 2.1 | Daily notifications refresh on startup | Static | **PASS (Static)** | `src/App.tsx` calls `scheduleDailyMorningPanchanga(snap.holidays)` on launch when enabled. |
| 2.2 | Festival eve alerts refresh on startup | Static | **PASS (Static)** | `src/App.tsx` now also calls `scheduleFestivalEveAlerts(snap.holidays)` on launch when enabled (fixed in Phase 2). |
| 2.3 | Duplicate prevention across launches | Automated + Static | **PASS (Automated)** | Pending notifications with matching `extra.kind` are cancelled before rescheduling; IDs use deterministic date hash `daily_YYYY-MM-DD` / `eve_YYYY-MM-DD`. |
| 2.4 | Reboot & app-update restoration | Physical | **NOT TESTED** | `RECEIVE_BOOT_COMPLETED` is declared in `AndroidManifest.xml`, and `@capacitor/local-notifications` registers its reboot receiver internally, but physical reboot test was not executed. |
| 3.1 | Stale-date Rashi rejection | Static | **PASS (Static)** | `src/utils/rashi.ts` no longer caches remote JSON when `validated.date !== dateKey`. |
| 3.2 | Source badges (`Offline` / `Cached` / `Previous Day`) | Static | **PASS (Static)** | `RashiCard.tsx` now explicitly labels `offline_fallback`, `cache`, and `remote + isStale`. |
| 3.3 | Valid/invalid JSON schema tests | Automated | **PASS (Automated)** | `tests/rashi.test.ts` passed (3/3). |
| 4.1 | Tithi, Amavasya, Purnima, leap-day & city longitude | Automated | **PASS (Automated)** | `tests/panchanga.test.ts` passed (6/6). |
| 5.1 | All 92 festival records validated & tagged | Automated | **PASS (Automated)** | `fixed_annual: 37`, `verified_dpar: 20`, `verified_panchanga: 24`, `estimated_moon_sighting: 11`. `npm run validate:db` passed (0 errors). |
| 6.1 | AdMob concurrency lock & event listeners | Static | **PASS (Static)** | `initPromise` guard + `Loaded` / `FailedToLoad` listeners in `src/utils/admob.ts`. Production IDs unchanged. |
| 6.2 | AdMob live banner load on Play Store | External | **NOT TESTED** | Live ads only fill after Play Store listing is live and linked in AdMob. |
| 7.1 | Physical Android 12/13/14/15+ matrix | Physical | **NOT TESTED** | No physical Android devices connected during Phase 2. |
