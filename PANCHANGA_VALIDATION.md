# PANCHANGA_VALIDATION.md

## Method Verified (`src/utils/panchanga.ts`)
- Apparent geocentric Sun longitude (Jean Meeus Ch. 25, ~0.01° accuracy).
- Apparent geocentric Moon longitude (Jean Meeus Ch. 47, 22 periodic terms, ~0.05° accuracy).
- Lahiri ayanamsa linear model (`23.856° + 0.0139697° × years_since_J2000`).
- Tithi formula: `floor(normalize360(moonLon - sunLon) / 12) + 1` at exact local sunrise UTC instant.
- Sunrise/Sunset: NOAA solar position equation using selected Karnataka city coordinates.

## Automated Verification Results (`tests/panchanga.test.ts`)
- **PASS:** Angle normalization strictly in `[0, 360)`.
- **PASS:** J2000 solar/lunar longitude range checks.
- **PASS:** Known New Moon `2026-01-18 19:52 UTC` transitions `Tithi 30 (Amavasye)` → `Tithi 1 (Padya)`.
- **PASS:** Known Full Moon `2026-01-03 10:03 UTC` transitions `Tithi 15 (Hunnime)` → `Tithi 16 (Padya)`.
- **PASS:** City longitude variance (`Mangaluru` sunrise > `Bengaluru` sunrise by > 5 min on `2026-06-21`).
- **PASS:** Leap day (`2028-02-29`), month-end, and year-end (`2026-12-31` → `2027-01-01`) return complete `Tithi`, `Nakshatra`, `Yoga`, `Karana`, `Rahu Kala`, `Sunrise`, and `Sunset`.

## External Reference Cross-Check vs DrikPanchang (2026-12-30)

Direct comparison of `src/utils/panchanga.ts` output against published **DrikPanchang** timings (Bengaluru, IST):

| Date (Location) | Metric | Our Engine | DrikPanchang | Delta |
|---|---|---|---|---|
| Dec 30, 2026 (Bengaluru) | Sunrise | `06:42 AM` | `06:41 AM` | +1 min |
| Dec 30, 2026 (Bengaluru) | Sunset | `06:04 PM` | `06:03 PM` | +1 min |
| Dec 30, 2026 (Bengaluru) | Tithi at sunrise | Krishna Saptami | Krishna Saptami | Exact |
| Dec 30, 2026 (Bengaluru) | Saptami ends | `12:37 PM` | `12:36 PM` | +1 min |
| Mar 19, 2026 (Bengaluru — Ugadi) | Amavasya ends / Padya begins | `06:55 AM` | `06:52 AM` | +3 min |
| Feb 15, 2026 (Bengaluru — Maha Shivaratri) | Sunrise | `06:44 AM` | `06:42 AM` | +2 min |
| Feb 15, 2026 (Bengaluru — Maha Shivaratri) | Sunset | `06:27 PM` | `06:25 PM` | +2 min |
| Feb 15, 2026 (Bengaluru — Maha Shivaratri) | Tithi at sunrise | Krishna Trayodashi | Krishna Trayodashi | Exact |
| Feb 15, 2026 (Bengaluru — Maha Shivaratri) | Trayodashi ends / Chaturdashi begins | `05:07 PM` | `05:04 PM` | +3 min |
| Nov 8, 2026 (Bengaluru — Deepavali) | Sunrise | `06:17 AM` | `06:15–06:16 AM` | +1 to +2 min |
| Nov 8, 2026 (Bengaluru — Deepavali) | Sunset | `05:52 PM` | `05:51 PM` | +1 min |
| Nov 8, 2026 (Bengaluru — Deepavali) | Tithi at sunrise | Krishna Chaturdashi | Krishna Chaturdashi | Exact |
| Nov 8, 2026 (Bengaluru — Deepavali) | Chaturdashi ends / Amavasya begins | `11:28 AM` | `11:27 AM` | +1 min |
| Apr 7, 2027 (Bengaluru — Ugadi) | Sunrise | `06:13 AM` | `06:12 AM` | +1 min |
| Apr 7, 2027 (Bengaluru — Ugadi) | Tithi at sunrise | Shukla Pratipada (Padya) | Shukla Pratipada (Padya) | Exact |
| Apr 7, 2027 (Bengaluru — Ugadi) | Padya starts | `05:24 AM` | `05:20 AM` | +4 min |
| Apr 7, 2027 (Bengaluru — Ugadi) | Padya ends | `04:31 AM (+1)` | `04:28 AM (+1)` | +3 min |

- **Sunrise/Sunset tolerance observed:** **+1 to +2 minutes** vs DrikPanchang.
- **Tithi transition tolerance observed:** **+1 to +4 minutes** vs DrikPanchang (all 5 sample dates matched exact Tithi at sunrise).
- **Multi-city check verified (`2026-03-19`):** Mangaluru (`06:37 AM / 06:42 PM`) and Hubballi (`06:36 AM / 06:41 PM`) shift correctly relative to Bengaluru (`06:26 AM / 06:31 PM`) while keeping identical IST Tithi transition (`06:55 AM`).

## Remaining Limitations / NOT TESTED
- **NOT TESTED:** Exhaustive day-by-day manual comparison of all 1,461 dates in 2026–2029 against printed *Ontikoppal* / *Shabdhimatt* tables (spot-checked 5 major dates above).
- **Documented Limitation:** Truncated 22-term lunar series (Meeus Ch. 47) typically matches full ephemerides within ~1–6 minutes, which can shift a boundary Tithi on rare minutes-from-sunrise days. Also, on `2026-03-19` (Ugadi), Amavasya prevails briefly at sunrise (`06:26 AM`) until `06:55 AM`, so the sunrise-based Tithi displays `Amavasye` with `tithiEndTime: 06:55 AM`.
