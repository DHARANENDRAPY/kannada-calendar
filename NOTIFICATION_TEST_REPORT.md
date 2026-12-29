# NOTIFICATION_TEST_REPORT.md

## Automated Unit Tests (`tests/notifications.test.ts`)
- **Midnight time parsing (`00:00`, `00:30`):** Returns `{ hour: 0, minute: 0 }` / `{ hour: 0, minute: 30 }` (previously buggy `9:00` / `9:30`).
- **Standard times (`06:00`, `07:30`, `12:00`, `23:59`):** Parsed accurately.
- **Invalid/missing times (`undefined`, `""`, `"25:99"`, `"bad"`):** Safely defaults to `08:00 AM`.
- **Deterministic IDs (`hashToNotificationId`):** Same key produces identical positive 32-bit int; distinct dates produce distinct IDs.
- **Multi-festival same-day grouping (`2026-04-14`):** Both *Dr. B. R. Ambedkar Jayanthi* and *Souramana Ugadi / Bisu Parba* preserved.

## Android Configuration & Delivery Notes
- **Notification Channels:** Created automatically via `ensureNotificationChannels()` (`daily_panchanga`, `festival_alerts`, `personal_reminders`).
- **Permissions (`AndroidManifest.xml`):** `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `VIBRATE`.
- **Honest Device Limitation:** Exact wall-clock delivery at `07:30:00` depends on OEM battery optimization (Realme/Oppo/Xiaomi Doze mode). Notifications use `allowWhileIdle: true`, and rolling 30-day queues refresh on every app launch.
- **Debug Test Helper:** `sendDebugTestNotification(delaySeconds)` is strictly gated behind `import.meta.env.DEV` so ordinary Play Store users never see developer diagnostics.
