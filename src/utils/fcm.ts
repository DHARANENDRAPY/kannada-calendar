import { Capacitor } from '@capacitor/core';
import { FirebaseMessaging } from '@capacitor-firebase/messaging';
import type { RashiId } from './rashi';

const LAST_RASHI_TOPIC_KEY = 'kannada_cal_fcm_rashi_topic';
const FESTIVALS_SUB_KEY = 'kannada_cal_fcm_festivals_subscribed';
export const FCM_FESTIVALS_TOPIC = 'festivals';

export function getRashiTopic(rashiId: RashiId): string {
  return `rashi_${rashiId}`;
}

export async function checkFcmPermission(): Promise<'granted' | 'denied' | 'prompt' | 'unknown'> {
  if (!Capacitor.isNativePlatform()) return 'granted';
  try {
    const res = await FirebaseMessaging.checkPermissions();
    if (res.receive === 'granted') return 'granted';
    if (res.receive === 'denied') return 'denied';
    return 'prompt';
  } catch {
    return 'unknown';
  }
}

export async function requestFcmPermission(): Promise<{
  granted: boolean;
  status: string;
}> {
  if (!Capacitor.isNativePlatform()) {
    return { granted: true, status: 'web' };
  }
  try {
    const res = await FirebaseMessaging.requestPermissions();
    return {
      granted: res.receive === 'granted',
      status: res.receive,
    };
  } catch {
    return { granted: false, status: 'error' };
  }
}

export async function registerFcmNotificationTapListener(
  onTap: (data: { kind?: string; date?: string; rashiId?: string }) => void
): Promise<(() => void) | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const handle = await FirebaseMessaging.addListener(
      'notificationActionPerformed',
      (event) => {
        const raw = (event.notification?.data || {}) as Record<string, unknown>;
        onTap({
          kind: typeof raw.kind === 'string' ? raw.kind : undefined,
          date: typeof raw.date === 'string' ? raw.date : undefined,
          rashiId: typeof raw.rashiId === 'string' ? raw.rashiId : undefined,
        });
      }
    );
    return () => {
      handle.remove().catch(() => {});
    };
  } catch (err) {
    console.warn('[FCM] Could not register tap listener:', err);
    return null;
  }
}

export async function registerFcmForegroundListener(
  onReceive: (msg: { title?: string; body?: string; data: { kind?: string; date?: string } }) => void
): Promise<(() => void) | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const handle = await FirebaseMessaging.addListener('notificationReceived', (event) => {
      const raw = (event.notification?.data || {}) as Record<string, unknown>;
      onReceive({
        title: event.notification?.title,
        body: event.notification?.body,
        data: {
          kind: typeof raw.kind === 'string' ? raw.kind : undefined,
          date: typeof raw.date === 'string' ? raw.date : undefined,
        },
      });
    });
    return () => {
      handle.remove().catch(() => {});
    };
  } catch (err) {
    console.warn('[FCM] Could not register foreground listener:', err);
    return null;
  }
}

export async function syncFcmSubscriptions(opts: {
  dailyEnabled: boolean;
  eveEnabled: boolean;
  rashiId: RashiId | null;
}): Promise<{ ok: boolean; error?: string }> {
  if (!Capacitor.isNativePlatform()) {
    return { ok: true };
  }

  try {
    const prevRashiTopic = localStorage.getItem(LAST_RASHI_TOPIC_KEY);
    const targetRashiTopic =
      opts.dailyEnabled && opts.rashiId ? getRashiTopic(opts.rashiId) : null;

    if (prevRashiTopic && prevRashiTopic !== targetRashiTopic) {
      await FirebaseMessaging.unsubscribeFromTopic({ topic: prevRashiTopic });
      localStorage.removeItem(LAST_RASHI_TOPIC_KEY);
    }

    // Always call subscribeToTopic (do not skip via localStorage) so reinstall/restore
    // always attaches the new FCM token cleanly.
    if (targetRashiTopic) {
      await FirebaseMessaging.subscribeToTopic({ topic: targetRashiTopic });
      localStorage.setItem(LAST_RASHI_TOPIC_KEY, targetRashiTopic);
    }

    if (opts.eveEnabled) {
      await FirebaseMessaging.subscribeToTopic({ topic: FCM_FESTIVALS_TOPIC });
      localStorage.setItem(FESTIVALS_SUB_KEY, 'true');
    } else {
      await FirebaseMessaging.unsubscribeFromTopic({ topic: FCM_FESTIVALS_TOPIC });
      localStorage.setItem(FESTIVALS_SUB_KEY, 'false');
    }

    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn('[FCM] Topic sync failed:', message);
    return { ok: false, error: message };
  }
}
