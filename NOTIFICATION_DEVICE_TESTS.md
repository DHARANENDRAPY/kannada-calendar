# NOTIFICATION_DEVICE_TESTS.md

**Physical devices attached via `adb devices -l` during Phase 2:** **0 (none)**

Every physical-device test below is honestly marked **NOT TESTED** until run on actual hardware.

| Test Case | Android 12 | Android 13 | Android 14 | Android 15+ |
|---|---|---|---|---|
| Permission prompt (`POST_NOTIFICATIONS`) | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Permanently denied → Open Settings button | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Daily 7:30 AM notification delivery | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Festival eve 7:00 PM notification delivery | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Midnight custom reminder (`00:00`, `00:30`) | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Duplicate prevention after 3× reopen | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Device reboot restoration | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| App update (`versionCode` bump) restoration | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| OEM battery optimization / Doze behaviour | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |

## Automated Unit Verification (Completed)
- `tests/notifications.test.ts`: **4/4 PASS** (midnight time parsing, invalid fallback, deterministic IDs, multi-festival same-day grouping).
