export type RashiId =
  | 'mesha'
  | 'vrishabha'
  | 'mithuna'
  | 'karka'
  | 'simha'
  | 'kanya'
  | 'tula'
  | 'vrishchika'
  | 'dhanu'
  | 'makara'
  | 'kumbha'
  | 'meena';

export interface RashiMeta {
  id: RashiId;
  symbol: string;
  nameKn: string;
  nameEn: string;
  lordKn: string;
  colorsKn: string[];
  colorsEn: string[];
  luckyNumbers: number[];
}

export interface DailyRashiReading {
  date: string;
  rashiId: RashiId;
  messageKn: string;
  messageEn: string;
  luckyColorKn: string;
  luckyColorEn: string;
  luckyNumber: number;
  score: number; // 3..5 stars
}

export const RASHIS: RashiMeta[] = [
  { id: 'mesha', symbol: '♈', nameKn: 'ಮೇಷ', nameEn: 'Aries', lordKn: 'ಮಂಗಳ', colorsKn: ['ಕೆಂಪು', 'ಕಿತ್ತಳೆ'], colorsEn: ['Red', 'Orange'], luckyNumbers: [9, 1, 8] },
  { id: 'vrishabha', symbol: '♉', nameKn: 'ವೃಷಭ', nameEn: 'Taurus', lordKn: 'ಶುಕ್ರ', colorsKn: ['ಬಿಳಿ', 'ಹಸಿರು'], colorsEn: ['White', 'Green'], luckyNumbers: [6, 2, 7] },
  { id: 'mithuna', symbol: '♊', nameKn: 'ಮಿಥುನ', nameEn: 'Gemini', lordKn: 'ಬುಧ', colorsKn: ['ಹಸಿರು', 'ಹಳದಿ'], colorsEn: ['Green', 'Yellow'], luckyNumbers: [5, 3, 9] },
  { id: 'karka', symbol: '♋', nameKn: 'ಕಟಕ', nameEn: 'Cancer', lordKn: 'ಚಂದ್ರ', colorsKn: ['ಬಿಳಿ', 'ಕೆನೆ'], colorsEn: ['White', 'Cream'], luckyNumbers: [2, 7, 4] },
  { id: 'simha', symbol: '♌', nameKn: 'ಸಿಂಹ', nameEn: 'Leo', lordKn: 'ಸೂರ್ಯ', colorsKn: ['ಬಂಗಾರ', 'ಕಿತ್ತಳೆ'], colorsEn: ['Gold', 'Orange'], luckyNumbers: [1, 5, 9] },
  { id: 'kanya', symbol: '♍', nameKn: 'ಕನ್ಯಾ', nameEn: 'Virgo', lordKn: 'ಬುಧ', colorsKn: ['ಹಸಿರು', 'ನೀಲಿ'], colorsEn: ['Green', 'Blue'], luckyNumbers: [5, 6, 3] },
  { id: 'tula', symbol: '♎', nameKn: 'ತುಲಾ', nameEn: 'Libra', lordKn: 'ಶುಕ್ರ', colorsKn: ['ಗುಲಾಬಿ', 'ಬಿಳಿ'], colorsEn: ['Pink', 'White'], luckyNumbers: [6, 7, 2] },
  { id: 'vrishchika', symbol: '♏', nameKn: 'ವೃಶ್ಚಿಕ', nameEn: 'Scorpio', lordKn: 'ಮಂಗಳ', colorsKn: ['ಕೆಂಪು', 'ಕಂದು'], colorsEn: ['Red', 'Maroon'], luckyNumbers: [9, 4, 8] },
  { id: 'dhanu', symbol: '♐', nameKn: 'ಧನು', nameEn: 'Sagittarius', lordKn: 'ಗುರು', colorsKn: ['ಹಳದಿ', 'ಕೇಸರಿ'], colorsEn: ['Yellow', 'Saffron'], luckyNumbers: [3, 9, 1] },
  { id: 'makara', symbol: '♑', nameKn: 'ಮಕರ', nameEn: 'Capricorn', lordKn: 'ಶನಿ', colorsKn: ['ನೀಲಿ', 'ಕಪ್ಪು'], colorsEn: ['Blue', 'Grey'], luckyNumbers: [8, 4, 6] },
  { id: 'kumbha', symbol: '♒', nameKn: 'ಕುಂಭ', nameEn: 'Aquarius', lordKn: 'ಶನಿ', colorsKn: ['ಆಕಾಶ ನೀಲಿ', 'ನೇರಳೆ'], colorsEn: ['Sky Blue', 'Purple'], luckyNumbers: [8, 7, 3] },
  { id: 'meena', symbol: '♓', nameKn: 'ಮೀನ', nameEn: 'Pisces', lordKn: 'ಗುರು', colorsKn: ['ಹಳದಿ', 'ಬಂಗಾರ'], colorsEn: ['Yellow', 'Gold'], luckyNumbers: [3, 2, 7] },
];

