# PANCHANGA_ACCURACY_REPORT.md

## Calculation Method (`src/utils/panchanga.ts`)
- **Solar Longitude:** Jean Meeus *Astronomical Algorithms* Ch. 25 apparent geocentric ecliptic longitude (~0.01° accuracy).
- **Lunar Longitude:** Jean Meeus Ch. 47 with 22 major periodic perturbation terms (~0.05° accuracy).
- **Ayanamsa:** Lahiri linear approximation (`23.856° + 0.0139697° × years_since_J2000`).
- **Tithi:** `floor(normalize360(moonLon - sunLon) / 12) + 1` evaluated at **exact local sunrise** UTC instant, plus bisection search for Tithi end time.
- **Nakshatra / Yoga / Karana:** Computed from sidereal Moon longitude (`moonLon - ayanamsa`), sum of sidereal longitudes, and 6° half-tithi intervals.
- **Sunrise / Sunset:** NOAA solar position formula using selected Karnataka city coordinates (`Bengaluru`, `Mysuru`, `Mangaluru`, `Udupi`, `Hubballi-Dharwad`, `Belagavi`, `Shivamogga`, `Kalaburagi`).
- **Rahu / Yamaganda / Gulika / Abhijit:** Scaled proportionally to the actual daytime length (`sunset - sunrise`) for that date and city.

## Known Honest Limitations
- Low-precision truncated Meeus lunar series can differ by **~2–6 minutes** on transition instants compared to full ELP-2000/DE440 Swiss Ephemeris.
- Local elevation and atmospheric refraction variations are modeled with the standard `-0.833°` solar depression angle.
- Always confirm time-critical muhurthas (e.g., marriage or Grihapravesha) with a local temple Panchanga.

## Verified Test Cases
- Known New Moon `2026-01-18 19:52 UTC`: Tithi transitions cleanly from **30 (Amavasye)** at `18:00 UTC` to **1 (Padya)** at `21:00 UTC`.
- Known Full Moon `2026-01-03 10:03 UTC`: Tithi transitions cleanly from **15 (Hunnime)** at `08:00 UTC` to **16 (Padya)** at `12:00 UTC`.
- Longitude check on `2026-06-21`: Mangaluru sunrise is > 5 minutes later than Bengaluru sunrise.
- Leap day `2028-02-29`, month-end, and year-end `2026-12-31` → `2027-01-01` all return complete Panchanga records without errors.
