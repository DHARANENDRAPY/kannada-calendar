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

## Not Yet Externally Cross-Checked
- **NOT TESTED:** Side-by-side manual comparison of every 2026–2029 date against printed *Ontikoppal* / *Shabdhimatt* / *DrikPanchang* tables for exact minute-level Tithi/Nakshatra end-time tolerances.
- **Documented Limitation:** Truncated 22-term lunar series typically matches full ephemerides within ~2–6 minutes, which can shift a boundary Tithi on rare minutes-from-sunrise days.
