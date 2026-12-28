import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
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

const ALERTS_PREF_KEY = 'kannada_cal_eve_alerts_enabled';
const DAILY_PREF_KEY = 'kannada_cal_daily_panchanga_enabled';
const PROMPT_SHOWN_KEY = 'kannada_cal_notif_prompt_done';

function hashToInt(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2_000_000_000;
}

// Warm, culturally resonant rotating weekday greetings (drives high daily open rate)
const WEEKDAY_MORNING_WISHES_KN = [
  'ಭಾನುವಾರದ ಶುಭೋದಯ! ಕುಟುಂಬದೊಂದಿಗೆ ಸಂತಸದ ದಿನವಾಗಿರಲಿ ☀️',
  'ಸೋಮವಾರದ ಶುಭೋದಯ! ಓಂ ನಮಃ ಶಿವಾಯ — ವಾರ ಶುಭವಾಗಲಿ 🔱',
  'ಮಂಗಳವಾರದ ಶುಭೋದಯ! ಧೈರ್ಯ ಮತ್ತು ಯಶಸ್ಸು ನಿಮ್ಮದಾಗಲಿ 🌺',
  'ಬುಧವಾರದ ಶುಭೋದಯ! ಶುಭ ಕೆಲಸಗಳಿಗೆ ಉತ್ತಮ ದಿನ 🌿',
  'ಗುರುವಾರದ ಶುಭೋದಯ! ಗುರುರಾಯರ ಅನುಗ್ರಹ ಸದಾ ಇರಲಿ 🙏',
  'ಶುಕ್ರವಾರದ ಶುಭೋದಯ! ಮಹಾಲಕ್ಷ್ಮಿ ಕೃಪೆ ನಿಮ್ಮ ಮನೆ ತುಂಬಲಿ 🪔',
  'ಶನಿವಾರದ ಶುಭೋದಯ! ಶಾಂತಿ ಮತ್ತು ನೆಮ್ಮದಿಯ ದಿನವಾಗಿರಲಿ 🌸',
];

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
    // Ignore
  }
}

export function getFestivalAlertsEnabled(): boolean {
  try {
    const val = localStorage.getItem(ALERTS_PREF_KEY);
    return val === null ? false : val === 'true';
  } catch {
    return false;
  }
}

export function getDailyPanchangaEnabled(): boolean {
  try {
    const val = localStorage.getItem(DAILY_PREF_KEY);
    return val === null ? false : val === 'true';
  } catch {
    return false;
  }
}

export async function requestAndEnableAllAlerts(holidays: HolidayRecord[]): Promise<{
  granted: boolean;
  dailyEnabled: boolean;
  eveEnabled: boolean;
}> {
  markNotificationPromptSeen();

  if (!Capacitor.isNativePlatform()) {
    try {
      localStorage.setItem(DAILY_PREF_KEY, 'true');
      localStorage.setItem(ALERTS_PREF_KEY, 'true');
    } catch {
      // Ignore
    }
    return { granted: true, dailyEnabled: true, eveEnabled: true };
  }

  try {
    const perm = await LocalNotifications.requestPermissions();
    const granted = perm.display === 'granted';
    if (!granted) {
      localStorage.setItem(DAILY_PREF_KEY, 'false');
      localStorage.setItem(ALERTS_PREF_KEY, 'false');
      return { granted: false, dailyEnabled: false, eveEnabled: false };
    }

    await scheduleDailyMorningPanchanga(holidays);
    await toggleFestivalEveAlerts(true, holidays);
    localStorage.setItem(DAILY_PREF_KEY, 'true');
    localStorage.setItem(ALERTS_PREF_KEY, 'true');
    return { granted: true, dailyEnabled: true, eveEnabled: true };
  } catch {
    return { granted: false, dailyEnabled: false, eveEnabled: false };
  }
}

