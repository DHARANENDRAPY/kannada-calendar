import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  type BannerAdOptions,
} from '@capacitor-community/admob';
import { ADMOB_CONFIG, getBannerAdUnitId, getInterstitialAdUnitId } from '../config/ads';

export interface AdMobStatus {
  initialized: boolean;
  bannerVisible: boolean;
  lastError: string | null;
}

let initPromise: Promise<boolean> | null = null;
let initialized = false;
let bannerShown = false;
let listenersAttached = false;
let lastError: string | null = null;
let actionCounter = 0;

export function getAdMobStatus(): AdMobStatus {
  return { initialized, bannerVisible: bannerShown, lastError };
}

function attachBannerListeners(): void {
  if (listenersAttached) return;
  listenersAttached = true;

  AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
    bannerShown = true;
    lastError = null;
  }).catch((err) => {
    console.warn('[AdMob] Failed to attach Loaded listener:', err);
  });

  AdMob.addListener(BannerAdPluginEvents.FailedToLoad, (error) => {
    bannerShown = false;
    lastError = JSON.stringify(error);
    console.warn('[AdMob] Banner failed to load:', lastError);
  }).catch((err) => {
    console.warn('[AdMob] Failed to attach FailedToLoad listener:', err);
  });
}

async function ensureInitialized(): Promise<boolean> {
  if (initialized) return true;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      await AdMob.initialize({
        initializeForTesting: ADMOB_CONFIG.USE_TEST_ADS,
      });
      initialized = true;
      lastError = null;
      attachBannerListeners();
      return true;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      console.error('[AdMob] Initialization failed:', lastError);
      return false;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

export async function initAndShowBannerAd(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;

  const ready = await ensureInitialized();
  if (!ready) return false;
  if (bannerShown) return true;

  try {
    const adId = getBannerAdUnitId();
    if (!adId) {
      lastError = 'Banner Ad Unit ID is missing';
      return false;
    }
    const options: BannerAdOptions = {
      adId,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: ADMOB_CONFIG.USE_TEST_ADS,
    };
    await AdMob.showBanner(options);
    bannerShown = true;
    return true;
  } catch (err) {
    bannerShown = false;
    lastError = err instanceof Error ? err.message : String(err);
    console.warn('[AdMob] showBanner failed:', lastError);
    return false;
  }
}

export async function hideBannerAd(): Promise<void> {
  if (!Capacitor.isNativePlatform() || !bannerShown) return;
  try {
    await AdMob.hideBanner();
    bannerShown = false;
  } catch (err) {
    console.warn('[AdMob] hideBanner failed:', err);
  }
}

export async function maybeShowInterstitial(): Promise<void> {
  if (!Capacitor.isNativePlatform() || !initialized) return;
  const adId = getInterstitialAdUnitId();
  if (!adId) return;
  actionCounter += 1;
  if (actionCounter % 3 !== 0) return;

  try {
    await AdMob.prepareInterstitial({
      adId,
      isTesting: ADMOB_CONFIG.USE_TEST_ADS,
    });
    await AdMob.showInterstitial();
  } catch (err) {
    console.warn('[AdMob] Interstitial failed:', err);
  }
}
