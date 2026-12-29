// Astronomical Panchanga engine using Jean Meeus ("Astronomical Algorithms")
// apparent geocentric solar & lunar ecliptic longitudes + NOAA solar sunrise/sunset.
// Pure TypeScript, zero paid APIs, 100% offline-capable.

export type LunarMarker = 'amavasye' | 'hunnime' | 'ekadashi' | 'sankashta' | null;

export interface KarnatakaLocation {
  id: string;
  nameEn: string;
  nameKn: string;
  lat: number;
  lon: number;
  tzOffsetMinutes: number; // IST = +330
}

export const KARNATAKA_LOCATIONS: KarnatakaLocation[] = [
  { id: 'bengaluru', nameEn: 'Bengaluru', nameKn: 'ಬೆಂಗಳೂರು', lat: 12.9716, lon: 77.5946, tzOffsetMinutes: 330 },
  { id: 'mysuru', nameEn: 'Mysuru', nameKn: 'ಮೈಸೂರು', lat: 12.2958, lon: 76.6394, tzOffsetMinutes: 330 },
  { id: 'mangaluru', nameEn: 'Mangaluru', nameKn: 'ಮಂಗಳೂರು', lat: 12.9141, lon: 74.8560, tzOffsetMinutes: 330 },
  { id: 'udupi', nameEn: 'Udupi', nameKn: 'ಉಡುಪಿ', lat: 13.3409, lon: 74.7421, tzOffsetMinutes: 330 },
  { id: 'hubballi', nameEn: 'Hubballi-Dharwad', nameKn: 'ಹುಬ್ಬಳ್ಳಿ-ಧಾರವಾಡ', lat: 15.3647, lon: 75.1240, tzOffsetMinutes: 330 },
  { id: 'belagavi', nameEn: 'Belagavi', nameKn: 'ಬೆಳಗಾವಿ', lat: 15.8497, lon: 74.4977, tzOffsetMinutes: 330 },
  { id: 'shivamogga', nameEn: 'Shivamogga', nameKn: 'ಶಿವಮೊಗ್ಗ', lat: 13.9299, lon: 75.5681, tzOffsetMinutes: 330 },
  { id: 'kalaburagi', nameEn: 'Kalaburagi', nameKn: 'ಕಲಬುರಗಿ', lat: 17.3297, lon: 76.8343, tzOffsetMinutes: 330 },
];

const LOCATION_PREF_KEY = 'kannada_cal_location_id';

export function getSavedLocation(): KarnatakaLocation {
  try {
    const id = localStorage.getItem(LOCATION_PREF_KEY);
    if (id) {
      const found = KARNATAKA_LOCATIONS.find((l) => l.id === id);
      if (found) return found;
    }
  } catch {
    // Fallback to Bengaluru
  }
  return KARNATAKA_LOCATIONS[0];
}

export function saveLocation(id: string): KarnatakaLocation {
  const found = KARNATAKA_LOCATIONS.find((l) => l.id === id) || KARNATAKA_LOCATIONS[0];
  try {
    localStorage.setItem(LOCATION_PREF_KEY, found.id);
  } catch {
    // Ignore storage error
  }
  return found;
}

