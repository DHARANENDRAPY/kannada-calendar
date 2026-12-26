export type LunarMarker = 'amavasye' | 'hunnime' | 'ekadashi' | 'sankashta' | null;

export interface DailyPanchanga {
  rahuKala: string;
  yamaganda: string;
  gulikaKala: string;
  abhijit: string;
  sunrise: string;
  sunset: string;
  tithiKn: string;
  tithiEn: string;
  pakshaKn: string;
  pakshaEn: string;
  lunarMarker: LunarMarker;
  lunarLabelKn: string;
  lunarLabelEn: string;
}

// Standard Karnataka weekday timings (based on ~6:30 AM sunrise)
const WEEKDAY_TIMINGS = [
  // Sunday
  {
    rahuKala: '04:30 PM – 06:00 PM',
    yamaganda: '12:00 PM – 01:30 PM',
    gulikaKala: '03:00 PM – 04:30 PM',
    abhijit: '11:58 AM – 12:46 PM',
  },
  // Monday
  {
    rahuKala: '07:30 AM – 09:00 AM',
    yamaganda: '10:30 AM – 12:00 PM',
    gulikaKala: '01:30 PM – 03:00 PM',
    abhijit: '11:58 AM – 12:46 PM',
  },
  // Tuesday
  {
    rahuKala: '03:00 PM – 04:30 PM',
    yamaganda: '09:00 AM – 10:30 AM',
    gulikaKala: '12:00 PM – 01:30 PM',
    abhijit: '11:58 AM – 12:46 PM',
  },
  // Wednesday
  {
    rahuKala: '12:00 PM – 01:30 PM',
    yamaganda: '07:30 AM – 09:00 AM',
    gulikaKala: '10:30 AM – 12:00 PM',
    abhijit: '11:58 AM – 12:46 PM',
  },
  // Thursday
  {
    rahuKala: '01:30 PM – 03:00 PM',
    yamaganda: '06:00 AM – 07:30 AM',
    gulikaKala: '09:00 AM – 10:30 AM',
    abhijit: '11:58 AM – 12:46 PM',
  },
  // Friday
  {
    rahuKala: '10:30 AM – 12:00 PM',
    yamaganda: '03:00 PM – 04:30 PM',
    gulikaKala: '07:30 AM – 09:00 AM',
    abhijit: '11:58 AM – 12:46 PM',
  },
  // Saturday
  {
    rahuKala: '09:00 AM – 10:30 AM',
    yamaganda: '01:30 PM – 03:00 PM',
    gulikaKala: '06:00 AM – 07:30 AM',
    abhijit: '11:58 AM – 12:46 PM',
  },
];

// Approximate Bengaluru/Karnataka seasonal sunrise & sunset by month index (0-11)
const SUN_TIMES_BY_MONTH = [
  { sunrise: '06:44 AM', sunset: '06:11 PM' }, // Jan
  { sunrise: '06:39 AM', sunset: '06:24 PM' }, // Feb
  { sunrise: '06:24 AM', sunset: '06:30 PM' }, // Mar
  { sunrise: '06:05 AM', sunset: '06:32 PM' }, // Apr
  { sunrise: '05:54 AM', sunset: '06:38 PM' }, // May
  { sunrise: '05:54 AM', sunset: '06:47 PM' }, // Jun
  { sunrise: '06:01 AM', sunset: '06:49 PM' }, // Jul
  { sunrise: '06:06 AM', sunset: '06:39 PM' }, // Aug
  { sunrise: '06:08 AM', sunset: '06:19 PM' }, // Sep
  { sunrise: '06:11 AM', sunset: '05:59 PM' }, // Oct
  { sunrise: '06:19 AM', sunset: '05:51 PM' }, // Nov
  { sunrise: '06:34 AM', sunset: '05:57 PM' }, // Dec
];

