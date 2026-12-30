import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type Channel } from '@capacitor/local-notifications';
import type { HolidayRecord, PersonalNote } from '../types';
import {
  APPROX_MASA_BY_MONTH,
  WEEKDAYS_FULL_KN,
  isKarnatakaSecondOrFourthSaturday,
  parseDateKey,
  toDateKey,
} from './kannada';
import { getDailyPanchanga } from './panchanga';
import { getOfflineRashiReading, getRashiMeta, getSavedRashi } from './rashi';
import { syncFcmSubscriptions } from './fcm';

const ALERTS_PREF_KEY = 'kannada_cal_eve_alerts_enabled';
const DAILY_PREF_KEY = 'kannada_cal_daily_panchanga_enabled';
const PROMPT_SHOWN_KEY = 'kannada_cal_notif_prompt_done';
const DIAG_LOG_KEY = 'kannada_cal_notif_diagnostics';

const CHANNEL_DAILY = 'daily_panchanga';
const CHANNEL_FESTIVAL = 'festival_alerts';
const CHANNEL_REMINDER = 'personal_reminders';

const ROLLING_DAILY_DAYS = 30;
const MAX_FESTIVAL_ALERTS = 45;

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

export function getNotificationDiagnostics(): NotificationDiagnosticEntry[] {
  try {
    const raw = localStorage.getItem(DIAG_LOG_KEY);
    return raw ? (JSON.parse(raw) as NotificationDiagnosticEntry[]) : [];
  } catch {
    return [];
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

const WEEKDAY_MORNING_WISHES_KN = [
  'ಭಾನುವಾರದ ಶುಭೋದಯ! ಕುಟುಂಬದೊಂದಿಗೆ ಸಂತಸದ ದಿನವಾಗಿರಲಿ ☀️',
  'ಸೋಮವಾರದ ಶುಭೋದಯ! ಓಂ ನಮಃ ಶಿವಾಯ — ವಾರ ಶುಭವಾಗಲಿ 🔱',
  'ಮಂಗಳವಾರದ ಶುಭೋದಯ! ಧೈರ್ಯ ಮತ್ತು ಯಶಸ್ಸು ನಿಮ್ಮದಾಗಲಿ 🌺',
  'ಬುಧವಾರದ ಶುಭೋದಯ! ಶುಭ ಕೆಲಸಗಳಿಗೆ ಉತ್ತಮ ದಿನ 🌿',
  'ಗುರುವಾರದ ಶುಭೋದಯ! ಗುರುರಾಯರ ಅನುಗ್ರಹ ಸದಾ ಇರಲಿ 🙏',
  'ಶುಕ್ರವಾರದ ಶುಭೋದಯ! ಮಹಾಲಕ್ಷ್ಮಿ ಕೃಪೆ ನಿಮ್ಮ ಮನೆ ತುಂಬಲಿ 🪔',
  'ಶನಿವಾರದ ಶುಭೋದಯ! ಶಾಂತಿ ಮತ್ತು ನೆಮ್ಮದಿಯ ದಿನವಾಗಿರಲಿ 🌸',
];

const createdChannelIds = new Set<string>();

export async function ensureNotificationChannels(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const channels: Channel[] = [
    {
      id: CHANNEL_DAILY,
      name: 'Daily Panchanga & Rashi',
      description: 'Daily ~7:30 AM Rashi Bhavishya, Rahu Kala and Tithi updates',
      importance: 4,
      visibility: 1,
      vibration: true,
    },
    {
      id: CHANNEL_FESTIVAL,
      name: 'Festival Eve Alerts',
      description: 'Evening (~7:00 PM) reminder before Karnataka festivals and holidays',
      importance: 4,
      visibility: 1,
      vibration: true,
    },
    {
      id: CHANNEL_REMINDER,
      name: 'Personal Reminders',
      description: 'Custom reminders, pooja notes, and birthdays you save',
      importance: 5,
      visibility: 1,
      vibration: true,
    },
  ];

  for (const ch of channels) {
    if (createdChannelIds.has(ch.id)) continue;
    try {
      await LocalNotifications.createChannel(ch);
      createdChannelIds.add(ch.id);
    } catch (err) {
      recordDiagnostic('createChannel', 'warn', `${ch.id}: ${String(err)}`);
    }
  }
}

export async function checkNotificationPermissionStatus(): Promise<
  'granted' | 'denied' | 'prompt' | 'prompt-with-rationale' | 'web'
> {
  if (!Capacitor.isNativePlatform()) return 'web';
  try {
    const status = await LocalNotifications.checkPermissions();
    recordDiagnostic('checkPermissions', 'ok', `display=${status.display}`);
    return status.display;
  } catch (err) {
    recordDiagnostic('checkPermissions', 'error', String(err));
    return 'denied';
  }
}

export async function requestNotificationPermission(): Promise<{
  granted: boolean;
  status: string;
}> {
  if (!Capacitor.isNativePlatform()) return { granted: true, status: 'web' };
  try {
    const current = await LocalNotifications.checkPermissions();
    if (current.display === 'granted') {
      return { granted: true, status: 'granted' };
    }
    const req = await LocalNotifications.requestPermissions();
    recordDiagnostic('requestPermissions', req.display === 'granted' ? 'ok' : 'warn', `display=${req.display}`);
    return { granted: req.display === 'granted', status: req.display };
  } catch (err) {
    recordDiagnostic('requestPermissions', 'error', String(err));
    return { granted: false, status: 'error' };
  }
}

export function hasSeenNotificationPrompt(): boolean {
  try {
    return localStorage.getItem(PROMPT_SHOWN_KEY) === 'true';
  } catch {
    return false;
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

  try {
    localStorage.setItem(DAILY_PREF_KEY, fcmRes.ok ? 'true' : 'false');
    localStorage.setItem(ALERTS_PREF_KEY, fcmRes.ok ? 'true' : 'false');
  } catch {
    // Ignore
  }

  return {
    granted: true,
    permissionStatus: perm.status,
    dailyEnabled: fcmRes.ok,
    eveEnabled: fcmRes.ok,
    error: fcmRes.error,
  };
}

// Schedule rolling 30 days of 7:30 AM personalized Rashi + Panchanga notifications
export async function scheduleDailyMorningPanchanga(
  holidays: HolidayRecord[],
  nowOverride?: Date
): Promise<ScheduleResult> {
  if (!Capacitor.isNativePlatform()) {
    return { ok: true, permissionStatus: 'web', scheduledCount: 0 };
  }

  const perm = await checkNotificationPermissionStatus();
  if (perm !== 'granted') {
    recordDiagnostic('scheduleDaily', 'warn', `Skipped: permission=${perm}`);
    return { ok: false, permissionStatus: perm, scheduledCount: 0, error: `Permission is ${perm}` };
  }

  try {
    await ensureNotificationChannels();

    // Snapshot existing daily IDs first, but DO NOT cancel until replacement succeeds!
    const pendingBefore = await LocalNotifications.getPending();
    const oldIds = pendingBefore.notifications
      .filter((n) => n.extra?.kind === 'daily_panchanga')
      .map((n) => n.id);

    const holidayMap = groupHolidaysByDate(holidays);
    const now = nowOverride || new Date();
    const userRashi = getSavedRashi();
    const notifications = [];
    const newIdSet = new Set<number>();

    for (let i = 0; i < ROLLING_DAILY_DAYS; i++) {
      const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 7, 30, 0, 0);
      if (dt.getTime() <= now.getTime()) continue;

      const key = toDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
      const dayHolidays = holidayMap.get(key) || [];
      const panchanga = getDailyPanchanga(dt);
      const masa = APPROX_MASA_BY_MONTH[dt.getMonth()];
      const isAltSat = isKarnatakaSecondOrFourthSaturday(
        dt.getFullYear(),
        dt.getMonth(),
        dt.getDate()
      );

      let title = `ಶುಭೋದಯ • ${WEEKDAYS_FULL_KN[dt.getDay()]}`;
      let body = `${WEEKDAY_MORNING_WISHES_KN[dt.getDay()]} ರಾಹುಕಾಲ: ${panchanga.rahuKala}`;

      if (userRashi) {
        const meta = getRashiMeta(userRashi);
        const reading = getOfflineRashiReading(userRashi, key);
        title = `${meta.symbol} ಇಂದಿನ ${meta.nameKn} ರಾಶಿ ಭವಿಷ್ಯ`;
        body = `${reading.messageKn} ಅದೃಷ್ಟ ಸಂಖ್ಯೆ: ${reading.luckyNumber} • ಬಣ್ಣ: ${reading.luckyColorKn}`;
      }

      if (dayHolidays.length > 0) {
        const namesKn = dayHolidays.map((h) => h.nameKn).join(' & ');
        const namesEn = dayHolidays.map((h) => h.nameEn).join(' & ');
        title = `🎉 ಇಂದು ${namesKn}!`;
        body = `${namesEn} ಹಾರ್ದಿಕ ಶುಭಾಶಯಗಳು! ಶುಭಾಶಯ ಕಾರ್ಡ್ ಹಂಚಿಕೊಳ್ಳಲು ತೆರೆಯಿರಿ.`;
      } else if (panchanga.lunarMarker === 'hunnime') {
        title = `○ ಇಂದು ${masa.kn} ಹುಣ್ಣಿಮೆ${userRashi ? ` • ${getRashiMeta(userRashi).nameKn} ರಾಶಿ` : ''}`;
        body = userRashi
          ? `${getOfflineRashiReading(userRashi, key).messageKn} ರಾಹುಕಾಲ: ${panchanga.rahuKala}`
          : `ಪವಿತ್ರ ಹುಣ್ಣಿಮೆಯ ಶುಭಾಶಯಗಳು! ರಾಹುಕಾಲ: ${panchanga.rahuKala}`;
      } else if (panchanga.lunarMarker === 'amavasye') {
        title = `● ಇಂದು ${masa.kn} ಅಮಾವಾಸ್ಯೆ`;
        body = `ತಿಥಿ: ${panchanga.tithiKn} • ರಾಹುಕಾಲ: ${panchanga.rahuKala}`;
      } else if (panchanga.lunarMarker === 'ekadashi') {
        title = `✦ ಇಂದು ಶುಭ ಏಕಾದಶಿ`;
        body = `ಓಂ ನಮೋ ನಾರಾಯಣಾಯ • ರಾಹುಕಾಲ: ${panchanga.rahuKala}`;
      } else if (isAltSat && !userRashi) {
        title = `☀️ ಇಂದು ಶನಿವಾರ ಸರ್ಕಾರಿ ರಜೆ!`;
        body = `ಇಂದಿನ ರಾಹುಕಾಲ: ${panchanga.rahuKala}`;
      }

      const notifId = hashToNotificationId(`daily_${key}`);
      newIdSet.add(notifId);
      notifications.push({
        id: notifId,
        title,
        body,
        channelId: CHANNEL_DAILY,
        extra: { kind: 'daily_panchanga', date: key },
        schedule: { at: dt, allowWhileIdle: true },
      });
    }

    // Schedule replacements FIRST (same date IDs overwrite in place on Android)
    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }

    // Only remove obsolete old IDs AFTER replacement scheduling succeeded
    const obsolete = oldIds.filter((id) => !newIdSet.has(id)).map((id) => ({ id }));
    if (obsolete.length > 0) {
      await LocalNotifications.cancel({ notifications: obsolete });
    }

    recordDiagnostic(
      'scheduleDaily',
      'ok',
      `Scheduled ${notifications.length} daily notifications; pruned ${obsolete.length} obsolete`
    );
    return { ok: true, permissionStatus: perm, scheduledCount: notifications.length };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    recordDiagnostic('scheduleDaily', 'error', msg);
    return { ok: false, permissionStatus: perm, scheduledCount: 0, error: msg };
  }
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
  const fcmRes = await syncFcmSubscriptions({
    dailyEnabled: true,
    eveEnabled: getFestivalAlertsEnabled(),
    rashiId: getSavedRashi(),
  });
  try {
    localStorage.setItem(DAILY_PREF_KEY, fcmRes.ok ? 'true' : 'false');
  } catch {
    // Ignore
  }
  return fcmRes.ok;
}

export async function scheduleFestivalEveAlerts(
  holidays: HolidayRecord[],
  nowOverride?: Date
): Promise<ScheduleResult> {
  if (!Capacitor.isNativePlatform()) {
    return { ok: true, permissionStatus: 'web', scheduledCount: 0 };
  }

  const perm = await checkNotificationPermissionStatus();
  if (perm !== 'granted') {
    recordDiagnostic('scheduleFestivalEve', 'warn', `Skipped: permission=${perm}`);
    return { ok: false, permissionStatus: perm, scheduledCount: 0, error: `Permission is ${perm}` };
  }

  try {
    await ensureNotificationChannels();

    // Snapshot existing IDs first, schedule replacements BEFORE cancelling obsolete IDs
    const pendingBefore = await LocalNotifications.getPending();
    const oldIds = pendingBefore.notifications
      .filter((n) => n.extra?.kind === 'festival_eve')
      .map((n) => n.id);

    const nowMs = (nowOverride || new Date()).getTime();
    const grouped = groupHolidaysByDate(holidays);
    const upcoming = Array.from(grouped.entries())
      .map(([dateKey, items]) => {
        const dt = parseDateKey(dateKey);
        dt.setDate(dt.getDate() - 1);
        dt.setHours(19, 0, 0, 0);
        return { dateKey, items, at: dt };
      })
      .filter((x) => x.at.getTime() > nowMs)
      .sort((a, b) => a.at.getTime() - b.at.getTime())
      .slice(0, MAX_FESTIVAL_ALERTS);

    const newIdSet = new Set<number>();
    if (upcoming.length > 0) {
      await LocalNotifications.schedule({
        notifications: upcoming.map(({ dateKey, items, at }) => {
          const namesKn = items.map((h) => h.nameKn).join(' & ');
          const namesEn = items.map((h) => h.nameEn).join(' & ');
          const notifId = hashToNotificationId(`eve_${dateKey}`);
          newIdSet.add(notifId);
          return {
            id: notifId,
            title: `ನಾಳೆ: ${namesKn}!`,
            body: `${namesEn} • ಶುಭಾಶಯ ಕಾರ್ಡ್ ಹಂಚಿಕೊಳ್ಳಲು ಈಗಲೇ ನೋಡಿ.`,
            channelId: CHANNEL_FESTIVAL,
            extra: { kind: 'festival_eve', date: dateKey },
            schedule: { at, allowWhileIdle: true },
          };
        }),
      });
    }

    const obsolete = oldIds.filter((id) => !newIdSet.has(id)).map((id) => ({ id }));
    if (obsolete.length > 0) {
      await LocalNotifications.cancel({ notifications: obsolete });
    }

    recordDiagnostic(
      'scheduleFestivalEve',
      'ok',
      `Scheduled ${upcoming.length} festival eve alerts; pruned ${obsolete.length} obsolete`
    );
    return { ok: true, permissionStatus: perm, scheduledCount: upcoming.length };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    recordDiagnostic('scheduleFestivalEve', 'error', msg);
    return { ok: false, permissionStatus: perm, scheduledCount: 0, error: msg };
  }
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
  const fcmRes = await syncFcmSubscriptions({
    dailyEnabled: getDailyPanchangaEnabled(),
    eveEnabled: true,
    rashiId: getSavedRashi(),
  });
  try {
    localStorage.setItem(ALERTS_PREF_KEY, fcmRes.ok ? 'true' : 'false');
  } catch {
    // Ignore
  }
  return fcmRes.ok;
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

// Development/debug-only notification test helper (never shown in production UI)
export async function sendDebugTestNotification(delaySeconds = 2): Promise<ScheduleResult> {
  if (!import.meta.env.DEV || !Capacitor.isNativePlatform()) {
    return { ok: false, permissionStatus: 'unavailable', scheduledCount: 0 };
  }
  const perm = await requestNotificationPermission();
  if (!perm.granted) {
    return { ok: false, permissionStatus: perm.status, scheduledCount: 0, error: 'Permission denied' };
  }
  try {
    await ensureNotificationChannels();
    await LocalNotifications.schedule({
      notifications: [
        {
          id: hashToNotificationId(`debug_test_${Date.now()}`),
          title: 'ಕನ್ನಡ ಪಂಚಾಂಗ • Test Notification',
          body: `Notification system verified (${delaySeconds}s delay).`,
          channelId: CHANNEL_REMINDER,
          schedule: { at: new Date(Date.now() + delaySeconds * 1000) },
        },
      ],
    });
    return { ok: true, permissionStatus: perm.status, scheduledCount: 1 };
  } catch (err) {
    return { ok: false, permissionStatus: perm.status, scheduledCount: 0, error: String(err) };
  }
}
