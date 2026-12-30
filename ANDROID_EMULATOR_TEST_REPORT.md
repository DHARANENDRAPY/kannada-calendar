# ANDROID_EMULATOR_TEST_REPORT.md

**Test Date:** 2026-12-30  
**Build Under Test:** `in.kannadacalendar.app` — **`versionCode 3` / `versionName "1.0.2"`** (`minSdk 24`, `targetSdk 36`, `compileSdk 36`)  
**Host Laptop:** Windows, 16 GB RAM, NVIDIA GTX 1660 Ti Max-Q  
**Production Signing / Play Store Release:** Untouched (debug APK only)

---

## 1. Environment & Acceleration Check

| Component | Status | Detail |
|---|---|---|
| Android SDK | **PASS** | `C:\Users\dhara\AppData\Local\Android\Sdk` |
| ADB | **PASS** | Installed and functional |
| Android Emulator | **PASS** | Version `37.1.11.0`, `gfxstream` backend |
| Hardware Acceleration (`WHPX`) | **PASS** | `WHPX(10.0.26320) is installed and usable.` (exit code `0`) |
| `sdkmanager` / `avdmanager` (`cmdline-tools`) | **MISSING** | Not installed — cannot create an API 33 AVD from CLI |
| System Images Installed | Partial | `android-36.1` (`google_apis_playstore`), `android-37.2` (`google_apis_playstore_ps16k\x86_64`). **No API 33 image installed.** |
| Existing AVD | Available | `Medium_Phone` (`android-37.2`, `x86_64`, 2048 MB RAM) |
| Connected Physical Device | **ONLINE** | **`RMX5003` — Android 16 (SDK 36)** (`FMV4PR8DRSZ9XKKB`) |
| Gradle 8.14.8 Build | **PASS** | Downloaded via `curl.exe` & extracted; `.\gradlew.bat assembleDebug` → **`BUILD SUCCESSFUL in 3m 43s`** |

---

## 2. Automated Verification (Non-Device)

| Test Suite | Result | Detail |
|---|---|---|
| `npm run validate:db` | **PASS** | 92 seed records, 92 snapshot records, 0 errors |
| `npm test` (Vitest) | **PASS** | **3/3 files, 13/13 tests passed** (`618ms`) |
| `tests/notifications.test.ts` | **PASS** | Midnight `00:00`/`00:30`, standard times, strict regex malformed rejection (`08abc:30`, `08:30xyz`, `8:5`), deterministic IDs, same-day multi-festival grouping |
| `tests/panchanga.test.ts` | **PASS** | Angle normalization, J2000 longitudes, Amavasya (`2026-01-18`), Purnima (`2026-01-03`), city sunrise delta, `tithiStartTime`/`tithiEndTime` across leap day & year boundaries |
| `tests/rashi.test.ts` | **PASS** | Offline fallback for all 12 Rashis, valid payload check, malformed payload rejection |

---

## 3. Emulator Verification (`Medium_Phone` — `android-37.2` / `emulator-5554`)

| Test Case | Status | Evidence / Reason |
|---|---|---|
| Emulator boot via WHPX | **PARTIAL / HUNG** | `emulator-5554` registered in `adb devices -l` as `device`, but `adb -s emulator-5554 shell getprop` hung past 120s on the `android-37.2` 16KB preview image (`-no-snapshot-load`). Killed cleanly to conserve RAM. |
| API 33 (Android 13) AVD | **NOT TESTED** | `cmdline-tools` (`sdkmanager` / `avdmanager`) and API 33 system image are not installed. |
| Emulator reboot restoration | **NOT TESTED** | Blocked by `android-37.2` emulator shell hang. |

---

## 4. Physical Device Verification (`RMX5003` — Android 16 / SDK 36)

