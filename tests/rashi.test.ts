import { describe, expect, it } from 'vitest';
import {
  RASHIS,
  buildOfflineRashiMap,
  isValidRashiReading,
  validateRashiPayload,
} from '../src/utils/rashi';

describe('Rashi System Validation & Offline Fallback', () => {
  it('builds valid deterministic offline readings for all 12 Rashis', () => {
    const map = buildOfflineRashiMap('2026-12-29');
    expect(Object.keys(map)).toHaveLength(12);
    for (const r of RASHIS) {
      expect(isValidRashiReading(map[r.id])).toBe(true);
    }
  });

  it('validates well-formed remote JSON payload', () => {
    const readings = buildOfflineRashiMap('2026-12-29');
    const result = validateRashiPayload({ date: '2026-12-29', readings });
    expect(result.valid).toBe(true);
    expect(result.date).toBe('2026-12-29');
  });

  it('rejects malformed or incomplete JSON payloads safely', () => {
    expect(validateRashiPayload(null).valid).toBe(false);
    expect(validateRashiPayload({ date: 'bad', readings: {} }).valid).toBe(false);
    expect(validateRashiPayload({ date: '2026-12-29', readings: {} }).valid).toBe(false);
    expect(
      isValidRashiReading({ messageKn: '', messageEn: 'ok', luckyColorKn: 'a', luckyColorEn: 'b', luckyNumber: 1, score: 4 })
    ).toBe(false);
  });
});
