import type { HolidayCategory, HolidayRecord } from '../types';

export const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MONTHS_KN = [
  'ಜನವರಿ',
  'ಫೆಬ್ರವರಿ',
  'ಮಾರ್ಚ್',
  'ಏಪ್ರಿಲ್',
  'ಮೇ',
  'ಜೂನ್',
  'ಜುಲೈ',
  'ಆಗಸ್ಟ್',
  'ಸೆಪ್ಟೆಂಬರ್',
  'ಅಕ್ಟೋಬರ್',
  'ನವೆಂಬರ್',
  'ಡಿಸೆಂಬರ್',
];

export const WEEKDAYS_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAYS_SHORT_KN = ['ಭಾನು', 'ಸೋಮ', 'ಮಂಗಳ', 'ಬುಧ', 'ಗುರು', 'ಶುಕ್ರ', 'ಶನಿ'];
export const WEEKDAYS_FULL_KN = [
  'ಭಾನುವಾರ',
  'ಸೋಮವಾರ',
  'ಮಂಗಳವಾರ',
  'ಬುಧವಾರ',
  'ಗುರುವಾರ',
  'ಶುಕ್ರವಾರ',
  'ಶನಿವಾರ',
];
export const WEEKDAYS_FULL_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

// Typical approximate Kannada Masa overlapping each Gregorian month
export const APPROX_MASA_BY_MONTH = [
  { kn: 'ಪುಷ್ಯ / ಮಾಘ', en: 'Pushya / Magha' },
  { kn: 'ಮಾಘ / ಫಾಲ್ಗುಣ', en: 'Magha / Phalguna' },
  { kn: 'ಫಾಲ್ಗುಣ / ಚೈತ್ರ', en: 'Phalguna / Chaitra' },
  { kn: 'ಚೈತ್ರ / ವೈಶಾಖ', en: 'Chaitra / Vaishakha' },
  { kn: 'ವೈಶಾಖ / ಜ್ಯೇಷ್ಠ', en: 'Vaishakha / Jyeshtha' },
  { kn: 'ಜ್ಯೇಷ್ಠ / ಆಷಾಢ', en: 'Jyeshtha / Ashadha' },
  { kn: 'ಆಷಾಢ / ಶ್ರಾವಣ', en: 'Ashadha / Shravana' },
  { kn: 'ಶ್ರಾವಣ / ಭಾದ್ರಪದ', en: 'Shravana / Bhadrapada' },
  { kn: 'ಭಾದ್ರಪದ / ಆಶ್ವಯುಜ', en: 'Bhadrapada / Ashvayuja' },
  { kn: 'ಆಶ್ವಯುಜ / ಕಾರ್ತಿಕ', en: 'Ashvayuja / Kartika' },
  { kn: 'ಕಾರ್ತಿಕ / ಮಾರ್ಗಶಿರ', en: 'Kartika / Margashira' },
  { kn: 'ಮಾರ್ಗಶಿರ / ಪುಷ್ಯ', en: 'Margashira / Pushya' },
];

export const CATEGORY_META: Record<
  HolidayCategory,
  {
    labelEn: string;
    labelKn: string;
    badgeBg: string;
    badgeText: string;
    dot: string;
    border: string;
    softBg: string;
  }
> = {
  national: {
    labelEn: 'National Holiday',
    labelKn: 'ರಾಷ್ಟ್ರೀಯ ರಜೆ',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-800',
    dot: 'bg-amber-500',
    border: 'border-amber-200',
    softBg: 'bg-amber-50/70',
  },
  state_govt: {
    labelEn: 'Karnataka Govt Holiday',
    labelKn: 'ಸರ್ಕಾರಿ ರಜೆ',
    badgeBg: 'bg-red-100',
    badgeText: 'text-red-800',
    dot: 'bg-red-600',
    border: 'border-red-200',
    softBg: 'bg-red-50/70',
  },
  regional: {
    labelEn: 'Regional Festival',
    labelKn: 'ಪ್ರಾದೇಶಿಕ ಹಬ್ಬ',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-800',
    dot: 'bg-emerald-600',
    border: 'border-emerald-200',
    softBg: 'bg-emerald-50/70',
  },
  restricted: {
    labelEn: 'Restricted / Optional',
    labelKn: 'ಐಚ್ಛಿಕ ರಜೆ',
    badgeBg: 'bg-indigo-100',
    badgeText: 'text-indigo-800',
    dot: 'bg-indigo-500',
    border: 'border-indigo-200',
    softBg: 'bg-indigo-50/70',
  },
};