export interface DailyPanchanga {
  locationNameEn: string;
  locationNameKn: string;
  rahuKala: string;
  yamaganda: string;
  gulikaKala: string;
  abhijit: string;
  sunrise: string;
  sunset: string;
  tithiNumber: number; // 1..30
  tithiKn: string;
  tithiEn: string;
  tithiStartTime: string | null;
  tithiEndTime: string | null;
  pakshaKn: string;
  pakshaEn: string;
  nakshatraKn: string;
  nakshatraEn: string;
  yogaKn: string;
  yogaEn: string;
  karanaKn: string;
  karanaEn: string;
  lunarMarker: LunarMarker;
  lunarLabelKn: string;
  lunarLabelEn: string;
  sunMoonAngleDeg: number;
  accuracyNote: string;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function normalize360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function toJulianDay(utcMs: number): number {
  return utcMs / 86_400_000 + 2440587.5;
}

// Apparent geocentric ecliptic longitude of the Sun (Jean Meeus Ch. 25, ~0.01° accuracy)
export function getSunLongitude(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  const L0 = normalize360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M = normalize360(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
  const Mr = M * DEG2RAD;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * Mr) +
    0.000289 * Math.sin(3 * Mr);
  const trueLon = L0 + C;
  const omega = 125.04 - 1934.136 * T;
  const apparentLon = trueLon - 0.00569 - 0.00478 * Math.sin(omega * DEG2RAD);
  return normalize360(apparentLon);
}

// Apparent geocentric ecliptic longitude of the Moon (Jean Meeus Ch. 47 major terms, ~0.05° accuracy)
export function getMoonLongitude(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  const Lp = normalize360(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T);
  const D = normalize360(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T);
  const M = normalize360(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T);
  const Mp = normalize360(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T);
  const F = normalize360(93.272095 + 483202.0175233 * T - 0.0036539 * T * T);

  const Dr = D * DEG2RAD;
  const Mr = M * DEG2RAD;
  const Mpr = Mp * DEG2RAD;
  const Fr = F * DEG2RAD;

  const lonCorr =
    6.288774 * Math.sin(Mpr) +
    1.274027 * Math.sin(2 * Dr - Mpr) +
    0.658314 * Math.sin(2 * Dr) +
    0.213618 * Math.sin(2 * Mpr) -
    0.185116 * Math.sin(Mr) -
    0.114332 * Math.sin(2 * Fr) +
    0.058793 * Math.sin(2 * Dr - 2 * Mpr) +
    0.057066 * Math.sin(2 * Dr - Mr - Mpr) +
    0.053322 * Math.sin(2 * Dr + Mpr) +
    0.045758 * Math.sin(2 * Dr - Mr) -
    0.040923 * Math.sin(Mr - Mpr) -
    0.03472 * Math.sin(Dr) -
    0.030383 * Math.sin(Mr + Mpr) +
    0.015327 * Math.sin(2 * Dr - 2 * Fr) -
    0.012528 * Math.sin(Mpr + 2 * Fr) +
    0.01098 * Math.sin(Mpr - 2 * Fr) +
    0.010675 * Math.sin(4 * Dr - Mpr) +
    0.010034 * Math.sin(3 * Mpr) +
    0.008548 * Math.sin(4 * Dr - 2 * Mpr) -
    0.007888 * Math.sin(2 * Dr + Mr - Mpr) -
    0.006766 * Math.sin(2 * Dr + Mr) -
    0.005163 * Math.sin(Dr - Mpr);

  return normalize360(Lp + lonCorr);
}

// Lahiri Ayanamsa approximation for sidereal Nakshatra & Yoga (~0.02° accuracy around 2000–2050)
export function getLahiriAyanamsa(jd: number): number {
  const yearsSince2000 = (jd - 2451545.0) / 365.25;
  return 23.856 + 0.0139697 * yearsSince2000;
}

export function getTithiNumber(utcMs: number): { tithi: number; angle: number } {
  const jd = toJulianDay(utcMs);
  const angle = normalize360(getMoonLongitude(jd) - getSunLongitude(jd));
  const tithi = Math.floor(angle / 12) + 1; // 1..30
  return { tithi, angle };
}

// NOAA solar sunrise/sunset in minutes from local midnight
export function computeSunriseSunsetMinutes(
  year: number,
  monthIndex: number,
  day: number,
  location: KarnatakaLocation
): { sunriseMin: number; sunsetMin: number } {
  const jd = toJulianDay(Date.UTC(year, monthIndex, day, 12, 0, 0));
  const n = jd - 2451545.0 + 0.0008;
  const jStar = n - location.lon / 360;
  const M = normalize360(357.5291 + 0.98560028 * jStar) * DEG2RAD;
  const C =
    1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M);
  const lambda = normalize360(M * RAD2DEG + C + 180 + 102.9372) * DEG2RAD;
  const jTransit =
    2451545.0 + jStar + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * lambda);
  const sinDecl = Math.sin(lambda) * Math.sin(23.4397 * DEG2RAD);
  const cosDecl = Math.cos(Math.asin(sinDecl));
  const latR = location.lat * DEG2RAD;
  const cosOmega =
    (Math.sin(-0.833 * DEG2RAD) - Math.sin(latR) * sinDecl) /
    (Math.cos(latR) * cosDecl);
  const clamped = Math.max(-1, Math.min(1, cosOmega));
  const omegaDeg = Math.acos(clamped) * RAD2DEG;
  const jRise = jTransit - omegaDeg / 360;
  const jSet = jTransit + omegaDeg / 360;

  const toLocalMin = (julian: number) => {
    const utcMs = (julian - 2440587.5) * 86_400_000;
    const dayStartUtc = Date.UTC(year, monthIndex, day, 0, 0, 0);
    return (utcMs - dayStartUtc) / 60_000 + location.tzOffsetMinutes;
  };

  return {
    sunriseMin: Math.round(toLocalMin(jRise)),
    sunsetMin: Math.round(toLocalMin(jSet)),
  };
}

