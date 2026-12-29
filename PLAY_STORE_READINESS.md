# PLAY_STORE_READINESS.md

## App Identity
- **Play Store Name:** `Kannada ಪಂಚಾಂಗ - Calendar 2027`
- **Launcher Name:** `ಕನ್ನಡ ಪಂಚಾಂಗ`
- **Package ID:** `in.kannadacalendar.app`
- **SDK Levels:** `minSdkVersion 24`, `compileSdkVersion 36`, `targetSdkVersion 36`
- **Current Version:** `versionCode 2`, `versionName "1.0.1"` *(bump to `versionCode 3` / `"1.0.2"` when uploading this updated build!)*

## Monetization & Compliance
- **AdMob App ID:** `ca-app-pub-8706484990836394~1298994868`
- **AdMob Banner Ad Unit ID:** `ca-app-pub-8706484990836394/1392841125`
- **`app-ads.txt`:** Live at `https://dharanendrapy.github.io/kannada-calendar/app-ads.txt` (`HTTP 200`)
- **Privacy Policy:** Live at `https://dharanendrapy.github.io/kannada-calendar/privacy-policy.html` (`HTTP 200`)
- **Data Safety:** Discloses `Device or other IDs` (Collected & Shared for Advertising/Marketing via Google AdMob). No personal reminders leave the device.
- **Permissions:** `INTERNET`, `AD_ID`, `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `VIBRATE` (no background location permission).

## Release Update Steps for These Fixes
1. Bump `versionCode` to **`3`** and `versionName` to **`"1.0.2"`** in `android/app/build.gradle`.
2. Run `npm run android:sync`.
3. In Android Studio: **Build → Generate Signed App Bundle / APK...** using your existing keystore outside the repo.
4. Upload the new `android/app/release/app-release.aab` to **Closed testing → Create new release** (great signal to Google reviewers during your 14-day test!).