const MESSAGES_KN = [
  'ಕೆಲಸದ ಸ್ಥಳದಲ್ಲಿ ನಿಮ್ಮ ಶ್ರಮಕ್ಕೆ ಮೆಚ್ಚುಗೆ ಸಿಗಲಿದೆ. ಕುಟುಂಬದೊಂದಿಗೆ ಸಂತೋಷದ ಸಮಯ ಕಳೆಯಿರಿ.',
  'ಹಣಕಾಸಿನ ವಿಷಯಗಳಲ್ಲಿ ಇಂದು ಶುಭ ದಿನ. ಅನಗತ್ಯ ಖರ್ಚುಗಳನ್ನು ನಿಯಂತ್ರಿಸಿದರೆ ಉತ್ತಮ ಲಾಭ.',
  'ಹೊಸ ಯೋಜನೆಗಳನ್ನು ಆರಂಭಿಸಲು ಅನುಕೂಲಕರ ದಿನ. ಹಿರಿಯರ ಆಶೀರ್ವಾದ ನಿಮ್ಮೊಂದಿಗಿರಲಿದೆ.',
  'ಆರೋಗ್ಯದ ಕಡೆ ಸ್ವಲ್ಪ ಗಮನ ನೀಡಿ. ಧ್ಯಾನ ಮತ್ತು ಶಾಂತ ಮನಸ್ಸು ನಿಮಗೆ ಶಕ್ತಿ ನೀಡುತ್ತದೆ.',
  'ಸ್ನೇಹಿತರಿಂದ ಶುಭ ಸುದ್ದಿ ಬರುವ ಸಾಧ್ಯತೆ ಇದೆ. ಮಾತುಕತೆಯಲ್ಲಿ ಸಂಯಮ ವಹಿಸಿ.',
  'ವ್ಯಾಪಾರ ಮತ್ತು ಉದ್ಯೋಗದಲ್ಲಿ ಪ್ರಗತಿಯ ಲಕ್ಷಣಗಳಿವೆ. ಧೈರ್ಯವಾಗಿ ಮುಂದುವರಿಯಿರಿ.',
  'ಕುಟುಂಬದಲ್ಲಿ ಶುಭ ಕಾರ್ಯಗಳ ಬಗ್ಗೆ ಚರ್ಚೆ ನಡೆಯಲಿದೆ. ಮನಸ್ಸಿಗೆ ನೆಮ್ಮದಿ ದೊರೆಯುತ್ತದೆ.',
  'ಪ್ರಯಾಣ ಯೋಗವಿದೆ, ಎಚ್ಚರಿಕೆಯಿಂದಿರಿ. ದೇವರ ದರ್ಶನದಿಂದ ಆತ್ಮವಿಶ್ವಾಸ ಹೆಚ್ಚುತ್ತದೆ.',
  'ಬಾಕಿ ಇದ್ದ ಕೆಲಸಗಳು ಇಂದು ಪೂರ್ಣಗೊಳ್ಳಲಿವೆ. ನಿಮ್ಮ ನಿರ್ಧಾರಗಳು ಸರಿಯಾದ ದಿಕ್ಕಿನಲ್ಲಿರುತ್ತವೆ.',
  'ವಿದ್ಯಾರ್ಥಿಗಳು ಮತ್ತು ಯುವಕರಿಗೆ ಉತ್ತಮ ದಿನ. ಏಕಾಗ್ರತೆಯಿಂದ ಯಶಸ್ಸು ಖಚಿತ.',
  'ಪ್ರೀತಿಪಾತ್ರರೊಂದಿಗೆ ಉತ್ತಮ ಬಾಂಧವ್ಯ ವೃದ್ಧಿಸುತ್ತದೆ. ಸಣ್ಣ ಉಡುಗೊರೆ ಸಂತೋಷ ತರಲಿದೆ.',
  'ಆಧ್ಯಾತ್ಮಿಕ ಚಿಂತನೆಯಲ್ಲಿ ಮನಸ್ಸು ನೆಲೆಸಲಿದೆ. ದಾನ ಧರ್ಮಗಳಿಂದ ಮನಃಶಾಂತಿ ಸಿಗುತ್ತದೆ.',
];

