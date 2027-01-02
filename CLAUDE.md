# Japa Mala: project notes

Read this first when fixing a bug or adding something. Last updated 30 December 2026.

## What it is
A mantra counter with a 108-bead mala, panchang, Ekadashi and vrat dates, sankalp, diya breathing and 59 wallpapers. Free, no ads, no login, no server, so no monthly running cost.

- Web version (private Claude artifact): https://claude.ai/artifact/8GVgojpP1QWph3x4HgfCUc
- Code: github.com/vko3/japa-mala, branch `main`. Finished files and phone test results: branch `builds`.
- Android ID: com.japasadhana.mala (permanent after the first Play Store upload). Version 1.3.0 (branch darshan-layout), versionCode 7. versionCode 4 was uploaded as the internal test on 30 Dec 2026, 5 only reached a draft of the closed test, version 1.2.0 is 6 (1.1.1 is kept on branch `old-1-1-1-build` to test updating). Targets Android 17, needs Android 8 or later with an up-to-date Android System WebView (Google Play updates it by itself). With an old one the app says what to do, seen on Android 11 and 13.
- Status: test 6 (build 513046d) is on Google Play as a private internal test. Not public yet. Google's warning about missing debug symbols can be ignored: the only native code is a small Android library that comes without them.

## Where things are
| File | What it does |
|---|---|
| app/index.html | All screens and styles |
| app/app.js | Counting, saving, reset, sankalp, diya, settings, backup |
| app/panchang.js | Tithi, nakshatra, muhurat, Rahu Kaal, Ekadashi and vrat rules |
| app/mantras.js | 40 mantras: Hindi, English letters, meaning |
| app/symbols.js | Drawn symbols for the centre of the mala, and which mantra gets which |
| app/conch.js | The shankh reminder sound, as base64 |
| app/hindi.js | Hindi menus: one line per text, `English = Hindi`. New text in the app needs a line here |
| app/dhyan.js, app/dhyan/ | Dhyan by the diya, the owner's design with fourteen of the owner's pictures as gold light (2 Jan 2027, made in the thread about gold urja figures). In its own shadow tree. Minutes, waiting reminders, settings and the soft background sound are in `openDiya()` of app.js. Checked by test/dhyan.py. The older page's pictures are in spare-wallpapers/dhyan-old.js |
| app/puja.js, app/puja/ | Abhishek and puja (2 Jan 2027), opened from the Abhishek button under the mala (the owner did not find it in More). In its own shadow tree, never counts or saves. Checked by test/puja.py. The owner decided: a page of its own, never at the mala or under sankalp; abhishek is for Shiva ji only; the five pictures are the ones the owner chose |
| tools/tanpura.py, tools/sound/ | Makes app/puja/tanpura.mp3, the soft sound of the puja. Tambura: freesound.org/s/506312, CC0. Om: freesound.org/s/522687 by CarlosCarty, CC BY 4.0, so the credit in About and credits must stay |
| app/festivals.js | 27 festival days, checked by test/festivals.js |
| app/bell.js, tools/bell.py | The temple bell reminder sound, and the script that makes it from tools/temple-bell.mp3: one ring of a real temple bell in Kothi, Himachal Pradesh, by ganiket, https://freesound.org/s/466652/, CC0, so free to use without credit |
| test/checklist.py | The checklist the owner sent on 2 Jan 2027: 108, fast fingers, undo, closing in the middle, switching, midnight, phone sizes, contrast |
| app/voice.js, mic.js | Counting by voice, all on the device |
| app/beads.js | Drawn beads: rudraksha, tulsi, crystal, sandalwood, lotus seed |
| android/.../MalaPlugin.java, MalaWidget.java | Backup file kept up to date, Home screen widget |
| app/cities.js | City list with coordinates and time zones |
| app/wallpapers.js | Yantra, Bilva leaves, Plain black and the `WRAP` helper |
| app/places.js | 30 temples and places in the look of the owner's pictures (2 Jan 2027): golden arch, painted sky, temple above the mala. Pictures are gods/t-*.webp, made by tools/temple-art.py and tools/gods.py from the drawings in spare-wallpapers/. Also the large Shivling, and `MOVED`: which picture replaces each wallpaper that was taken out (`fixWall()` in app.js, test/beadcount.py) |
| hands on the mala | The owner's rule after trying 1.3.0 on a 1080x2376 phone (2 Jan 2027): hands, lotus, gada and the base of the Shivling must be clear of the beads. Each has a box in `K` of test/placement.py |
| spare-wallpapers/ | Not in the app. Every drawing from before 2 Jan 2027, also the 21 that were taken out because the owner's new pictures of the same deities are far better |
| spare-wallpapers/scenes.js | 22 more, asked for on 30 Dec 2026: symbols drawn large (trishul, lotus, Maa's eyes), figures as silhouettes, South Indian Shiva temples, and the groups Ganesha and Hanuman. The mala hides the middle: draw between y 120 and 215 at the top, or below y 545 at the sides. `place()` in app.js slides every picture so that y 385 lies under the middle of the mala. Parts that must be seen go in `<g data-up>` (fitted between mantra and mala) or `<g data-dn>` (made smaller until clear of the beads). `frame()` gives wide windows a phone shape. test/placement.py checks all of them on ten screen shapes |
| spare-wallpapers/scenes2.js | Eight large pictures (30 Dec 2026). The owner liked the Shivling best and gave cartoon faces 7 of 10, so all follow it: one sacred form as large as the screen, in stone or metal, with the mala inside it. Virat Rupa (id `gita`, after the temple and calendar paintings the owner showed: the devas' faces in one row, many arms, garland, Arjuna below, soft shading with blur filters and no black outlines, helpers `face`, `crown`, `arm` inside it), Bhagwan Ram (`ram`, the Kodanda bow drawn), Bhagwan Shiva in meditation (`dhyan`, closed eyes and the third eye), Shivling, Maa Durga (her weapons and lion), Ganesh ji, Hanuman ji in His Virat form (`gada`), in Ram naam (`hanumandhyan`), under the banyan (`hanumanvat`) and his gada (`bajrang`), Bhagwan Balaji (the namam). A scene with the id of an older one takes its place, so the old drawing of `gita`, `ganesha` and `dhyan` in the other files is not shown |
| app/scenes3.js, app/gods/ | Twenty-five pictures made by the owner with Copilot, turned into flat shapes, first in the gallery (1 Jan 2027): Bhagwan Shiva, the Shivling before Kailash, Bhagwan Vishnu, Maa Adi Shakti, Ganesh ji, Hanuman ji. Real pictures, not SVG. They use the owner's own layout (1 Jan 2027, on trial, branch darshan-layout): the deity from the chest up and the big mala with its disc in front (class `lap`, `data-lap`, `lapSize()`; a seventh number in `data-lap` under .4 makes the mala smaller for one picture and keeps its shape on every screen, so that all ten avatars of Dashavatar stay clear), because the app is for japa and the owner does not like a small mala. Settings also has Whole figure (`look`: the whole figure on top, a smaller mala under it, light count on dark). Class `darshan`, `isFull()`. The mala has 108 beads everywhere and no other number: 36 large beads were tried and the owner refused them (2 Jan 2027, traditional 108 only). test/beadcount.py checks it. Only the mala counts, never a tap on the figure. Microsoft's terms do not clearly allow use in an app; the owner was told on 1 Jan 2027 and decided to use them. To take them out, remove scenes3.js from index.html and the folder gods/. Never change the figures themselves |
| app/thumbs.js, tools/thumbs.py | Small pictures of the wallpapers for the gallery. Run the script after any change to a wallpaper |
| native.js | Android only: storage, reminders, location, sharing, back button |
| build-www.py | Joins app/ and native.js for Android |
| store/ | Icon, banner, screenshots, listing text. The privacy policy is in the repository vko3/japa-mala-app |
| Play Store guide.html | Upload steps |
| test/ | Tests. phone.mjs runs on a virtual phone in every GitHub build. person.mjs uses the finished app like a person over several days (workflow person.yml, started by hand, results on branches person-days, person-phone, person-ring1a to person-ring1d and person-ring2. The ring ones write down how late every reminder came). Workflow night.yml: hours locked, random touches, Android 14 and 16, results on night-... branches |

## Making a change
1. Edit the files in app/. The web version and Android share them, so change both together.
2. Run `python3 build-preview.py` and republish the web artifact from preview-out/. It is app/ plus preview/preview.js, which shows the phone's Settings page there (the owner compares the two). Never put preview.js in the phone app.
3. Push to `main`. GitHub builds and tests it in about 10 minutes and puts the files on `builds`.
4. Raise `versionCode` in android/app/build.gradle for every new Play Store upload.
5. Sign `japa-mala-unsigned.aab` with the upload key (jarsigner, SHA-256, alias `japa`). The owner holds the key in japa-mala-signing-key-KEEP-SAFE.zip. It must never go in this repository.

## Rules that were checked
- Ekadashi default is Smarta, what most households in India keep. Vaishnava dates are an option only.
- Ekadashi on two sunrises: the second day, if Dwadashi also reaches the following sunrise. If Dwadashi would be lost, the day before.
- Breaking the fast (general): first fifth of the day after Hari Vasara, else the fourth fifth. Vaishnava: first third.
- Vaishnava dates include the Mahadvadashis (Vyanjuli, Pakshavardhini, Shravana in the bright half). Purnima shows its fast on the day before when Purnima begins there by the end of midday. test/vrat-dates.js checks 201 published dates for 2027 (Delhi, Sydney, Vrindavan, Lancaster).
- Checked against Swiss Ephemeris (within 13 seconds on 150 random dates) and a published 2027 list for Delhi (all 25 dates).
- test/pages.py 0 to 3 reads the Panchang, Vrat and Festival pages in English and Hindi and compares every time with PyEphem (`pip install ephem`). test/city.py switches between five cities and back. The app drops the seconds, other calendars round, so 1 minute apart is normal.
- Do not use the name "Drik Panchang" in the app or listing. It is another company's trademark.

## Lists, voice, Hindi (1.2)
- An entry of `S.meta.mantras` is one mantra, or a set: `items` chanted in order (n malas each), with one total for all of them. The next mantra follows by itself after each mala.
- The owner chants a personal set of mantras. Do not put that set in the public mantra list, screenshots or videos.
- Voice has two pages (owner, 2 Jan 2027, "I found it complicated"): Voice on the mala page shows the person's own list, Ready or Not taught yet, and Start. Settings, My voice teaches, moves and deletes, and says that the voice is never recorded or sent and that up to 12 can be taught (`VMAX`). Moving there changes the order of the set itself. Deleting a voice keeps the mantra and its count.
- Voice in a set: one taught mantra is enough to start. With two or more, one Start listens for all of them (`setEar`, `heardSet`) and follows the person when they change the order. The owner's own mantras are a set, not chants under one mantra. They are private and never go in code, tests, pictures or lists.
- `fix` from voice.js: a short chant counted inside a longer one that then fits clearly better was the longer one all along. The count stays one, the vote moves. Without it "Om Namo Bhagavate Vasudevaya" said out of order was counted as "...Rudraya" in one computer voice of three.
- Sitting quietly or Hands free (`set.hands`): hands free rings three bells when every taught mantra has had its mala, and shows a safety note for vehicles. It is not called Driving, so that a public app doesn't seem to invite phone use at the wheel (owner agreed, 2 Jan 2027).
- One mantra can have several taught chants (2 Jan 2027): the owner chants 7 mantras that all count under one banner. They are in `prints['+' + name]`, and the first lesson stays in `prints[name]`. All are heard at once and compared, so one chant counts once. Labels are free, because a guru mantra is private: never ask for its words.
- Road noise used to count by itself (108 in 5 minutes of car recordings). A chant now has to sound like a voice (`voicing` in voice.js). Measured with Hindi computer voices, 7 mantras: quiet 1% missed, car noise 10 dB under the voice 3% missed and 4% doubled. Never measured with a real voice in a real car. 
- Several chants under one mantra (owner, 2 Jan 2027: seven mantras while driving, guru mantra first, one tap, a bell after each mala): `Voice.follow` keeps the chant they are on until another clearly keeps coming (5 more than the one they were on), then moves those counts to it. `listener.want` leans to that chant, waits for a long one whose beginning sounds like a shorter one, and ignores its own ending. The bell and the mala on the screen follow that chant, then the next in the order with the fewest malas today is expected. Measured with Hindi computer voices, seven chants of 108 each: quiet and car noise 10 dB under the voice 107 to 110 chanted until each bell; car noise 5 dB under 107 to 125. Without it the wrong chant was named in up to 1 of 6.
- Each chant's own count is kept under `v.<mantra id>.<chant id>` in the same day counts. Never add those to a total: the mantra's own count already has them.
- On Android the microphone is the phone's own (Ear.java, 64 ms pieces to the page), not the web page's, which stops behind another app. It takes the same kind of sound (CAMCORDER), so older lessons fit. With a microphone service it goes on with another app open or the screen off, a notification with Stop, and stops after the quiet minutes. Google must approve that one service. To leave it out, remove the two marked parts in AndroidManifest.xml: the app then stops listening when it is left and its words change by themselves (android-layer.py checks both).
- test/drive.mjs is the real check: push to branch `voice-test` and a computer voice chants into the virtual phone's microphone behind Maps. Results on branch `builds-voice`, with a video for Google.
- Taught chants are in every backup and in Preferences (`japa.voice`) for Android's own backup. Restoring never replaces a chant that is already there.
- First picture: of the deity in a new person's first mantra (`FIRSTPIC`). Whoever had counts before 1.3.0 without choosing a picture keeps Kailash (`setOf`, test/first.py).
- Settings is one list (`.srow`) and one page for each name (`.grp`). Put a new setting inside a page, not in the list, and add it to test/settings.py. Other tests import test/flat.py, which opens every page at once.
- Voice: the person chants a mantra 4 times to teach it. Patterns are matched on the device, nothing is recorded. The listener needs both ears (see voice.js): with only the noise-adjusted one, chanting straight after Start or without gaps counted 3 of 14.
- Backup on Android: the person picks a place once on Android's own save screen (Google Drive is one of them), then the app rewrites that one file when it is left. The place is stored in prefs `MalaLocal`, which Android's backup leaves out.
- Festival dates follow the common Smarta calendars. Published lists differ by a day for Govardhan 2026, Ram Navami 2026 and Janmashtami 2027.
- Contact address for the app, policy and listing: japamala108.app@gmail.com. Never use the owner's own address.

## Screen
- Names (owner, 30 Dec 2026): Bhagwan Ram, Bhagwan Shiva, Bhagwan Krishna, Maa, Hanuman ji, Ganesh ji, in both languages, never the bare name or Lord. Temple and place names stay as they are.
- Hanuman ji (owner, 30 Dec 2026): the owner first asked for no monkey look, then sent the paintings that are right: the vanara face kept, but noble, calm and strong, broad gentle mouth, white fur or beard, a powerful body, in dhyan with राम around Him or crowned under the banyan. Use `hface`, `hcrown`, `hbody` in scenes2.js. No small kneeling figures, never funny or cute.
- Seva (owner's idea, 30 Dec 2026): the app asks for no money. The last words in Settings (`#seva`), and the last day of a sankalp, ask people to feed someone, help a child go to school or make someone smile. Never a payment or a link to a charity there.
- Portrait only on Android. The main screen must fit without scrolling from 320x515 up, in both languages. Short screens shrink the mala.
- The owner wants this screen calm: only the mantra (once, in one language), the mala, malas today and lifetime, Undo, Voice, Dhyan and a menu (Chant with eyes closed, Reset). Dhyan (ध्यान) is the owner's name for the breathing with the diya; it was put on this screen on 30 Dec 2026 so people find it. Do not add things to it. Panchang on home is off unless turned on in Settings (`homep`).
- Dhyan page: gold lotus petals behind the flame (`lotus()`) open with the breath in and close with the breath out. The owner picked this on 30 Dec 2026 over So Ham and an Om. The same day the owner asked for a picture for each devotion in front of the lotus (`dhyan.js`): Shiva Shakti, Vishnu Lakshmi, Maa (Bengal-style eyes), Shri Ram, Krishna, Hanuman ji. It goes with the mantra, Shiva for all others because Dhyan is mostly Shiva, and the arrows on the start page change it (`dimg`, empty = with the mantra). All are our own drawings. Do not copy Isha's Dhyanalinga. test/dhyan.py checks them.
- Panchang: Rahu Kaal in a soft box, the five main things as they are now, the rest folded. It opens with one thin gold line from sunrise to sunset (`skyArc`): the sun where it is now, Rahu Kaal marked, the real moon. The owner found zodiac wheels and busy scenes too heavy, so keep it this simple.
- Vrat page: the owner wants text with one small drawing in the top card only (`vsym`: chakra, trishul, diya or the moon of that night).
- The top card there also shows the tithi, when to break the fast, how many people keep it (`HOW`, always "many", never a rule) and whose date it is. A tap on any date opens that day's sunrise, sunset, tithi, nakshatra and yoga for the chosen city (`vday`). The subtitle is in the owner's words.
- Beads must look different from each other even at 0, before any are chanted (owner, 30 Dec 2026): own colour and own shape for each. The temple bell is one soft ring, so that nobody is startled. It is a real Indian temple bell: the owner said a bell made from plain tones sounded like a church bell, and Hindus would mind.
- Settings order: what people change most comes first (language, mantra, sound and vibration, reminders, panchang). Buttons there, in History and in Sankalp stand in even rows. `sound` in the settings is both, tick, bell or off, see test/sound.py;, then backup and looks. The gallery shows a few wallpapers and Show all wallpapers opens the rest.
- Colours (Settings): From wallpaper, Dark temple, Warm temple, Light temple (`THEMES`). Light temple (30 Dec 2026, on trial) turns the colour names in index.html (`--w`, `--on`, `--sh`, `--gold`...) around; use those names, never plain white, for lines and boxes. Dhyan and the dimmed screen stay dark, and the widget stays dark too. A theme keeps the chosen wallpaper and tones it (`#wall::after`).
- Region (Settings, `region`, off as All India): regional new year and festivals in the list (`extra`), one line on the Panchang page (`regional`) and the lunar month style. It never changes the place: Sydney stays Sydney. Month rules are from the Government of India's Positional Astronomy Centre, dates checked in test/regions.js. Left out because published calendars disagree: day numbers for Kerala and Bengal, Panguni Uthiram, Thiruvathira. Do not add a rule without published dates to test it.
- Dhyan: our own reminders wait while a session runs. There is no switch on purpose: the owner worried people forget to turn reminders on again. The app saves the session's end time (`quiet` in MalaPlugin), and build-www.py adds a check to the reminder library that sets a reminder due before then to that time. It comes when the session ends, or at that time if the app was closed. Tried on a virtual phone, see phone.mjs.
- Panchang page: when a big festival is within 30 days (Maha Shivaratri 40, and it goes first), one card invites to a sankalp of its mantra until that day (`festCard`, list `BIG`). Never a notification. "Not now" puts it away for that festival. See test/festival-sankalp.py.
- Mantra menu (owner, 30 Dec 2026): Your mantras, then Choose another mantra with search and groups first, then Add my own and Several together. Say mantra, not list, unless it is a set. The Hindi Edit button is सुधारें, because बदलें reads as Change mantra.
- Tapping the mantra shows the other language and the meaning. The arrow under it opens the lists. Long mantras show their full words in place of the name, except on short phones.
- Beads (`AT` in app.js): bead 1 and 108 stand beside the guru bead, the same on both sides, and the larger beads 27, 54 and 81 exactly left, top and right. At 108 no bead is drawn large, so the mala looks as it did at the start (owner, 30 Dec 2026).
- When a mala is finished the guru bead glows softly until the next chant (`glow`, class `done`), the owner's idea.
- After 5 finger or voice counts everything but the mala, count and mantra fades (class `calm`). A tap beside the mala, a minute's pause or a finished sankalp brings it back, and that tap never presses a button.
- Letters follow the phone's own letter size up to 1.5 times (MainActivity.onResume). `letters()` in app.js then sets the class `big`.
- On Android counts are saved within 0.8 seconds even during nonstop chanting, because the phone can close the app at any time.
- The widget sets its own alarm for midnight, so it goes back to 0 with the app closed.

## Counting and reminders
- The lifetime number a person types is the whole number. `carry` is that number minus what this app counted, so nothing is added twice. Lifetime goal `target` 0 means no limit.
- Lists are shown with the most regular first (days in the last 30).
- While Voice is listening, a tap on the mala counts too, and keeps the listening on.
- A count is one finger touching the mala (up to a little outside the beads) and lifting. Swipes, second fingers, taps beside the mala and a bounce within 100 ms do not count. With the screen dimmed, anywhere counts, for chanting with eyes closed.
- Malas from real beads are added in History, not on the main screen.
- Android sets one alarm per day for 60 days (ids 1000 up for the daily reminder, 2000 up for the evening check) and renews them when the app opens. Once any sankalp for the day is complete, today's evening check is dropped. The daily reminder always rings.
- Reminders in Settings are switches (green on, grey off) with the state in words under each: `renderNext()` says when it rings next and, in amber, why not today. Every change saves by itself and says "Saved" with the next time. There is no Save button.
- Time, days, sound and "Will it ring?" only show while a reminder is on (30 Dec 2026), so Settings stays short.
- There is one daily reminder. "Remind me again if I haven't finished" (`nEve`, `etime`) sits under it, off for new people, and only shows once the daily one is on. Turning the daily one off turns both off. The messages are the lists DAY and EVENING in native.js, with Hindi in hindi.js. The owner's word for the practice is Naam Jap (नाम जप); mala is the 108. Never blame anyone for a missed day.
- A time set, or a switch turned on, within the current minute rings after 2 seconds (`soon` in native.js). Before, it moved to tomorrow without a word.
- "Send a test in 1 minute" uses alarm id 3000 and says afterwards if it arrived. The list under it comes from `guard` in MalaPlugin (notifications, channel, exact alarms, silent, Do Not Disturb, battery) and Fix opens the right phone page. "Play the reminder sound" plays it at the notification volume, not the media volume, and says how loud. `lastCame()` says when the last one came and how late.
- Android gives new installs no permission for exact alarms ("Alarms & reminders"), and then a reminder can come up to an hour late. The app says so in amber, asks with `askAlarm()`, and sets every alarm again as exact when the person comes back (`exact` is part of `keyOf`). USE_EXACT_ALARM is not an option: Google Play keeps it for alarm and calendar apps.
- The daily reminder, the second one and the test (ids 1000 to 3999) are set with `setAlarmClock` (one change to the reminder library, see build-www.py), because Android never moves such an alarm. The phone may show its small alarm sign. `japa.due1000` and `japa.due2000` hold what was set; `missing()` in native.js uses them, so a late reminder comes when the app is opened (up to 10 minutes) and is never thrown away. `rang` in MalaPlugin says when the last one of each kind came and what became of its sound; Settings shows it. Test: test/late.py.
- New alarms are set before leftover ones are removed (`put`), so there is never a moment without an alarm.
- Oppo (ColorOS): Settings, Apps, App management, Japa Mala, Battery usage, Allow background activity. Older ones also have Auto launch.
- The shankh has two ways (30 Dec 2026). First the phone plays it as the notification's own sound (channel `japa-conch-2`, res/raw/conch.mp3 and the same file in app/conch.js; the bell `japa-bell-2`). build-www.py adds one line to the reminder library, which tells `Conch.Ring` after showing a notification. With the "Alarms & reminders" permission Ring listens for 1.6 seconds if a notification sound is playing, and if not (Oppo can start an app with "Set as silent" on) the app plays it itself at the alarm volume (`Conch.java`, service type systemExempted, which Android allows with that permission; a mediaPlayback one would need a form and a video for Google Play). Do not go back to only the app's own sound: in test 5 two daily reminders were silent on the owner's Oppo, although the 1-minute test sounded. It stays quiet on silent, vibrate, Do Not Disturb and during a call. The small letters after "Last reminder came" are the phone's own numbers (`numbers`): who played, c category, r ringer, m mode, n notification and a alarm volume.
- "No sound, only vibration" is channel `japa-still`, the phone's own sound `japa-2`. Only the channel in use is kept. Channels without the 2 had no vibration and are deleted on opening, `japa-shankh` and `japa-bell` too. Android never changes the sound of a channel that exists, so a new sound needs a new channel id.
- The recording is tagged "SOUNDWAVE PRODUCTION KOTA ... Free Use" and comes from https://youtu.be/7JLJPuSDuVM. Permission is unconfirmed: no licence was found. The owner was told and chose to use it on 29 Dec 2026. It is credited under About. If the maker objects, empty CONCH and the app falls back to the phone's sound.
- Days in a row count any chanting in any mantra. Days left out of the reminders never break the run.
- Maa Durga, Chamunda and Kali mantras use the three eyes (Durga is called Tryambake, the three-eyed). All symbols are original drawings. Do not use photos of deities from the web, because of copyright on the Play Store. The five pictures in app/gods/ are the owner's own, see scenes3.js above.

## Saving
- Counts are kept as a saved copy plus unsaved changes. The app reads the saved copy again before every save, so two devices do not overwrite each other. Do not remove that step.
- Restoring a backup keeps the higher count for each day. Counts are matched by the mantra's name, never by its id, because every new install starts with id m1. On an app with nothing counted yet, settings come back too.
- A total from another app is kept as `carry` on the mantra and added to the lifetime count only.
- Test copies are signed with android/app/test-only.keystore so they install over each other. It is not the upload key and is worth nothing to anyone else.
- Android: SharedPreferences, copied by Android's own backup to the person's Google account.

## Still to do
- [x] Reminders with sound on a real Oppo, on time (test 6)
- [ ] The same after a night and a restart on the Oppo
- [ ] Voice counting on a real phone with a real voice
- [ ] Backup to a real Google Drive from the app
- [ ] A fluent reader to check app/hindi.js
- [ ] A pandit to check the mantra list
- [ ] Google Drive and Calendar buttons in the web version, tried with a real account
- [x] Privacy policy and terms: https://vko3.github.io/japa-mala-app/privacy.html and terms.html, in their own public repository vko3/japa-mala-app. Linked under About and Privacy. The uploaded test (versionCode 4) still links to the older /japa-mala/ pages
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
| 2 Jan 2027 | Voice in a set showed only one mantra at a time and didn't follow a changed order (owner) | One Start for the whole set, two simple pages. Checked with seven mantras in three computer voices |
| 29 Dec 2026 | Voice taught, then no chant counted (owner, Mac preview) | Listener lost its way when chanting began at once or had no gaps. Fixed, checked with computer voices, not yet on the owner's voice |
| 29 Dec 2026 | Main screen buttons slid under the menu on small phones, words overlapped at the largest letter size | Fixed in 1.2, checked on six screen sizes |
| 29 Dec 2026 | Last chants could be lost if the phone closed the app during fast chanting | Fixed in 1.2, see person.mjs |
| 29 Dec 2026 | Widget could show yesterday's count for up to an hour after midnight | Fixed in 1.2, see person.mjs |
| 29 Dec 2026 | "App not installed" when putting 1.2 over the first 1.0 test copy (owner, Oppo) | The 1.0 copy had another signing key. Save a copy, uninstall it, install 1.2, restore |
| 29 Dec 2026 | Virtual phone twice said the app was not responding while opening | App and Android's own Home screen both waited for the virtual phone's graphics, no app code involved. Watch for it on a real phone |
| 29 Dec 2026 | Reminder did not go off (owner, Oppo): today had no tick, then a time set in the same minute | It had moved to the next day without saying so. Fixed, see the reminder checks in person.mjs. At 10:17 pm both reminders arrived on the Oppo |
| 29 Dec 2026 | Reminder set for 10:25 pm had not come at 10:26 (owner, Oppo) | Most likely the missing Alarms & reminders permission. Allowing it later did not change alarms already set, which was a bug. Fixed, not yet confirmed on the Oppo |
| 29 Dec 2026 | Reminders for 10:40 pm came at about 10:42 without sound (owner, Oppo, Bluetooth connected, ringer on) | Cause not known yet. New category with vibration, a button that plays the sound at the notification volume, notes for silent, vibrate and Bluetooth |
| 29 Dec 2026 | Virtual phone: with background use not allowed no reminder came, and the app still said all was well | Android holds back every alarm of such an app. The app now says so in amber with a Fix button (`held` in guard). Not known if this is what happened on the Oppo |
| 29 Dec 2026 | Reminder buttons looked the same on and off (owner, Oppo) | Fixed, now switches |
| 30 Dec 2026 | Virtual phone, Android 14: the app closed by itself within seconds of opening, when Google Play services restarted | Not our app: test/bare, an app that is nothing but one page, is closed the same way, by the WebView from May 2023 on that virtual phone. Android 15 and 16 with newer WebViews keep both open. No count is lost. The app also no longer asks Play services for an emoji font it never used (AndroidManifest.xml). Test: part `start` in person.mjs |
| 30 Dec 2026 | Test 4 on the owner's Oppo, Bluetooth on: the 1-minute test (9:11 am) and the daily reminder (9:15 am) came, without sound. The app's own checks said all allowed | Found: ColorOS had "Set as silent" on for the app and both reminder categories, and the app could not see it. It now tells Oppo, realme and OnePlus owners (`oppo`, `muted` in guard) and asks "Did you hear it?" after the test (`heard()`). After turning it off the 9:40 am reminder played the shankh, the one at 9:39 did not (reason not known). Now the app plays it itself, tried on virtual phones only |
| 30 Dec 2026 | Preview on a Mac: the trishul wallpaper lost its top and the damru lay under the mala (owner) | Pictures were fixed to the bottom of the screen whatever its shape. Fixed with `place()` and `frame()`, test/placement.py |
| 30 Dec 2026 | Virtual phone, Android 16: of two reminders in the same minute only the second stayed on the screen | The sound service took the second as its own notice and Android removed the first. Fixed in Conch.java, part `ring1b` in person.mjs |
| 30 Dec 2026 | Dimmed chanting: the button to leave it lay over the mantra, and it was offered on the breathing page, where it made no sense (owner) | Fixed, now "Chant with eyes closed" in the menu |
| 30 Dec 2026 | Before sunrise the Panchang page showed the tithi, nakshatra, yoga and karana that begin the day at sunrise, not the ones running at that moment (found by test/city.py) | Fixed with `nowDay()`: before sunrise the top of the page uses the list of the day before. test/pages.py opens the page at 5:00, 4:45 and 0:20 am |
| 30 Dec 2026 | Wallpaper Krishna and Arjuna looked poor: the horses like dogs, the figures one dark shape (owner) | Drawn again in colour. The one-colour figures of Hanuman (two wallpapers), Shiva on Kailash and Murudeshwar too. `kneel` and `shivaji` in scenes.js are shared. New figures: colour with a thin line, not dark shapes |
| 30 Dec 2026 | Virtual phone shut down while wallpapers or the gallery were shown (Android 15 and 16) | Not our app: the drawing thread of the virtual phone's own program crashes on the build machine (`RenderThread segfault` in dmesg), at another wallpaper each time, with old and new pictures and without any blur. Settled the same evening: with the virtual phone's other ways to draw (`-gpu swangle_indirect`, `guest`, `lavapipe`) all 55 wallpapers and the gallery passed 5 of 5 runs, and the app used about 100 MB. night.yml and person.yml now use swangle_indirect |
| 30 Dec 2026 | Reminder set for 6:20 pm came at 6:21 (owner, Oppo, Bluetooth on, ringer on, no amber warning, so exact alarms were allowed) | Most likely ColorOS moves ordinary exact alarms. Now set like a clock app's alarm, not yet confirmed on the Oppo. Found on the way: opening the app while a reminder was late threw it away. Fixed |
| 30 Dec 2026 | Test 5: reminders at 8:25 pm and, with Bluetooth off, 8:30 pm came without the shankh (owner, Oppo, ringer on) | A little later the 1-minute test did sound, after the owner had been asked to turn up the alarm volume. So most likely that volume was too low, or the closed app was not allowed to sound (not known). The 9:00 pm daily reminder, most likely still test 5, then came on time and worked. Now the phone plays it first and the app only if the phone does not. Confirmed on the Oppo with test 6: the 1-minute test and the 9:15 pm daily reminder both sounded |
| 30 Dec 2026 | A tap on a switch under a short message ("Saved...") did nothing until the message went away (found by the reminder tests on the virtual phone) | Fixed, taps go through the message. Its Undo button still works |
| 30 Dec 2026 | The whole app could slide up by up to 73 px on small phones and stay there, with a strip of wallpaper under the menu (seen in the pictures of the virtual phone tests) | The wallpaper is taller than the screen, and `overflow:hidden` still lets a focused box or scrollIntoView move the frame. Fixed with `overflow:clip` on `#app` and `#wall`, check in test/taps.py |

When a bug is found, add a row here with the phone model, what was tapped and what happened.
