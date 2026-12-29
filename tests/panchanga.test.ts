import { describe, expect, it } from 'vitest';
import {
  KARNATAKA_LOCATIONS,
  computeSunriseSunsetMinutes,
  getDailyPanchanga,
  getSunLongitude,
  getMoonLongitude,
  getTithiNumber,
  normalize360,
  toJulianDay,
} from '../src/utils/panchanga';

describe('Astronomical Panchanga Engine', () => {
  it('normalizes angles strictly to [0, 360)', () => {
    expect(normalize360(0)).toBe(0);
    expect(normalize360(360)).toBe(0);
    expect(normalize360(-10)).toBe(350);
    expect(normalize360(725)).toBe(5);
  });

  it('computes accurate J2000 solar & lunar longitudes', () => {
    const j2000 = toJulianDay(Date.UTC(2000, 0, 1, 12, 0, 0));
    const sun = getSunLongitude(j2000);
    const moon = getMoonLongitude(j2000);
    expect(sun).toBeGreaterThan(275);
    expect(sun).toBeLessThan(285);
    expect(moon).toBeGreaterThanOrEqual(0);
    expect(moon).toBeLessThan(360);
  });

  it('identifies Amavasya (tithi 30) near known New Moon 2026-01-18', () => {
    // Known New Moon: Jan 18, 2026 19:52 UTC
    const justBefore = getTithiNumber(Date.UTC(2026, 0, 18, 18, 0, 0));
    const justAfter = getTithiNumber(Date.UTC(2026, 0, 18, 21, 0, 0));
    expect(justBefore.tithi).toBe(30);
    expect(justAfter.tithi).toBe(1);
  });

  it('identifies Purnima (tithi 15) near known Full Moon 2026-01-03', () => {
    // Known Full Moon: Jan 3, 2026 10:03 UTC
    const justBefore = getTithiNumber(Date.UTC(2026, 0, 3, 8, 0, 0));
    const justAfter = getTithiNumber(Date.UTC(2026, 0, 3, 12, 0, 0));
    expect(justBefore.tithi).toBe(15);
    expect(justAfter.tithi).toBe(16);
  });

  it('varies sunrise/sunset by Karnataka city longitude', () => {
    const bengaluru = KARNATAKA_LOCATIONS.find((l) => l.id === 'bengaluru')!;
    const mangaluru = KARNATAKA_LOCATIONS.find((l) => l.id === 'mangaluru')!;
    const blr = computeSunriseSunsetMinutes(2026, 5, 21, bengaluru);
    const mlr = computeSunriseSunsetMinutes(2026, 5, 21, mangaluru);
    // Mangaluru is west of Bengaluru, so sunrise happens ~10-12 minutes later
    expect(mlr.sunriseMin).toBeGreaterThan(blr.sunriseMin + 5);
    expect(blr.sunsetMin).toBeGreaterThan(blr.sunriseMin);
  });

  it('returns complete Panchanga components across leap year, month & year boundaries', () => {
    const dates = [
      new Date(2026, 11, 31),
      new Date(2027, 0, 1),
      new Date(2028, 1, 29), // leap day
      new Date(2028, 2, 1),
    ];
    for (const d of dates) {
      const p = getDailyPanchanga(d, KARNATAKA_LOCATIONS[0]);
      expect(p.tithiNumber).toBeGreaterThanOrEqual(1);
      expect(p.tithiNumber).toBeLessThanOrEqual(30);
      expect(p.tithiStartTime).toBeTruthy();
      expect(p.tithiEndTime).toBeTruthy();
      expect(p.nakshatraEn.length).toBeGreaterThan(0);
      expect(p.yogaEn.length).toBeGreaterThan(0);
      expect(p.karanaEn.length).toBeGreaterThan(0);
      expect(p.rahuKala).toContain('–');
      expect(p.sunrise).toMatch(/AM$/);
      expect(p.sunset).toMatch(/PM$/);
    }
  });
});
