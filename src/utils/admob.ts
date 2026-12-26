import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdPosition,
  BannerAdSize,
  type BannerAdOptions,
} from '@capacitor-community/admob';
import { ADMOB_CONFIG, getBannerAdUnitId, getInterstitialAdUnitId } from '../config/ads';

let initialized = false;
let bannerShown = false;
let actionCounter = 0;

export async function initAndShowBannerAd(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;

  try {
    if (!initialized) {
      await AdMob.initialize({
        initializeForTesting: ADMOB_CONFIG.USE_TEST_ADS,
      });
      initialized = true;
    }

    if (!bannerShown) {
      const options: BannerAdOptions = {
        adId: getBannerAdUnitId(),
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: ADMOB_CONFIG.USE_TEST_ADS,
      };
      await AdMob.showBanner(options);
      bannerShown = true;
    }
    return true;
  } catch {
    return false;
  }
}

export async function hideBannerAd(): Promise<void> {
  if (!Capacitor.isNativePlatform() || !bannerShown) return;
  try {
    await AdMob.hideBanner();
    bannerShown = false;
  } catch {
    // Ignore
  }
}

// Gentle frequency-capped interstitial for rare actions (e.g. exporting .ics)
export async function maybeShowInterstitial(): Promise<void> {
  if (!Capacitor.isNativePlatform() || !initialized) return;
  const adId = getInterstitialAdUnitId();
  if (!adId) return;
  actionCounter += 1;
  // Only show every 3rd rare action to protect user experience
  if (actionCounter % 3 !== 0) return;

  try {
    await AdMob.prepareInterstitial({
      adId,
      isTesting: ADMOB_CONFIG.USE_TEST_ADS,
    });
    await AdMob.showInterstitial();
  } catch {
    // Ignore if ad fails to load offline
  }
}
