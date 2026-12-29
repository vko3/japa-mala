# Japa Mala: project notes

Read this first when fixing a bug or adding something. Last updated 29 December 2026.

## What it is
A mantra counter with a 108-bead mala, panchang, Ekadashi and vrat dates, sankalp, diya breathing and 27 wallpapers. Free, no ads, no login, no server, so no monthly running cost.

- Web version (private Claude artifact): https://claude.ai/artifact/8GVgojpP1QWph3x4HgfCUc
- Code: github.com/vko3/japa-mala, branch `main`. Finished files and phone test results: branch `builds`.
- Android ID: com.japasadhana.mala (permanent after the first Play Store upload). Version 1.1.1, versionCode 3. Targets Android 17, needs Android 8 or later.
- Status: built, signed and passing on a virtual phone. Not uploaded to Google Play yet.

## Where things are
| File | What it does |
|---|---|
| app/index.html | All screens and styles |
| app/app.js | Counting, saving, reset, sankalp, diya, settings, backup |
| app/panchang.js | Tithi, nakshatra, muhurat, Rahu Kaal, Ekadashi and vrat rules |
| app/mantras.js | 40 mantras: Hindi, English letters, meaning |
| app/symbols.js | Drawn symbols for the centre of the mala, and which mantra gets which |
| app/conch.js | The shankh reminder sound, as base64 |
| app/cities.js | City list with coordinates and time zones |
| app/wallpapers.js, temples.js, temples2.js | Drawn wallpapers |
| native.js | Android only: storage, reminders, location, sharing, back button |
| build-www.py | Joins app/ and native.js for Android |
| store/ | Icon, banner, screenshots, listing text, privacy policy |
| Play Store guide.html | Upload steps |
| test/ | Tests. phone.mjs runs on a virtual phone in every GitHub build |

## Making a change
1. Edit the files in app/. The web version and Android share them, so change both together.
2. Republish the web artifact with the changed files.
3. Push to `main`. GitHub builds and tests it in about 10 minutes and puts the files on `builds`.
4. Raise `versionCode` in android/app/build.gradle for every new Play Store upload.
5. Sign `japa-mala-unsigned.aab` with the upload key (jarsigner, SHA-256, alias `japa`). The owner holds the key in japa-mala-signing-key-KEEP-SAFE.zip. It must never go in this repository.

## Rules that were checked
- Ekadashi default is Smarta, what most households in India keep. Vaishnava dates are an option only.
- Ekadashi on two sunrises: the second day, if Dwadashi also reaches the following sunrise. If Dwadashi would be lost, the day before.
- Breaking the fast (general): first fifth of the day after Hari Vasara, else the fourth fifth. Vaishnava: first third.
- Checked against Swiss Ephemeris (within 13 seconds on 150 random dates) and a published 2027 list for Delhi (all 25 dates).
- Do not use the name "Drik Panchang" in the app or listing. It is another company's trademark.

## Counting and reminders
- A count is one finger touching the mala (up to a little outside the beads) and lifting. Swipes, second fingers, taps beside the mala and a bounce within 100 ms do not count. With the screen dimmed, anywhere counts, for chanting with eyes closed.
- Malas from real beads are added in History, not on the main screen.
- Android sets one alarm per day for 60 days (ids 1000 up for the daily reminder, 2000 up for the evening check) and renews them when the app opens. Once any sankalp for the day is complete, today's alarms are dropped.
- Reminders play the shankh recording the owner chose (channel `japa-conch`, res/raw/conch.mp3 and the same file in app/conch.js), or the phone's own sound (channel `japa`). Android never changes the sound of a channel that exists, so a new sound needs a new channel id.
- The recording is tagged "SOUNDWAVE PRODUCTION KOTA ... Free Use" and comes from https://youtu.be/7JLJPuSDuVM. Permission is unconfirmed: no licence was found. The owner was told and chose to use it on 29 Dec 2026. It is credited under About. If the maker objects, empty CONCH and the app falls back to the phone's sound.
- Days in a row count any chanting in any mantra. Days left out of the reminders never break the run.
- Maa Durga, Chamunda and Kali mantras use the three eyes (Durga is called Tryambake, the three-eyed). All symbols are original drawings. Do not use photos of deities from the web, because of copyright on the Play Store.

## Saving
- Counts are kept as a saved copy plus unsaved changes. The app reads the saved copy again before every save, so two devices do not overwrite each other. Do not remove that step.
- Restoring a backup keeps the higher count for each day. Counts are matched by the mantra's name, never by its id, because every new install starts with id m1. On an app with nothing counted yet, settings come back too.
- A total from another app is kept as `carry` on the mantra and added to the lifetime count only.
- Test copies are signed with android/app/test-only.keystore so they install over each other. It is not the upload key and is worth nothing to anyone else.
- Android: SharedPreferences, copied by Android's own backup to the person's Google account.

## Still to do
- [ ] Try it on a real Oppo: sound, vibration, reminders with Oppo's battery limits
- [ ] test/android-layer.py "fonts bundled" fails in a newer Chrome, before and after 1.1. The fonts are in the app, so the check needs a look
- [ ] Hindi menus (suggested, waiting for a yes)
- [ ] A pandit to check the mantra list
- [ ] Google Drive and Calendar buttons in the web version, tried with a real account
- [ ] Privacy policy: add name and email, put it on a public page
- [ ] Play Console: internal test, then 12 testers for 14 days if the account is personal and newer than 13 November 2023

## Bug log
| Date | Problem | Status |
|---|---|---|
| 29 Dec 2026 | Counts lost when two devices were used and one was offline | Fixed |
| 29 Dec 2026 | Wrong day when Ekadashi covers two sunrises | Fixed |
| 29 Dec 2026 | Fast-breaking window used ISKCON's longer time for everyone | Fixed |
| 29 Dec 2026 | Beads stayed at 108 after a mala | Fixed, returns to 0 |
| 29 Dec 2026 | Wallpaper gallery too wide on small phones | Fixed |
| 29 Dec 2026 | Extra mark in the last word of the Maha Mrityunjaya | Fixed |
| 29 Dec 2026 | Taps anywhere around the mala added to the count (phone model not given) | Fixed in 1.1, checked with touch tests, not yet on a real phone |
| 29 Dec 2026 | Very small phones: a line of text showed under the diya buttons | Fixed in 1.1 |
| 29 Dec 2026 | After uninstall and restore, counts could land under another mantra | Fixed in 1.1.1, see test/restore.py |

When a bug is found, add a row here with the phone model, what was tapped and what happened.