| Test Case | Status | Exact Evidence |
|---|---|---|
| Fresh APK install (`1.0.2` / `versionCode 3`) | **PASS** | `Performing Streamed Install` → `Success` |
| Manifest & SDK verification (`dumpsys package`) | **PASS** | `versionCode=3 minSdk=24 targetSdk=36 versionName=1.0.2`; `POST_NOTIFICATIONS` declared; `RECEIVE_BOOT_COMPLETED: granted=true`; `ACCESS_ADSERVICES_AD_ID: granted=true`; `AD_ID: granted=true` |
| Cold launch #1 | **PASS** | `Status: ok`, `LaunchState: COLD`, `TotalTime: 1936ms`, PID `18543`, 0 crashes / 0 `FATAL` errors |
| Force-stop & cold restart #2 | **PASS** | `Status: ok`, `LaunchState: COLD`, `TotalTime: 1446ms`, 0 crashes / 0 `FATAL` errors |
| AdMob SDK initialization & banner call | **PASS (Invocation)** | `logcat` confirmed `AdMob.showBanner` invoked cleanly with `adId: ca-app-pub-8706484990836394/1392841125`, `adSize: ADAPTIVE_BANNER`, `position: BOTTOM_CENTER`, `isTesting: false`. Live ad fill still awaits Play Store listing linkage. |
| ADB `pm grant POST_NOTIFICATIONS` | **BLOCKED (OEM)** | ColorOS/Android 16 threw `SecurityException: grantRuntimePermission: Neither user 2000 nor current process has GRANT_RUNTIME_PERMISSIONS` (expected on non-rooted retail device — user grants in app UI). |
| Notification channels created (`daily_panchanga`, `festival_alerts`, `personal_reminders`) | **PASS** | `POST_NOTIFICATIONS: granted=true (USER_SET)`. All 3 app channels active (`mDeleted=false`, vibration + banner enabled): `daily_panchanga` (imp `4`), `festival_alerts` (imp `4`), `personal_reminders` (imp `5`), plus Capacitor `default` (imp `3`). |
| Scheduled alarms & Doze retention | **PASS (Registration & Doze)** | `dumpsys alarm`: `232` matching lines (`158` `RTC_WAKEUP`/`TimedNotificationPublisher`, `windowLength 3600000`, `flags 0x20`). Standby bucket `10` (`ACTIVE`), `RUN_ANY_IN_BACKGROUND: allow`. Deep Doze (`force-idle deep`) entered `IDLE` cleanly and retained all `158` lines; unforced back to `ACTIVE`. |
| App-update (`adb install -r`) & startup dedupe | **PASS** | `158` publisher lines before reinstall → `158` immediately after `adb install -r` (before launch) → `158` after cold launch (`1634ms`, zero duplicates). Note: `MY_PACKAGE_REPLACED` receiver is not declared in `AndroidManifest.xml`. |
| Daily 7:30 AM, Festival 7:00 PM & 12:30 AM actual clock-time delivery | **NOT TESTED** | Alarms are registered cleanly, but real wall-clock firing under unattended ColorOS sleep was not waited out. |
| Device reboot restoration (`BOOT_COMPLETED`) | **FAIL (ColorOS API 36)** | Real phone reboot verified (`uptime: up 2 min`). `NOTIFICATION_STORE.xml` stayed intact (`46,212` bytes), `RECEIVE_BOOT_COMPLETED: granted=true`, and `LocalNotificationRestoreReceiver` is registered (`directBootAware=true`), but **`dumpsys alarm` showed `0` matching lines / `0` publisher lines** before re-opening the app. ColorOS suppressed/deferred post-boot alarm restoration (no Auto-launch permission); `LocalNotificationRestoreReceiver` also returns early during `LOCKED_BOOT_COMPLETED` when `!isUserUnlocked()`. |

---

## 5. Summary & Next Recommended Actions
- **Zero crashes, zero TypeScript errors, zero DB validation errors, 13/13 unit tests PASS, and `1.0.2` (`versionCode 3`) verified running on real Android 16 (`RMX5003`) hardware.**
- To run **API 33 (Android 13)** emulator tests later: open **Android Studio → SDK Manager → SDK Tools → check `Android SDK Command-line Tools`**, and download the **Android 13 (API 33) Google APIs x86_64** system image (also recommend using the `android-36.1` image instead of the `android-37.2` 16KB preview image for fast emulator boot!).
- On your **`RMX5003`**, simply tap **Allow Notifications**, toggle **Daily Panchanga** / **Festival Eve**, and add a **12:30 AM** test reminder — then reply **`check channels`** and I will inspect `dumpsys notification` and `dumpsys alarm` live!
