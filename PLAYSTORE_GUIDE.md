# Google Play Store Publishing Guide — ಕನ್ನಡ ಕ್ಯಾಲೆಂಡರ್

Your React + Vite app is wrapped with **Capacitor Android** (`in.kannadacalendar.app`) so it builds as a real native Android App Bundle (`.aab`) for the Google Play Store — completely offline, zero server costs, and ready for Android Studio.

## 1. Sync & Open in Android Studio

```bash
# Re-sync holiday DB (only needed when adding new years)
npm run sync:db

# Build web bundle and copy into android/
npm run android:sync

# Open the native Android project in Android Studio
npm run android:open
```

## 2. Generate App Icons & Splash Screen (Free)

Replace the default Capacitor launcher icon in Android Studio:
- Right-click `android/app/src/main/res` → **New → Image Asset**
- Choose **Foreground Layer**: upload a 512×512 PNG of the `ಕ` emblem on transparent or `#c82333` background
- Set **Background Layer Color** to `#c82333` (Karnataka Crimson)
- Click **Next → Finish**

## 3. Build a Signed Release Bundle (`.aab`) for Play Store

In Android Studio:
1. Go to **Build → Generate Signed App Bundle / APK...**
2. Select **Android App Bundle** (`.aab`) — required by Google Play Store.
3. Click **Create new...** to create a free upload keystore (`.jks`) — **back up this file & password safely!**
4. Choose **release** build variant and click **Create**.
5. Output file: `android/app/release/app-release.aab`.

## 4. Upload to Google Play Console

> **Note:** Google Play Console has a one-time **$25 USD** developer registration fee.

1. Sign in to [Google Play Console](https://play.google.com/console) and click **Create app**.
2. Fill in app listing:
   - **App Name:** `Kannada Calendar - ಕನ್ನಡ ಕ್ಯಾಲೆಂಡರ್`
   - **Short Description:** `Karnataka govt holidays, regional festivals, Panchanga & offline reminders.`
   - **Category:** `Tools` or `Productivity`
   - **Privacy Policy URL:** Host [public/privacy-policy.html](public/privacy-policy.html) for free on GitHub Pages / Netlify / Vercel (update the contact email first).
3. Upload assets:
   - App icon: **512 × 512 PNG**
   - Feature graphic: **1024 × 500 PNG**
   - At least **2 phone screenshots**
4. Under **Data Safety**, select **"No, this app does not collect or share user data"** (everything is stored locally in IndexedDB).
5. Upload `app-release.aab` to **Internal testing / Closed testing**, then roll out to **Production**.

---

## 5. Google AdMob Go-Live Checklist

Your app is already wired with **Google AdMob** using Google's official **Test IDs** so it is safe to test on your phone without risking an invalid-traffic ban.

Before uploading your final production `.aab`:

1. **Create an AdMob Account** at [admob.google.com](https://admob.google.com) and add your Android app (`in.kannadacalendar.app`).
2. **Create 2 Ad Units**:
   - **Banner** (Adaptive Banner — pinned cleanly at the bottom)
   - **Interstitial** (frequency-capped to every 3rd rare action, e.g. `.ics` export)
3. **Swap in Your Live IDs**:
   - Replace `com.google.android.gms.ads.APPLICATION_ID` in `android/app/src/main/AndroidManifest.xml` with your real **App ID** (`ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`).
   - Update `PROD_BANNER_AD_UNIT_ID` and `PROD_INTERSTITIAL_AD_UNIT_ID` in `src/config/ads.ts`.
   - Set `USE_TEST_ADS: false` in `src/config/ads.ts`.
4. **Update Play Console Declarations**:
   - Under **App content → Ads**, select **"Yes, my app contains ads"**.
   - Under **Data safety**, declare that **Google AdMob** may collect **Device or other IDs (Advertising ID)** for advertising.
   - Host the updated `public/privacy-policy.html` (now includes Google AdMob disclosure).
5. **Host `app-ads.txt`**: Put the `app-ads.txt` line from AdMob at the root of your developer website (free on Netlify/Vercel/GitHub Pages).
