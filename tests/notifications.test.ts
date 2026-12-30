import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/utils/fcm', () => ({
  FCM_FESTIVALS_TOPIC: 'festivals',
  getRashiTopic: (id: string) => `rashi_${id}`,
  checkFcmPermission: async () => 'granted',
  requestFcmPermission: async () => ({ granted: true, status: 'granted' }),
  syncFcmSubscriptions: async () => ({ ok: true }),
  registerFcmNotificationTapListener: async () => null,
  registerFcmForegroundListener: async () => null,
}));

import {
  groupHolidaysByDate,
  hashToNotificationId,
  parseReminderTime,
} from '../src/utils/notifications';
import type { HolidayRecord } from '../src/types';

describe('Notification System Helpers', () => {
  it('fixes the midnight reminder bug across all critical times', () => {
    expect(parseReminderTime('00:00')).toEqual({ hour: 0, minute: 0 });
    expect(parseReminderTime('00:30')).toEqual({ hour: 0, minute: 30 });
    expect(parseReminderTime('06:00')).toEqual({ hour: 6, minute: 0 });
    expect(parseReminderTime('07:30')).toEqual({ hour: 7, minute: 30 });
    expect(parseReminderTime('12:00')).toEqual({ hour: 12, minute: 0 });
    expect(parseReminderTime('23:59')).toEqual({ hour: 23, minute: 59 });
  });

  it('falls back safely to 08:00 AM on missing, malformed, or out-of-range times', () => {
    expect(parseReminderTime(undefined)).toEqual({ hour: 8, minute: 0 });
    expect(parseReminderTime('')).toEqual({ hour: 8, minute: 0 });
    expect(parseReminderTime('25:99')).toEqual({ hour: 8, minute: 0 });
    expect(parseReminderTime('bad')).toEqual({ hour: 8, minute: 0 });
    expect(parseReminderTime('08abc:30')).toEqual({ hour: 8, minute: 0 });
    expect(parseReminderTime('08:30xyz')).toEqual({ hour: 8, minute: 0 });
    expect(parseReminderTime('8:5')).toEqual({ hour: 8, minute: 0 });
  });

  it('produces positive deterministic notification IDs', () => {
    const a = hashToNotificationId('daily_2026-12-30');
    const b = hashToNotificationId('daily_2026-12-30');
    const c = hashToNotificationId('daily_2026-12-31');
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(2_000_000_000);
  });

  it('preserves multiple festivals occurring on the same date without dropping any', () => {
    const sample: HolidayRecord[] = [
      {
        id: 'h1',
        date: '2026-04-14',
        year: 2026,
        month: 4,
        day: 14,
        nameEn: 'Dr. B. R. Ambedkar Jayanthi',
        nameKn: 'ಡಾ. ಬಿ. ಆರ್. ಅಂಬೇಡ್ಕರ್ ಜಯಂತಿ',
        category: 'state_govt',
        region: 'All Karnataka',
        panchanga: '',
        descriptionEn: '',
        descriptionKn: '',
        source: 'seed',
      },
      {
        id: 'h2',
        date: '2026-04-14',
        year: 2026,
        month: 4,
        day: 14,
        nameEn: 'Souramana Ugadi / Bisu Parba',
        nameKn: 'ಸೌರಮಾನ ಯುಗಾದಿ / ಬಿಸು ಪರ್ಬ',
        category: 'regional',
        region: 'Karavali',
        panchanga: '',
        descriptionEn: '',
        descriptionKn: '',
        source: 'seed',
      },
    ];

    const grouped = groupHolidaysByDate(sample);
    expect(grouped.get('2026-04-14')).toHaveLength(2);
  });
});
