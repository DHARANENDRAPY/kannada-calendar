import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type Channel } from '@capacitor/local-notifications';
import type { HolidayRecord, PersonalNote } from '../types';
import { parseDateKey } from './kannada';
import { getSavedRashi } from './rashi';
import { syncFcmSubscriptions } from './fcm';

const ALERTS_PREF_KEY = 'kannada_cal_eve_alerts_enabled';
const DAILY_PREF_KEY = 'kannada_cal_daily_panchanga_enabled';
const PROMPT_SHOWN_KEY = 'kannada_cal_notif_prompt_done';
const DIAG_LOG_KEY = 'kannada_cal_notif_diagnostics';

const CHANNEL_DAILY = 'daily_panchanga';
const CHANNEL_FESTIVAL = 'festival_alerts';
const CHANNEL_REMINDER = 'personal_reminders';

export interface NotificationDiagnosticEntry {
  timestamp: string;
  action: string;
  status: 'ok' | 'warn' | 'error';
  detail: string;
}

export interface ScheduleResult {
  ok: boolean;
  permissionStatus: string;
  scheduledCount: number;
  error?: string;
}

function recordDiagnostic(
  action: string,
  status: 'ok' | 'warn' | 'error',
  detail: string
): void {
  const entry: NotificationDiagnosticEntry = {
    timestamp: new Date().toISOString(),
    action,
    status,
    detail,
  };
  try {
    const raw = localStorage.getItem(DIAG_LOG_KEY);
    const list: NotificationDiagnosticEntry[] = raw ? JSON.parse(raw) : [];
    const next = [entry, ...list].slice(0, 40);
    localStorage.setItem(DIAG_LOG_KEY, JSON.stringify(next));
  } catch {
    // Do not throw from diagnostics logger
  }
  if (status === 'error') {
    console.error(`[Notifications] ${action}: ${detail}`);
  } else if (status === 'warn') {
    console.warn(`[Notifications] ${action}: ${detail}`);
  }
}

export function hashToNotificationId(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2_000_000_000 || 1;
}

const TIME_HHMM_RE = /^\d{2}:\d{2}$/;