export function formatMinutes12h(totalMin: number): string {
  const norm = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h24 = Math.floor(norm / 60);
  const m = norm % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

function formatTimeRange(startMin: number, endMin: number): string {
  return `${formatMinutes12h(startMin)} – ${formatMinutes12h(endMin)}`;
}

// Traditional 8-part weekday segment index (0..7) for Rahu, Yamaganda & Gulika
const RAHU_SEGMENT = [7, 1, 6, 4, 5, 3, 2]; // Sun..Sat
const YAMA_SEGMENT = [4, 3, 2, 1, 0, 6, 5];
const GULIKA_SEGMENT = [6, 5, 4, 3, 2, 1, 0];

const TITHI_NAMES_KN = [
  'ಪಾಡ್ಯ', 'ಬಿದಿಗೆ', 'ತದಿಗೆ', 'ಚತುರ್ಥಿ', 'ಪಂಚಮಿ',
  'ಷಷ್ಠಿ', 'ಸಪ್ತಮಿ', 'ಅಷ್ಟಮಿ', 'ನವಮಿ', 'ದಶಮಿ',
  'ಏಕಾದಶಿ', 'ದ್ವಾದಶಿ', 'ತ್ರಯೋದಶಿ', 'ಚತುರ್ದಶಿ', 'ಹುಣ್ಣಿಮೆ',
  'ಪಾಡ್ಯ', 'ಬಿದಿಗೆ', 'ತದಿಗೆ', 'ಚತುರ್ಥಿ', 'ಪಂಚಮಿ',
  'ಷಷ್ಠಿ', 'ಸಪ್ತಮಿ', 'ಅಷ್ಟಮಿ', 'ನವಮಿ', 'ದಶಮಿ',
  'ಏಕಾದಶಿ', 'ದ್ವಾದಶಿ', 'ತ್ರಯೋದಶಿ', 'ಚತುರ್ದಶಿ', 'ಅಮಾವಾಸ್ಯೆ',
];

const TITHI_NAMES_EN = [
  'Padya', 'Bidige', 'Tadige', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Hunnime (Full Moon)',
  'Padya', 'Bidige', 'Tadige', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Amavasye (New Moon)',
];

const NAKSHATRAS_KN = [
  'ಅಶ್ವಿನಿ', 'ಭರಣಿ', 'ಕೃತ್ತಿಕ', 'ರೋಹಿಣಿ', 'ಮೃಗಶಿರ', 'ಆರ್ದ್ರ', 'ಪುನರ್ವಸು', 'ಪುಷ್ಯ', 'ಆಶ್ಲೇಷ',
  'ಮಘ', 'ಪೂರ್ವ ಫಲ್ಗುಣಿ', 'ಉತ್ತರ ಫಲ್ಗುಣಿ', 'ಹಸ್ತ', 'ಚಿತ್ತ', 'ಸ್ವಾತಿ', 'ವಿಶಾಖ', 'ಅನುರಾಧ', 'ಜ್ಯೇಷ್ಠ',
  'ಮೂಲ', 'ಪೂರ್ವಾಷಾಢ', 'ಉತ್ತರಾಷಾಢ', 'ಶ್ರವಣ', 'ಧನಿಷ್ಠ', 'ಶತಭಿಷ', 'ಪೂರ್ವಾಭಾದ್ರ', 'ಉತ್ತರಾಭಾದ್ರ', 'ರೇವತಿ',
];

const NAKSHATRAS_EN = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
  'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishtha', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

const YOGAS_KN = [
  'ವಿಷ್ಕಂಭ', 'ಪ್ರೀತಿ', 'ಆಯುಷ್ಮಾನ್', 'ಸೌಭಾಗ್ಯ', 'ಶೋಭನ', 'ಅತಿಗಂಡ', 'ಸುಕರ್ಮ', 'ಧೃತಿ', 'ಶೂಲ',
  'ಗಂಡ', 'ವೃದ್ಧಿ', 'ಧ್ರುವ', 'ವ್ಯಾಘಾತ', 'ಹರ್ಷಣ', 'ವಜ್ರ', 'ಸಿದ್ಧಿ', 'ವ್ಯತೀಪಾತ', 'ವರೀಯಾನ್',
  'ಪರಿಘ', 'ಶಿವ', 'ಸಿದ್ಧ', 'ಸಾಧ್ಯ', 'ಶುಭ', 'ಶುಕ್ಲ', 'ಬ್ರಹ್ಮ', 'ಇಂದ್ರ', 'ವೈಧೃತಿ',
];

const YOGAS_EN = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula',
  'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyan',
  'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti',
];

