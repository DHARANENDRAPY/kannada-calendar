# NOTIFICATION_DEVICE_TESTS.md

**Last Updated:** 2026-12-30  
**Physical Device Tested:** **`RMX5003` — Android 16 / SDK 36** (`FMV4PR8DRSZ9XKKB`, ColorOS)  
**Build:** `in.kannadacalendar.app` `versionCode 3` / `versionName "1.0.2"`

Every result below distinguishes **Physical Device**, **Automated Unit**, and **NOT TESTED**.

| Test Case | Android 12 | Android 13 | Android 14 | Android 15+ (`RMX5003`, API 36) |
|---|---|---|---|---|
| Permission prompt (`POST_NOTIFICATIONS`) | NOT TESTED | NOT TESTED | NOT TESTED | **PASS** (`granted=true`, `USER_SET`) |
| Notification channels created (`daily_panchanga`, `festival_alerts`, `personal_reminders`) | NOT TESTED | NOT TESTED | NOT TESTED | **PASS** (Importance 4 / 4 / 5, banner + vibration enabled, `mDeleted=false`) |
| Scheduled alarms registered (`dumpsys alarm`) | NOT TESTED | NOT TESTED | NOT TESTED | **PASS** (`158` `RTC_WAKEUP`/`TimedNotificationPublisher` lines, `windowLength 3600000`) |
| Permanently denied → Open Settings button | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Daily 7:30 AM actual clock-time delivery | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED (alarms registered; waiting on real wall-clock firing) |
| Festival eve 7:00 PM actual clock-time delivery | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Midnight custom reminder (`00:00`, `00:30`) | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED (unit-tested PASS; not yet fired on real clock) |
| Duplicate prevention after cold restart / reinstall | NOT TESTED | NOT TESTED | NOT TESTED | **PASS** (`158` lines before reinstall → `158` after `adb install -r` → `158` after cold launch) |
| App update (`adb install -r`) alarm retention | NOT TESTED | NOT TESTED | NOT TESTED | **PASS** on ColorOS API 36 (`158` lines retained before opening app; no `MY_PACKAGE_REPLACED` receiver in manifest) |
| Device reboot restoration (`BOOT_COMPLETED`) | NOT TESTED | NOT TESTED | NOT TESTED | **FAIL (ColorOS API 36, no Auto-launch)** — Real reboot verified (`uptime: up 2 min`, `NOTIFICATION_STORE.xml` intact at `46,212` bytes, `RECEIVE_BOOT_COMPLETED: granted=true`, `LocalNotificationRestoreReceiver` registered with `directBootAware=true`), yet `dumpsys alarm` reported **`0` alarms** for `in.kannadacalendar.app` before opening the app. ColorOS/Realme UI blocks/defers third-party `BOOT_COMPLETED` restoration without user-enabled Auto-launch; `LocalNotificationRestoreReceiver` also exits early on `LOCKED_BOOT_COMPLETED` when `!um.isUserUnlocked()`. Alarms recover on next app launch. |
| ColorOS deep Doze state (`force-idle deep`) | NOT TESTED | NOT TESTED | NOT TESTED | **PASS (Alarm Retention)** — Standby bucket `10` (ACTIVE), `RUN_ANY_IN_BACKGROUND: allow`, alarms retained (`158` lines, `flags 0x20`) in deep `IDLE`; unforced back to `ACTIVE` |

## Automated Unit Verification (Completed)
- `tests/notifications.test.ts`: **4/4 PASS** (midnight time parsing, invalid fallback, deterministic IDs, multi-festival same-day grouping).

## Manifest Gap Noted
- `AndroidManifest.xml` registers `LocalNotificationRestoreReceiver` for `LOCKED_BOOT_COMPLETED` and `BOOT_COMPLETED`, but **does not** register a receiver for `MY_PACKAGE_REPLACED`. Although ColorOS Android 16 retained alarms across `adb install -r`, adding `MY_PACKAGE_REPLACED` restoration is still recommended for broader OEM reliability on Play Store updates.
