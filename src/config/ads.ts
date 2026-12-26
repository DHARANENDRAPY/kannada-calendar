// Central Google AdMob configuration.
// Keep USE_TEST_ADS = true during development to avoid invalid traffic bans!
// Before uploading your final release (.aab) to Google Play Store:
//   1. Create an AdMob account at https://admob.google.com
//   2. Replace PROD_BANNER_AD_UNIT_ID & PROD_INTERSTITIAL_AD_UNIT_ID below
//   3. Replace com.google.android.gms.ads.APPLICATION_ID in android/app/src/main/AndroidManifest.xml
//   4. Flip USE_TEST_ADS to false

export const ADMOB_CONFIG = {
  USE_TEST_ADS: false,

  // Official Google AdMob Android Test IDs (safe for testing on your phone)
  TEST_BANNER_AD_UNIT_ID: 'ca-app-pub-3940256099942544/6300978111',
  TEST_INTERSTITIAL_AD_UNIT_ID: 'ca-app-pub-3940256099942544/1033173712',

  // Production AdMob Banner Ad Unit ID
  PROD_BANNER_AD_UNIT_ID: 'ca-app-pub-8706484990836394/1392841125',
  // Optional: add a separate Interstitial Ad Unit ID here later if you create one in AdMob
  PROD_INTERSTITIAL_AD_UNIT_ID: '',
} as const;

export function getBannerAdUnitId(): string {
  return ADMOB_CONFIG.USE_TEST_ADS
    ? ADMOB_CONFIG.TEST_BANNER_AD_UNIT_ID
    : ADMOB_CONFIG.PROD_BANNER_AD_UNIT_ID;
}

export function getInterstitialAdUnitId(): string {
  return ADMOB_CONFIG.USE_TEST_ADS
    ? ADMOB_CONFIG.TEST_INTERSTITIAL_AD_UNIT_ID
    : ADMOB_CONFIG.PROD_INTERSTITIAL_AD_UNIT_ID;
}