const KARANA_CYCLE_KN = ['ಬವ', 'ಬಾಲವ', 'ಕೌಲವ', 'ತೈತಿಲ', 'ಗರಜ', 'ವಣಿಜ', 'ಭದ್ರ'];
const KARANA_CYCLE_EN = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Garaja', 'Vanija', 'Vishti (Bhadra)'];

function getKaranaName(halfTithiIndex: number): { kn: string; en: string } {
  // 0..59 half-tithi index (6 degrees each)
  if (halfTithiIndex === 0) return { kn: 'ಕಿಂಸ್ತುಘ್ನ', en: 'Kimstughna' };
  if (halfTithiIndex === 57) return { kn: 'ಶಕುನಿ', en: 'Shakuni' };
  if (halfTithiIndex === 58) return { kn: 'ಚತುಷ್ಪಾದ', en: 'Chatushpada' };
  if (halfTithiIndex === 59) return { kn: 'ನಾಗ', en: 'Naga' };
  const idx = (halfTithiIndex - 1) % 7;
  return { kn: KARANA_CYCLE_KN[idx], en: KARANA_CYCLE_EN[idx] };
}

// Find approximate Tithi start time within previous 30 hours using bisection
function findTithiStartTime(
  startUtcMs: number,
  targetTithi: number,
  tzOffsetMinutes: number
): string | null {
  const stepMs = 30 * 60_000;
  let hi = startUtcMs;
  let lo = -1;

  for (let i = 1; i <= 60; i++) {
    const t = startUtcMs - i * stepMs;
    if (getTithiNumber(t).tithi !== targetTithi) {
      lo = t;
      hi = t + stepMs;
      break;
    }
  }
  if (lo === -1) return null;

  for (let iter = 0; iter < 10; iter++) {
    const mid = (lo + hi) / 2;
    if (getTithiNumber(mid).tithi === targetTithi) hi = mid;
    else lo = mid;
  }

  const startLocalDt = new Date(startUtcMs + tzOffsetMinutes * 60_000);
  const foundLocalDt = new Date(hi + tzOffsetMinutes * 60_000);
  const mins = foundLocalDt.getUTCHours() * 60 + foundLocalDt.getUTCMinutes();
  const formatted = formatMinutes12h(mins);
  const sameDay =
    foundLocalDt.getUTCFullYear() === startLocalDt.getUTCFullYear() &&
    foundLocalDt.getUTCMonth() === startLocalDt.getUTCMonth() &&
    foundLocalDt.getUTCDate() === startLocalDt.getUTCDate();
  return sameDay ? formatted : `${formatted} (-1)`;
}

// Find approximate Tithi end time within next 30 hours using bisection
function findTithiEndTime(
  startUtcMs: number,
  targetTithi: number,
  tzOffsetMinutes: number
): string | null {
  const stepMs = 30 * 60_000;
  let lo = startUtcMs;
  let hi = -1;

  for (let i = 1; i <= 60; i++) {
    const t = startUtcMs + i * stepMs;
    if (getTithiNumber(t).tithi !== targetTithi) {
      hi = t;
      lo = t - stepMs;
      break;
    }
  }
  if (hi === -1) return null;

  for (let iter = 0; iter < 10; iter++) {
    const mid = (lo + hi) / 2;
    if (getTithiNumber(mid).tithi === targetTithi) lo = mid;
    else hi = mid;
  }

  const endLocalMs = hi + tzOffsetMinutes * 60_000;
  const endDt = new Date(endLocalMs);
  const startLocalDt = new Date(startUtcMs + tzOffsetMinutes * 60_000);
  const mins = endDt.getUTCHours() * 60 + endDt.getUTCMinutes();
  const formatted = formatMinutes12h(mins);
  const sameDay =
    endDt.getUTCFullYear() === startLocalDt.getUTCFullYear() &&
    endDt.getUTCMonth() === startLocalDt.getUTCMonth() &&
    endDt.getUTCDate() === startLocalDt.getUTCDate();
  return sameDay ? formatted : `${formatted} (+1)`;
}