const TITHI_NAMES_KN = [
  'ಪಾಡ್ಯ',
  'ಬಿದಿಗೆ',
  'ತದಿಗೆ',
  'ಚತುರ್ಥಿ',
  'ಪಂಚಮಿ',
  'ಷಷ್ಠಿ',
  'ಸಪ್ತಮಿ',
  'ಅಷ್ಟಮಿ',
  'ನವಮಿ',
  'ದಶಮಿ',
  'ಏಕಾದಶಿ',
  'ದ್ವಾದಶಿ',
  'ತ್ರಯೋದಶಿ',
  'ಚತುರ್ದಶಿ',
  'ಹುಣ್ಣಿಮೆ',
  'ಪಾಡ್ಯ',
  'ಬಿದಿಗೆ',
  'ತದಿಗೆ',
  'ಚತುರ್ಥಿ',
  'ಪಂಚಮಿ',
  'ಷಷ್ಠಿ',
  'ಸಪ್ತಮಿ',
  'ಅಷ್ಟಮಿ',
  'ನವಮಿ',
  'ದಶಮಿ',
  'ಏಕಾದಶಿ',
  'ದ್ವಾದಶಿ',
  'ತ್ರಯೋದಶಿ',
  'ಚತುರ್ದಶಿ',
  'ಅಮಾವಾಸ್ಯೆ',
];

const TITHI_NAMES_EN = [
  'Padya',
  'Bidige',
  'Tadige',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dwadashi',
  'Trayodashi',
  'Chaturdashi',
  'Hunnime (Full Moon)',
  'Padya',
  'Bidige',
  'Tadige',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dwadashi',
  'Trayodashi',
  'Chaturdashi',
  'Amavasye (New Moon)',
];

// Mean synodic month calculation anchored to known New Moon (2000-01-06 18:14 UTC)
const SYNODIC_MONTH = 29.530588853;
const REF_NEW_MOON_UTC = Date.UTC(2000, 0, 6, 18, 14, 0);

function getLunarDayIndex(date: Date): number {
  // Sample at 06:30 IST (01:00 UTC) for traditional sunrise Tithi approximation
  const sampleUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 1, 0, 0);
  const daysSince = (sampleUtc - REF_NEW_MOON_UTC) / 86_400_000;
  const age = ((daysSince % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  // Returns 0..29 (0 = Padya after New Moon, 14 = Hunnime, 29 = Amavasye)
  return Math.min(29, Math.max(0, Math.floor((age / SYNODIC_MONTH) * 30)));
}

export function getDailyPanchanga(date: Date): DailyPanchanga {
  const weekday = date.getDay();
  const month = date.getMonth();
  const timings = WEEKDAY_TIMINGS[weekday];
  const sun = SUN_TIMES_BY_MONTH[month];
  const idx = getLunarDayIndex(date);

  const isShukla = idx <= 14;
  let lunarMarker: LunarMarker = null;
  let lunarLabelKn = '';
  let lunarLabelEn = '';

  if (idx === 29) {
    lunarMarker = 'amavasye';
    lunarLabelKn = 'ಅಮಾವಾಸ್ಯೆ';
    lunarLabelEn = 'Amavasye';
  } else if (idx === 14) {
    lunarMarker = 'hunnime';
    lunarLabelKn = 'ಹುಣ್ಣಿಮೆ';
    lunarLabelEn = 'Hunnime';
  } else if (idx === 10 || idx === 25) {
    lunarMarker = 'ekadashi';
    lunarLabelKn = 'ಏಕಾದಶಿ';
    lunarLabelEn = 'Ekadashi';
  } else if (idx === 18) {
    lunarMarker = 'sankashta';
    lunarLabelKn = 'ಸಂಕಷ್ಟ ಚತುರ್ಥಿ';
    lunarLabelEn = 'Sankashta Chaturthi';
  }

  return {
    ...timings,
    ...sun,
    tithiKn: TITHI_NAMES_KN[idx],
    tithiEn: TITHI_NAMES_EN[idx],
    pakshaKn: isShukla ? 'ಶುಕ್ಲ ಪಕ್ಷ' : 'ಕೃಷ್ಣ ಪಕ್ಷ',
    pakshaEn: isShukla ? 'Shukla Paksha' : 'Krishna Paksha',
    lunarMarker,
    lunarLabelKn,
    lunarLabelEn,
  };
}
