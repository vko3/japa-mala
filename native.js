// Android layer. Gives the shared app its storage, sharing, reminders, location and back button.
// Loaded before the app's own scripts; the web version does not include this file.
(function () {
  const cap = window.capacitorExports, reg = n => cap.registerPlugin(n);
  const Preferences = reg('Preferences'), Notify = reg('LocalNotifications'), Geo = reg('Geolocation'), Files = reg('Filesystem'), Share = reg('Share'), App = reg('App'), Awake = reg('KeepAwake');
  const KEY = 'japa.data';
  document.documentElement.classList.add('native');

  /* storage: Android SharedPreferences, which Android's own backup copies to the person's Google account */
  let data = null, subs = [];
  const snap = () => ({ exists: !!data, data: () => data, metadata: { fromCache: false, hasPendingWrites: false } });
  const loaded = Preferences.get({ key: KEY }).then(r => { if (r.value) data = JSON.parse(r.value); });
  const doc = {
    get: async () => { await loaded; return snap(); },
    set: async d => { await loaded; const t = JSON.stringify(d); await Preferences.set({ key: KEY, value: t }); data = JSON.parse(t); subs.forEach(f => f(snap())); },
    onSnapshot: (f, bad) => { subs.push(f); loaded.then(() => f(snap()), e => bad && bad(e)); return () => { subs = subs.filter(x => x !== f); }; }
  };
  const downloads = {
    save: async ({ filename, data }) => {
      const w = await Files.writeFile({ path: filename, data, directory: 'CACHE', encoding: 'utf8' });
      await Share.share({ title: filename, files: [w.uri], dialogTitle: 'Save your copy' });
    }
  };
  window.claude = { use: async n => ({ db: { doc: () => doc }, user: { id: async () => 'me' }, downloads })[n] || null };

  /* keep the screen on during the diya and dimmed chanting */
  try { Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { await Awake.keepAwake(); return { release: () => Awake.allowSleep() }; } } }); } catch (e) {}

  /* reminders */
  const DAILY = 1, EK = 100, EKN = 12;
  let api = null, chain = Promise.resolve(), later;
  const allowed = async ask => { let p = await Notify.checkPermissions(); if (p.display !== 'granted' && ask) p = await Notify.requestPermissions(); return p.display === 'granted'; };
  // Android fixes a channel's sound when it is made, so the conch and the phone's own sound each have a channel
  const channel = async () => {
    const conch = !!window.CONCH && api.S.meta.set.nsound !== 'phone', id = conch ? 'japa-conch' : 'japa';
    await Notify.createChannel({ id, name: conch ? 'Reminders with conch' : 'Reminders with your phone\'s sound', importance: 4, visibility: 1, ...(conch ? { sound: 'conch.mp3' } : {}) }); return id;
  };
  const drop = ids => Notify.cancel({ notifications: ids.map(id => ({ id })) });
  const ekIds = Array.from({ length: EKN }, (_, i) => EK + i);
  // Each day gets its own alarm, so messages vary and a day that is already done can be skipped. Two months are set at a time, and opening the app renews them.
  const AHEAD = 60, MORN = 1000, EVE = 2000, ids = b => [...(b === MORN ? [DAILY] : []), ...Array.from({ length: AHEAD }, (_, i) => b + i)];
  const MORNING = [
    ['Ready to connect to the divine?', 'Spend a few moments in bliss.'],
    ['Time for your japa', 'Sit comfortably, take a slow breath and begin.'],
    ['Your mala is waiting', 'One bead at a time.'],
    ['A quiet moment for you', 'Leave everything else for a few minutes and chant.'],
    ['Begin with the divine name', 'Even one mala is a good start.'],
    ['Come, sit for a while', 'Your mantra is here whenever you are ready.'],
    ['Pause and remember', 'A few minutes of japa, just for you and the divine.'] ];
  const EVENING = [
    ['Have you done your daily chant today?', 'There is still time for a mala.'],
    ['Have you done your daily chant today?', 'A few quiet minutes before the day ends.'],
    ['End the day with the divine', 'Even one mala is enough tonight.'],
    ['Have you done your daily chant today?', 'Sit for a moment and begin with one bead.'] ];
  async function setDays(base, time, list, ask) {
    const [h, mi] = time.split(':').map(Number), out = [], done = api.doneToday(), run = api.streak(), t = api.today(), channelId = await channel();
    for (let i = 0; i < AHEAD; i++) {
      const k = api.addDays(t, i), [y, m, d] = k.split('-').map(Number), at = new Date(y, m - 1, d, h, mi, 0); if (!api.planned(k) || at <= new Date() || (i === 0 && done)) continue;
      let [title, body] = list[Math.floor(Date.UTC(y, m - 1, d) / 864e5) % list.length]; if (i === 0 && base === EVE && run > 1) body = 'You have chanted ' + run + ' days in a row. Keep it going with a mala.';
      out.push({ id: base + i, channelId, title, body, schedule: { at, allowWhileIdle: true } });
    }
    // ask for exact alarms only when the person presses the button, not each time the app opens
    const isExactNotification = ask || (await Notify.checkExactNotificationSetting()).exact_alarm === 'granted';
    await drop(ids(base)); if (out.length) await Notify.schedule({ notifications: out.map(n => ({ ...n, isExactNotification })) });
  }
  const setDaily = ask => setDays(MORN, api.S.meta.set.rtime || '06:00', MORNING, ask), setEvening = ask => setDays(EVE, api.S.meta.set.etime || '20:30', EVENING, ask);
  async function setEkadashi() {
    const channelId = await channel(), out = []; await drop(ekIds);
    for (const v of api.upcoming('ekadashi').slice(0, EKN)) {
      const k = api.vdate(v), [y, m, d] = api.addDays(k, -1).split('-').map(Number), at = new Date(y, m - 1, d, 20, 0, 0);
      if (at > new Date()) out.push({ id: EK + out.length, channelId, title: 'Tomorrow is ' + v.name, body: 'Fast on ' + api.dshort(k) + '. Break it ' + api.parTxt(v) + ', ' + api.city().name + '.', schedule: { at, allowWhileIdle: true }, isExactNotification: false });
    }
    if (out.length) await Notify.schedule({ notifications: out }); return out.length;
  }
  const labels = () => { const s = api.S.meta.set; document.getElementById('rday').textContent = s.nDaily ? 'Turn off daily reminder' : 'Turn on daily reminder'; document.getElementById('reve').textContent = s.nEve ? 'Turn off evening check' : 'Turn on evening check'; document.getElementById('rek').textContent = s.nEk ? 'Turn off Ekadashi reminders' : 'Turn on Ekadashi reminders'; };
  const press = async (btn, f) => { btn.disabled = true; try { await f(); } catch (e) { api.msg('That reminder couldn\'t be set. Check that notifications are allowed for this app in your phone\'s settings.'); } btn.disabled = false; labels(); };

  // reminder changes run one after another, so an update and a press never set the same alarm twice
  const inTurn = f => { const r = chain.then(f); chain = r.catch(() => {}); return r; };
  async function toggle(a, key, base, set, off, on) {
    if (a.S.meta.set[key]) { a.setMeta(m => m.set[key] = 0); await inTurn(() => drop(ids(base))); a.msg(off); return; }
    if (!await allowed(true)) { a.msg('Notifications are off for this app. Turn them on in your phone\'s settings, then try again.'); return; }
    await inTurn(() => set(true)); a.setMeta(m => m.set[key] = 1); a.msg(on());
  }

  window.NATIVE = {
    start(a) { api = a; labels(); refresh(); },
    changed() { if (!api) return; clearTimeout(later); later = setTimeout(refresh, 1500); },
    daily: (a, btn) => press(btn, () => toggle(a, 'nDaily', MORN, setDaily, 'Daily reminder is off.', () => 'You\'ll be reminded ' + a.daysText() + ' at ' + a.S.meta.set.rtime + '.')),
    evening: (a, btn) => press(btn, () => toggle(a, 'nEve', EVE, setEvening, 'Evening check is off.', () => 'I\'ll check ' + a.daysText() + ' at ' + a.S.meta.set.etime + ', only if your sankalp isn\'t complete.')),
    ekadashi: (a, btn) => press(btn, async () => {
      if (a.S.meta.set.nEk) { a.setMeta(m => m.set.nEk = 0); await inTurn(() => drop(ekIds)); a.msg('Ekadashi reminders are off.'); return; }
      if (!await allowed(true)) { a.msg('Notifications are off for this app. Turn them on in your phone\'s settings, then try again.'); return; }
      const n = await inTurn(setEkadashi); a.setMeta(m => m.set.nEk = 1); a.msg('On for the next ' + n + ' Ekadashis, at about 8 pm the evening before. Opening the app keeps this going.');
    }),
    async where() { let p; try { p = await Geo.getCurrentPosition({ enableHighAccuracy: false, timeout: 20000, maximumAge: 3600000 }); } catch (e) { window.LOCERR = (e.code || '') + ' ' + e.message; throw e; } return { lat: p.coords.latitude, lon: p.coords.longitude }; }
  };
  // keep scheduled reminders in step with the chosen times, days, today's chanting, place and calendar
  let last = '';
  function refresh() {
    clearTimeout(later); if (!api) return;
    inTurn(async () => {
      const s = api.S.meta.set, key = JSON.stringify([s.nDaily, s.rtime, api.rdays(), api.doneToday(), s.nEve, s.etime, s.nEk, s.nsound, s.city, s.trad, new Date().toDateString()]);
      if (key === last || (!s.nDaily && !s.nEve && !s.nEk)) return;
      if (!await allowed(false)) return; if (s.nDaily) await setDaily(false); if (s.nEve) await setEvening(false); if (s.nEk) await setEkadashi(); last = key;
    }).catch(() => {});
  }
  App.addListener('backButton', () => { if (!api || !api.back()) App.minimizeApp(); });
  App.addListener('appStateChange', e => { refresh(); });
})();