const MESSAGES_EN = [
  'Your hard work at the workplace will be appreciated. Spend joyful time with family.',
  'A favorable day for finances. Controlling unnecessary spending will bring good gains.',
  'Auspicious day to start new plans. Blessings of elders will support your steps.',
  'Pay gentle attention to health. Calmness and prayer will restore your energy.',
  'Good news from a friend is likely. Keep patience and warmth in conversations.',
  'Signs of progress appear in business and career. Move ahead with confidence.',
  'Positive family discussions bring peace of mind and renewed motivation.',
  'Travel is possible — stay mindful. Visiting a temple will boost your confidence.',
  'Pending tasks will wrap up today. Your decisions are moving in the right direction.',
  'A productive day for students and learners. Focused effort brings sure success.',
  'Bonds with loved ones grow warmer today. A small kind gesture brings big smiles.',
  'A peaceful day for reflection and gratitude. Helping others brings inner harmony.',
];

const SAVED_RASHI_KEY = 'kannada_cal_user_rashi';
const RASHI_CACHE_KEY = 'kannada_cal_daily_rashi_cache';
const REMOTE_RASHI_URL =
  'https://dharanendrapy.github.io/kannada-calendar/data/rashi-daily.json';

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 33 + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function getSavedRashi(): RashiId | null {
  try {
    const val = localStorage.getItem(SAVED_RASHI_KEY);
    if (val && RASHIS.some((r) => r.id === val)) return val as RashiId;
    return null;
  } catch {
    return null;
  }
}

export function saveUserRashi(id: RashiId): void {
  try {
    localStorage.setItem(SAVED_RASHI_KEY, id);
  } catch {
    // Ignore
  }
}

export function getRashiMeta(id: RashiId): RashiMeta {
  return RASHIS.find((r) => r.id === id) || RASHIS[0];
}

// Instant offline deterministic reading (always available even with zero internet)
export function getOfflineRashiReading(rashiId: RashiId, dateKey: string): DailyRashiReading {
  const meta = getRashiMeta(rashiId);
  const seed = hashStr(`${dateKey}_${rashiId}`);
  const msgIdx = seed % MESSAGES_KN.length;
  const colorIdx = seed % meta.colorsKn.length;
  const numIdx = (seed >> 2) % meta.luckyNumbers.length;
  const score = 3 + (seed % 3); // 3, 4, or 5

  return {
    date: dateKey,
    rashiId,
    messageKn: MESSAGES_KN[msgIdx],
    messageEn: MESSAGES_EN[msgIdx],
    luckyColorKn: meta.colorsKn[colorIdx],
    luckyColorEn: meta.colorsEn[colorIdx],
    luckyNumber: meta.luckyNumbers[numIdx],
    score,
  };
}

// Once-a-day silent fetch from GitHub Pages with offline cache fallback
export async function loadTodayRashiMap(
  dateKey: string
): Promise<Partial<Record<RashiId, DailyRashiReading>>> {
  try {
    const cachedRaw = localStorage.getItem(RASHI_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw) as {
        date: string;
        readings: Partial<Record<RashiId, DailyRashiReading>>;
      };
      if (cached.date === dateKey && cached.readings) {
        return cached.readings;
      }
    }
  } catch {
    // Continue to fetch
  }

  try {
    const res = await fetch(`${REMOTE_RASHI_URL}?d=${dateKey}`, { cache: 'no-cache' });
    if (res.ok) {
      const data = (await res.json()) as {
        date: string;
        readings: Partial<Record<RashiId, DailyRashiReading>>;
      };
      if (data?.readings) {
        try {
          localStorage.setItem(RASHI_CACHE_KEY, JSON.stringify(data));
        } catch {
          // Ignore quota
        }
        return data.readings;
      }
    }
  } catch {
    // Silent offline fallback
  }

  const fallback: Partial<Record<RashiId, DailyRashiReading>> = {};
  for (const r of RASHIS) {
    fallback[r.id] = getOfflineRashiReading(r.id, dateKey);
  }
  return fallback;
}