// Schedule next 21 days of creative 7:30 AM daily Panchanga notifications (100% offline!)
export async function scheduleDailyMorningPanchanga(holidays: HolidayRecord[]): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    // Cancel previous daily slots first
    const cancelList = Array.from({ length: 21 }, (_, i) => ({
      id: hashToInt(`daily_slot_${i}`),
    }));
    await LocalNotifications.cancel({ notifications: cancelList });

    const holidayMap = new Map<string, HolidayRecord>();
    for (const h of holidays) {
      if (!holidayMap.has(h.date)) holidayMap.set(h.date, h);
    }

    const now = new Date();
    const notifications = [];

    for (let i = 0; i < 21; i++) {
      const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 7, 30, 0, 0);
      if (dt.getTime() <= Date.now()) continue;

      const key = toDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
      const holiday = holidayMap.get(key);
      const panchanga = getDailyPanchanga(dt);
      const masa = APPROX_MASA_BY_MONTH[dt.getMonth()];
      const isAltSat = isKarnatakaSecondOrFourthSaturday(
        dt.getFullYear(),
        dt.getMonth(),
        dt.getDate()
      );

      const userRashi = getSavedRashi();
      let title = `ಶುಭೋದಯ • ${WEEKDAYS_FULL_KN[dt.getDay()]}`;
      let body = `${WEEKDAY_MORNING_WISHES_KN[dt.getDay()]} ರಾಹುಕಾಲ: ${panchanga.rahuKala}`;

      if (userRashi) {
        const meta = getRashiMeta(userRashi);
        const reading = getOfflineRashiReading(userRashi, key);
        title = `${meta.symbol} ಇಂದಿನ ${meta.nameKn} ರಾಶಿ ಭವಿಷ್ಯ`;
        body = `${reading.messageKn} ಅದೃಷ್ಟ ಸಂಖ್ಯೆ: ${reading.luckyNumber} • ಬಣ್ಣ: ${reading.luckyColorKn}`;
      }

      if (holiday) {
        title = `🎉 ಇಂದು ${holiday.nameKn}!`;
        body = `${holiday.nameEn} ಹಾರ್ದಿಕ ಶುಭಾಶಯಗಳು! ಶುಭಾಶಯ ಕಾರ್ಡ್ ಹಂಚಿಕೊಳ್ಳಲು ತೆರೆಯಿರಿ.`;
      } else if (panchanga.lunarMarker === 'hunnime') {
        title = `○ ಇಂದು ${masa.kn} ಹುಣ್ಣಿಮೆ${userRashi ? ` • ${getRashiMeta(userRashi).nameKn} ರಾಶಿ` : ''}`;
        body = userRashi
          ? `${getOfflineRashiReading(userRashi, key).messageKn} ರಾಹುಕಾಲ: ${panchanga.rahuKala}`
          : `ಪವಿತ್ರ ಹುಣ್ಣಿಮೆಯ ಶುಭಾಶಯಗಳು! ರಾಹುಕಾಲ: ${panchanga.rahuKala} • ವಿವರ ನೋಡಿ.`;
      } else if (panchanga.lunarMarker === 'amavasye') {
        title = `● ಇಂದು ${masa.kn} ಅಮಾವಾಸ್ಯೆ`;
        body = `ಅಮಾವಾಸ್ಯೆ ಪೂಜೆ ಮತ್ತು ರಾಹುಕಾಲ (${panchanga.rahuKala}) ತಿಳಿಯಲು ತೆರೆಯಿರಿ.`;
      } else if (panchanga.lunarMarker === 'ekadashi') {
        title = `✦ ಇಂದು ಶುಭ ಏಕಾದಶಿ`;
        body = `ಓಂ ನಮೋ ನಾರಾಯಣಾಯ • ಇಂದಿನ ತಿಥಿ ಮತ್ತು ಮುಹೂರ್ತ ತಿಳಿಯಲು ತೆರೆಯಿರಿ.`;
      } else if (isAltSat && !userRashi) {
        title = `☀️ ಇಂದು ಶನಿವಾರ ಸರ್ಕಾರಿ ರಜೆ!`;
        body = `ಇಂದಿನ ರಾಹುಕಾಲ: ${panchanga.rahuKala} • ಮುಂದಿನ ಹಬ್ಬಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.`;
      }

      notifications.push({
        id: hashToInt(`daily_slot_${i}`),
        title,
        body,
        schedule: { at: dt },
      });
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
  } catch {
    // Non-fatal
  }
}

export async function toggleDailyPanchangaAlerts(
  enabled: boolean,
  holidays: HolidayRecord[]
): Promise<boolean> {
  try {
    localStorage.setItem(DAILY_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore
  }

  if (!Capacitor.isNativePlatform()) return enabled;

  if (!enabled) {
    try {
      const cancelList = Array.from({ length: 21 }, (_, i) => ({
        id: hashToInt(`daily_slot_${i}`),
      }));
      await LocalNotifications.cancel({ notifications: cancelList });
    } catch {
      // Ignore
    }
    return false;
  }

  try {
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') {
      localStorage.setItem(DAILY_PREF_KEY, 'false');
      return false;
    }
    await scheduleDailyMorningPanchanga(holidays);
    return true;
  } catch {
    return false;
  }
}

export async function schedulePersonalReminder(note: PersonalNote): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return;

    const dt = parseDateKey(note.date);
    if (note.time) {
      const [h, m] = note.time.split(':').map(Number);
      dt.setHours(h || 9, m || 0, 0, 0);
    } else {
      dt.setHours(8, 0, 0, 0);
    }

    if (dt.getTime() <= Date.now()) return;

    await LocalNotifications.schedule({
      notifications: [
        {
          id: hashToInt(note.id),
          title: 'ಕನ್ನಡ ಪಂಚಾಂಗ • ನೆನಪು',
          body: note.title,
          schedule: { at: dt },
        },
      ],
    });
  } catch {
    // Ignore
  }
}

export async function cancelPersonalReminder(noteId: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.cancel({
      notifications: [{ id: hashToInt(noteId) }],
    });
  } catch {
    // Ignore
  }
}

export async function toggleFestivalEveAlerts(
  enabled: boolean,
  holidays: HolidayRecord[]
): Promise<boolean> {
  try {
    localStorage.setItem(ALERTS_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore
  }

  if (!Capacitor.isNativePlatform()) return enabled;

  const eveIds = holidays.map((h) => ({ id: hashToInt(`eve_${h.id}`) }));

  try {
    await LocalNotifications.cancel({ notifications: eveIds });
    if (!enabled) return false;

    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') {
      localStorage.setItem(ALERTS_PREF_KEY, 'false');
      return false;
    }

    const now = Date.now();
    const upcoming = holidays
      .map((h) => {
        const dt = parseDateKey(h.date);
        // 7:00 PM the evening before the holiday
        dt.setDate(dt.getDate() - 1);
        dt.setHours(19, 0, 0, 0);
        return { h, at: dt };
      })
      .filter((x) => x.at.getTime() > now)
      .slice(0, 20);

    if (upcoming.length > 0) {
      await LocalNotifications.schedule({
        notifications: upcoming.map(({ h, at }) => ({
          id: hashToInt(`eve_${h.id}`),
          title: `ನಾಳೆ: ${h.nameKn}!`,
          body: `${h.nameEn} • ಶುಭಾಶಯ ಕಾರ್ಡ್ ಹಂಚಿಕೊಳ್ಳಲು ಈಗಲೇ ನೋಡಿ.`,
          schedule: { at },
        })),
      });
    }
    return true;
  } catch {
    return false;
  }
}