// Strict HH:MM time parser — rejects malformed strings like "08abc:30" and fixes midnight 00:xx
export function parseReminderTime(time?: string): { hour: number; minute: number } {
  if (!time || typeof time !== 'string') {
    return { hour: 8, minute: 0 };
  }
  const trimmed = time.trim();
  if (!TIME_HHMM_RE.test(trimmed)) {
    return { hour: 8, minute: 0 };
  }
  const [hStr, mStr] = trimmed.split(':');
  const hour = Number(hStr);
  const minute = Number(mStr);

  if (
    !Number.isInteger(hour) ||
    !Number.isInteger(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return { hour: 8, minute: 0 };
  }
  return { hour, minute };
}

// Track created channels individually so a failed channel retries on next call
const createdChannelIds = new Set<string>();

export async function ensureNotificationChannels(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const channels: Channel[] = [
    {
      id: CHANNEL_DAILY,
      name: 'Daily Panchanga & Rashi',
      description: 'Morning Rashi Bhavishya and Panchanga push alerts',
      importance: 4,
      sound: 'default',
      vibration: true,
    },
    {
      id: CHANNEL_FESTIVAL,
      name: 'Festival Eve Alerts',
      description: 'Reminders the evening before Karnataka festivals',
      importance: 4,
      sound: 'default',
      vibration: true,
    },
    {
      id: CHANNEL_REMINDER,
      name: 'Personal Reminders',
      description: 'Custom reminders added inside the calendar',
      importance: 5,
      sound: 'default',
      vibration: true,
    },
  ];
  for (const ch of channels) {
    if (createdChannelIds.has(ch.id)) continue;
    try {
      await LocalNotifications.createChannel(ch);
      createdChannelIds.add(ch.id);
    } catch (err) {
      recordDiagnostic('createChannel', 'warn', `Channel ${ch.id}: ${String(err)}`);
    }
  }
}

export async function checkNotificationPermissionStatus(): Promise<
  'granted' | 'denied' | 'prompt' | 'unknown'
> {
  if (!Capacitor.isNativePlatform()) return 'granted';
  try {
    const res = await LocalNotifications.checkPermissions();
    if (res.display === 'granted') return 'granted';
    if (res.display === 'denied') return 'denied';
    return 'prompt';
  } catch (err) {
    recordDiagnostic('checkPermissions', 'error', String(err));
    return 'unknown';
  }
}

export async function requestNotificationPermission(): Promise<{
  granted: boolean;
  status: 'granted' | 'denied' | 'prompt' | 'unknown';
}> {
  if (!Capacitor.isNativePlatform()) {
    return { granted: true, status: 'granted' };
  }
  const current = await checkNotificationPermissionStatus();
  if (current === 'granted') {
    return { granted: true, status: 'granted' };
  }
  try {
    const res = await LocalNotifications.requestPermissions();
    const granted = res.display === 'granted';
    const status = granted ? 'granted' : res.display === 'denied' ? 'denied' : 'prompt';
    recordDiagnostic('requestPermissions', granted ? 'ok' : 'warn', `status=${status}`);
    return { granted, status };
  } catch (err) {
    recordDiagnostic('requestPermissions', 'error', String(err));
    return { granted: false, status: 'unknown' };
  }
}

export function markNotificationPromptSeen(): void {
  try {
    localStorage.setItem(PROMPT_SHOWN_KEY, 'true');
  } catch {
    // Ignore storage error
  }
}

export function getFestivalAlertsEnabled(): boolean {
  try {
    return localStorage.getItem(ALERTS_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

export function getDailyPanchangaEnabled(): boolean {
  try {
    return localStorage.getItem(DAILY_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

// Group holidays by date so multiple festivals on one date are NEVER silently dropped
export function groupHolidaysByDate(holidays: HolidayRecord[]): Map<string, HolidayRecord[]> {
  const map = new Map<string, HolidayRecord[]>();
  for (const h of holidays) {
    const list = map.get(h.date) || [];
    if (!list.some((x) => x.id === h.id)) list.push(h);
    map.set(h.date, list);
  }
  return map;
}

// Cancel legacy offline daily_panchanga & festival_eve local alarms so users upgrading
// from 1.0.2 to FCM push topics never receive duplicate notifications.
export async function cancelLegacyDailyAndFestivalLocalAlarms(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const pending = await LocalNotifications.getPending();
    const toCancel = pending.notifications
      .filter(
        (n) =>
          n.extra?.kind === 'daily_panchanga' || n.extra?.kind === 'festival_eve'
      )
      .map((n) => ({ id: n.id }));
    if (toCancel.length > 0) {
      await LocalNotifications.cancel({ notifications: toCancel });
      recordDiagnostic(
        'cancelLegacyLocalAlarms',
        'ok',
        `Removed ${toCancel.length} legacy local daily/festival alarms`
      );
    }
  } catch (err) {
    recordDiagnostic('cancelLegacyLocalAlarms', 'warn', String(err));
  }
}

export async function requestAndEnableAllAlerts(_holidays: HolidayRecord[]): Promise<{
  granted: boolean;
  permissionStatus: string;
  dailyEnabled: boolean;
  eveEnabled: boolean;
  error?: string;
}> {
  markNotificationPromptSeen();

  if (!Capacitor.isNativePlatform()) {
    try {
      localStorage.setItem(DAILY_PREF_KEY, 'true');
      localStorage.setItem(ALERTS_PREF_KEY, 'true');
    } catch {
      // Ignore
    }
    return {
      granted: true,
      permissionStatus: 'web',
      dailyEnabled: true,
      eveEnabled: true,
    };
  }

  const perm = await requestNotificationPermission();
  if (!perm.granted) {
    try {
      localStorage.setItem(DAILY_PREF_KEY, 'false');
      localStorage.setItem(ALERTS_PREF_KEY, 'false');
    } catch {
      // Ignore
    }
    await syncFcmSubscriptions({ dailyEnabled: false, eveEnabled: false, rashiId: null });
    return {
      granted: false,
      permissionStatus: perm.status,
      dailyEnabled: false,
      eveEnabled: false,
      error: 'Notification permission was denied.',
    };
  }

  await ensureNotificationChannels();
  await cancelLegacyDailyAndFestivalLocalAlarms();

  const fcmRes = await syncFcmSubscriptions({
    dailyEnabled: true,
    eveEnabled: true,
    rashiId: getSavedRashi(),
  });

  // Keep user preference ON even if transient network subscribe fails so startup/resume retries!
  try {
    localStorage.setItem(DAILY_PREF_KEY, 'true');
    localStorage.setItem(ALERTS_PREF_KEY, 'true');
  } catch {
    // Ignore
  }

  return {
    granted: true,
    permissionStatus: perm.status,
    dailyEnabled: true,
    eveEnabled: true,
    error: fcmRes.error,
  };
}

export async function toggleDailyPanchangaAlerts(
  enabled: boolean,
  _holidays: HolidayRecord[]
): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    try {
      localStorage.setItem(DAILY_PREF_KEY, enabled ? 'true' : 'false');
    } catch {
      // Ignore
    }
    return enabled;
  }

  if (!enabled) {
    const fcmRes = await syncFcmSubscriptions({
      dailyEnabled: false,
      eveEnabled: getFestivalAlertsEnabled(),
      rashiId: getSavedRashi(),
    });
    if (!fcmRes.ok) {
      recordDiagnostic('cancelDailyFcm', 'error', fcmRes.error || 'Failed to unsubscribe');
      return true;
    }
    await cancelLegacyDailyAndFestivalLocalAlarms();
    try {
      localStorage.setItem(DAILY_PREF_KEY, 'false');
    } catch {
      // Ignore
    }
    return false;
  }

  const perm = await requestNotificationPermission();
  if (!perm.granted) {
    try {
      localStorage.setItem(DAILY_PREF_KEY, 'false');
    } catch {
      // Ignore
    }
    return false;
  }

  await ensureNotificationChannels();
  await cancelLegacyDailyAndFestivalLocalAlarms();
  await syncFcmSubscriptions({
    dailyEnabled: true,
    eveEnabled: getFestivalAlertsEnabled(),
    rashiId: getSavedRashi(),
  });
  // Keep user preference ON so transient failures retry on next app start/resume
  try {
    localStorage.setItem(DAILY_PREF_KEY, 'true');
  } catch {
    // Ignore
  }
  return true;
}

export async function toggleFestivalEveAlerts(
  enabled: boolean,
  _holidays: HolidayRecord[]
): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    try {
      localStorage.setItem(ALERTS_PREF_KEY, enabled ? 'true' : 'false');
    } catch {
      // Ignore
    }
    return enabled;
  }

  if (!enabled) {
    const fcmRes = await syncFcmSubscriptions({
      dailyEnabled: getDailyPanchangaEnabled(),
      eveEnabled: false,
      rashiId: getSavedRashi(),
    });
    if (!fcmRes.ok) {
      recordDiagnostic('cancelFestivalFcm', 'error', fcmRes.error || 'Failed to unsubscribe');
      return true;
    }
    await cancelLegacyDailyAndFestivalLocalAlarms();
    try {
      localStorage.setItem(ALERTS_PREF_KEY, 'false');
    } catch {
      // Ignore
    }
    return false;
  }

  const perm = await requestNotificationPermission();
  if (!perm.granted) {
    try {
      localStorage.setItem(ALERTS_PREF_KEY, 'false');
    } catch {
      // Ignore
    }
    return false;
  }

  await ensureNotificationChannels();
  await cancelLegacyDailyAndFestivalLocalAlarms();
  await syncFcmSubscriptions({
    dailyEnabled: getDailyPanchangaEnabled(),
    eveEnabled: true,
    rashiId: getSavedRashi(),
  });
  // Keep user preference ON so transient failures retry on next app start/resume
  try {
    localStorage.setItem(ALERTS_PREF_KEY, 'true');
  } catch {
    // Ignore
  }
  return true;
}

export async function schedulePersonalReminder(note: PersonalNote): Promise<ScheduleResult> {
  if (!Capacitor.isNativePlatform()) {
    return { ok: true, permissionStatus: 'web', scheduledCount: 0 };
  }

  const perm = await requestNotificationPermission();
  if (!perm.granted) {
    recordDiagnostic('scheduleReminder', 'warn', `Denied: ${note.id}`);
    return { ok: false, permissionStatus: perm.status, scheduledCount: 0, error: 'Permission denied' };
  }

  try {
    await ensureNotificationChannels();
    const dt = parseDateKey(note.date);
    const { hour, minute } = parseReminderTime(note.time);
    dt.setHours(hour, minute, 0, 0);

    if (dt.getTime() <= Date.now()) {
      recordDiagnostic('scheduleReminder', 'warn', `Skipped past reminder: ${note.date} ${hour}:${minute}`);
      return { ok: false, permissionStatus: perm.status, scheduledCount: 0, error: 'Time is in the past' };
    }

    await LocalNotifications.schedule({
      notifications: [
        {
          id: hashToNotificationId(note.id),
          title: 'ಕನ್ನಡ ಪಂಚಾಂಗ • ನೆನಪು',
          body: note.title,
          channelId: CHANNEL_REMINDER,
          extra: { kind: 'personal_reminder', noteId: note.id, date: note.date },
          schedule: { at: dt, allowWhileIdle: true },
        },
      ],
    });
    recordDiagnostic('scheduleReminder', 'ok', `Scheduled ${note.id} at ${dt.toISOString()}`);
    return { ok: true, permissionStatus: perm.status, scheduledCount: 1 };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    recordDiagnostic('scheduleReminder', 'error', msg);
    return { ok: false, permissionStatus: perm.status, scheduledCount: 0, error: msg };
  }
}

export async function cancelPersonalReminder(noteId: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.cancel({
      notifications: [{ id: hashToNotificationId(noteId) }],
    });
    recordDiagnostic('cancelReminder', 'ok', `Cancelled ${noteId}`);
  } catch (err) {
    recordDiagnostic('cancelReminder', 'error', String(err));
  }
}

export function openAndroidNotificationSettings(): boolean {
  const bridge = (
    window as unknown as {
      KannadaCalendarNative?: { openNotificationSettings?: () => void };
    }
  ).KannadaCalendarNative;
  if (bridge?.openNotificationSettings) {
    try {
      bridge.openNotificationSettings();
      recordDiagnostic('openNotificationSettings', 'ok', 'Opened Android app notification settings');
      return true;
    } catch (err) {
      recordDiagnostic('openNotificationSettings', 'error', String(err));
      return false;
    }
  }
  return false;
}