export function getDailyPanchanga(
  date: Date,
  location: KarnatakaLocation = getSavedLocation()
): DailyPanchanga {
  const year = date.getFullYear();
  const monthIndex = date.getMonth();
  const day = date.getDate();
  const weekday = date.getDay();

  // Compute true location-aware solar sunrise & sunset
  const { sunriseMin, sunsetMin } = computeSunriseSunsetMinutes(year, monthIndex, day, location);
  const dayLen = sunsetMin - sunriseMin;
  const seg = dayLen / 8;

  const rahuStart = sunriseMin + RAHU_SEGMENT[weekday] * seg;
  const yamaStart = sunriseMin + YAMA_SEGMENT[weekday] * seg;
  const gulikaStart = sunriseMin + GULIKA_SEGMENT[weekday] * seg;
  const abhijitHalf = dayLen / 30; // 1/15th of daytime centered around solar noon
  const solarNoon = sunriseMin + dayLen / 2;

  // Evaluate Panchanga at exact local sunrise UTC instant
  const sunriseUtcMs =
    Date.UTC(year, monthIndex, day, 0, 0, 0) + (sunriseMin - location.tzOffsetMinutes) * 60_000;
  const jd = toJulianDay(sunriseUtcMs);
  const sunLon = getSunLongitude(jd);
  const moonLon = getMoonLongitude(jd);
  const ayanamsa = getLahiriAyanamsa(jd);

  const sunMoonAngleDeg = normalize360(moonLon - sunLon);
  const tithiNumber = Math.floor(sunMoonAngleDeg / 12) + 1; // 1..30
  const tithiIdx = tithiNumber - 1;
  const isShukla = tithiNumber <= 15;

  const siderealMoon = normalize360(moonLon - ayanamsa);
  const siderealSun = normalize360(sunLon - ayanamsa);
  const nakIdx = Math.floor(siderealMoon / (360 / 27)) % 27;
  const yogaIdx = Math.floor(normalize360(siderealMoon + siderealSun) / (360 / 27)) % 27;
  const karanaIdx = Math.floor(sunMoonAngleDeg / 6) % 60;
  const karana = getKaranaName(karanaIdx);

  let lunarMarker: LunarMarker = null;
  let lunarLabelKn = '';
  let lunarLabelEn = '';

  if (tithiNumber === 30) {
    lunarMarker = 'amavasye';
    lunarLabelKn = 'ಅಮಾವಾಸ್ಯೆ';
    lunarLabelEn = 'Amavasye';
  } else if (tithiNumber === 15) {
    lunarMarker = 'hunnime';
    lunarLabelKn = 'ಹುಣ್ಣಿಮೆ';
    lunarLabelEn = 'Hunnime';
  } else if (tithiNumber === 11 || tithiNumber === 26) {
    lunarMarker = 'ekadashi';
    lunarLabelKn = 'ಏಕಾದಶಿ';
    lunarLabelEn = 'Ekadashi';
  } else if (tithiNumber === 19) {
    lunarMarker = 'sankashta';
    lunarLabelKn = 'ಸಂಕಷ್ಟ ಚತುರ್ಥಿ';
    lunarLabelEn = 'Sankashta Chaturthi';
  }

  return {
    locationNameEn: location.nameEn,
    locationNameKn: location.nameKn,
    rahuKala: formatTimeRange(rahuStart, rahuStart + seg),
    yamaganda: formatTimeRange(yamaStart, yamaStart + seg),
    gulikaKala: formatTimeRange(gulikaStart, gulikaStart + seg),
    abhijit: formatTimeRange(solarNoon - abhijitHalf, solarNoon + abhijitHalf),
    sunrise: formatMinutes12h(sunriseMin),
    sunset: formatMinutes12h(sunsetMin),
    tithiNumber,
    tithiKn: TITHI_NAMES_KN[tithiIdx],
    tithiEn: TITHI_NAMES_EN[tithiIdx],
    tithiStartTime: findTithiStartTime(sunriseUtcMs, tithiNumber, location.tzOffsetMinutes),
    tithiEndTime: findTithiEndTime(sunriseUtcMs, tithiNumber, location.tzOffsetMinutes),
    pakshaKn: isShukla ? 'ಶುಕ್ಲ ಪಕ್ಷ' : 'ಕೃಷ್ಣ ಪಕ್ಷ',
    pakshaEn: isShukla ? 'Shukla Paksha' : 'Krishna Paksha',
    nakshatraKn: NAKSHATRAS_KN[nakIdx],
    nakshatraEn: NAKSHATRAS_EN[nakIdx],
    yogaKn: YOGAS_KN[yogaIdx],
    yogaEn: YOGAS_EN[yogaIdx],
    karanaKn: karana.kn,
    karanaEn: karana.en,
    lunarMarker,
    lunarLabelKn,
    lunarLabelEn,
    sunMoonAngleDeg: Number(sunMoonAngleDeg.toFixed(2)),
    accuracyNote: 'Meeus astronomical sunrise calculation (Lahiri ayanamsa). Verify critical muhurthas with local temple Panchanga.',
  };
}
