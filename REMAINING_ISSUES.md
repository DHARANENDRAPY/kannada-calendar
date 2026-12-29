# REMAINING_ISSUES.md

Only genuine open items remain — nothing is hidden or falsely marked resolved.

1. **Physical Multi-Version Android Testing (`NOT TESTED`):**
   - No physical Android 12, 13, 14, or 15+ device was connected during Phase 2. Run the matrix in `NOTIFICATION_DEVICE_TESTS.md` (especially OEM Doze mode, reboot restoration, and `Open Settings` redirect).
2. **External Printed Panchanga Minute-Level Verification (`NOT TESTED`):**
   - Cross-check critical dates (Ugadi, Ekadashi, Amavasye, Hunnime) against a published Karnataka reference Panchanga (*Ontikoppal* / *DrikPanchang*).
3. **2028–2029 Regional & Islamic Dates (`ESTIMATED`):**
   - 11 Islamic holiday entries are explicitly tagged `estimated_moon_sighting` and subject to local crescent moon sightings.
   - Official Karnataka DPAR gazette notifications for 2028–2029 are not yet published; update `data/karnataka-holidays-seed.json` and re-run `npm run sync:db` each November.
4. **Google AdMob Live Banner & UMP Consent (`EXTERNAL`):**
   - Live banner ads will not fill until the app is published and linked in AdMob.
   - If targeting EEA/UK users in addition to India, integrate Google's UMP (User Messaging Platform) consent dialog before initializing personalized ads.
5. **Production Release AAB:**
   - Per instructions, the final production signed `.aab` was **NOT** generated during Phase 2. When ready after device testing, bump `versionCode` to `3` (`"1.0.2"`) and build via Android Studio.