export const NOTE_TAG_META = {
  personal: { labelKn: 'ವೈಯಕ್ತಿಕ', labelEn: 'Personal', color: 'bg-purple-100 text-purple-800' },
  pooja: { labelKn: 'ಪೂಜೆ / ವ್ರತ', labelEn: 'Pooja', color: 'bg-amber-100 text-amber-800' },
  birthday: { labelKn: 'ಹುಟ್ಟುಹಬ್ಬ', labelEn: 'Birthday', color: 'bg-pink-100 text-pink-800' },
  work: { labelKn: 'ಕೆಲಸ', labelEn: 'Work', color: 'bg-sky-100 text-sky-800' },
} as const;

export function toDateKey(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function getTodayKey(): string {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

export function isKarnatakaSecondOrFourthSaturday(year: number, monthIndex: number, day: number): boolean {
  const date = new Date(year, monthIndex, day);
  if (date.getDay() !== 6) return false;
  const occurrence = Math.ceil(day / 7);
  return occurrence === 2 || occurrence === 4;
}

export function getSamvatsara(year: number, monthIndex: number): { kn: string; en: string } {
  // Ugadi 2026 starts Parabhava (Mar 19, 2026); Ugadi 2027 starts Plavanga (Apr 7, 2027)
  if (year < 2026 || (year === 2026 && monthIndex < 2)) {
    return { kn: 'ವಿಶ್ವಾವಸು ಸಂವತ್ಸರ', en: 'Vishvavasu Samvatsara' };
  }
  if (year === 2026 || (year === 2027 && monthIndex < 3)) {
    return { kn: 'ಪರಭಾವ ಸಂವತ್ಸರ', en: 'Parabhava Samvatsara' };
  }
  return { kn: 'ಪ್ಲವಂಗ ಸಂವತ್ಸರ', en: 'Plavanga Samvatsara' };
}

export function buildIcsCalendar(holidays: HolidayRecord[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kannada Calendar//Karnataka Holidays//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Kannada Calendar (ಕನ್ನಡ ಕ್ಯಾಲೆಂಡರ್)',
  ];

  for (const h of holidays) {
    const start = h.date.replaceAll('-', '');
    const nextDate = parseDateKey(h.date);
    nextDate.setDate(nextDate.getDate() + 1);
    const end = toDateKey(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate()).replaceAll('-', '');

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${h.id}@kannadacalendar.local`);
    lines.push(`DTSTART;VALUE=DATE:${start}`);
    lines.push(`DTEND;VALUE=DATE:${end}`);
    lines.push(`SUMMARY:${h.nameKn} (${h.nameEn})`);
    lines.push(`DESCRIPTION:${(h.descriptionKn + ' | ' + h.descriptionEn).replace(/\n/g, ' ')}`);
    lines.push(`LOCATION:${h.region}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface LongWeekend {
  startDate: string;
  endDate: string;
  days: number;
  titleKn: string;
  titleEn: string;
  holidays: HolidayRecord[];
  tipEn: string;
  tipKn: string;
}

export function findLongWeekends(holidays: HolidayRecord[], year: number): LongWeekend[] {
  const offSet = new Map<string, { reason: string; holiday?: HolidayRecord }>();

  const daysInYear = new Date(year, 1, 29).getDate() === 29 ? 366 : 365;
  for (let i = 0; i < daysInYear; i++) {
    const dt = new Date(year, 0, 1 + i);
    const key = toDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
    if (dt.getDay() === 0) {
      offSet.set(key, { reason: 'Sunday' });
    } else if (isKarnatakaSecondOrFourthSaturday(dt.getFullYear(), dt.getMonth(), dt.getDate())) {
      offSet.set(key, { reason: '2nd/4th Sat' });
    }
  }

  for (const h of holidays) {
    if (h.year !== year) continue;
    if (h.category === 'national' || h.category === 'state_govt') {
      offSet.set(h.date, { reason: h.nameEn, holiday: h });
    }
  }

  const results: LongWeekend[] = [];
  let runStart: Date | null = null;
  let runDates: string[] = [];

  const flushRun = () => {
    if (runStart && runDates.length >= 3) {
      const hList = runDates
        .map((d) => offSet.get(d)?.holiday)
        .filter((x): x is HolidayRecord => Boolean(x));
      if (hList.length > 0) {
        const primary = hList[0];
        results.push({
          startDate: runDates[0],
          endDate: runDates[runDates.length - 1],
          days: runDates.length,
          titleKn: primary.nameKn,
          titleEn: primary.nameEn,
          holidays: hList,
          tipEn: `${runDates.length}-day break around ${primary.nameEn}!`,
          tipKn: `${primary.nameKn} ಸಂದರ್ಭದಲ್ಲಿ ${runDates.length} ದಿನಗಳ ದೀರ್ಘ ರಜೆ!`,
        });
      }
    }
    runStart = null;
    runDates = [];
  };

  for (let i = 0; i < daysInYear; i++) {
    const dt = new Date(year, 0, 1 + i);
    const key = toDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
    if (offSet.has(key)) {
      if (!runStart) runStart = dt;
      runDates.push(key);
    } else {
      flushRun();
    }
  }
  flushRun();

  return results;
}
