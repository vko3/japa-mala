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
  const CH = 'japa', DAILY = 1, EK = 100, EKN = 12;
  let api = null, chain = Promise.resolve(), later;
  const allowed = async ask => { let p = await Notify.checkPermissions(); if (p.display !== 'granted' && ask) p = await Notify.requestPermissions(); return p.display === 'granted'; };
  const channel = () => Notify.createChannel({ id: CH, name: 'Japa and Ekadashi reminders', importance: 4, visibility: 1 });
  const drop = ids => Notify.cancel({ notifications: ids.map(id => ({ id })) });
  const ekIds = Array.from({ length: EKN }, (_, i) => EK + i);
  async function setDaily(ask) {
    const s = api.S.meta.set, [hour, minute] = (s.rtime || '06:00').split(':').map(Number);
    await channel(); await drop([DAILY]);
    // ask for exact alarms only when the person presses the button, not each time the app opens
    await Notify.schedule({ notifications: [{ id: DAILY, channelId: CH, title: 'Time for japa', body: api.nameOf(api.cur()), schedule: { on: { hour, minute }, allowWhileIdle: true }, isExactNotification: ask || (await Notify.checkExactNotificationSetting()).exact_alarm === 'granted' }] });
  }
  async function setEkadashi() {
    await channel(); await drop(ekIds); const out = [];
    for (const v of api.upcoming('ekadashi').slice(0, EKN)) {
      const k = api.vdate(v), [y, m, d] = api.addDays(k, -1).split('-').map(Number), at = new Date(y, m - 1, d, 20, 0, 0);
      if (at > new Date()) out.push({ id: EK + out.length, channelId: CH, title: 'Tomorrow is ' + v.name, body: 'Fast on ' + api.dshort(k) + '. Break it ' + api.parTxt(v) + ', ' + api.city().name + '.', schedule: { at, allowWhileIdle: true }, isExactNotification: false });
    }
    if (out.length) await Notify.schedule({ notifications: out }); return out.length;
  }
  const labels = () => { const s = api.S.meta.set; document.getElementById('rday').textContent = s.nDaily ? 'Turn off daily reminder' : 'Turn on daily reminder'; document.getElementById('rek').textContent = s.nEk ? 'Turn off Ekadashi reminders' : 'Turn on Ekadashi reminders'; };
  const press = async (btn, f) => { btn.disabled = true; try { await f(); } catch (e) { api.msg('That reminder couldn\'t be set. Check that notifications are allowed for this app in your phone\'s settings.'); } btn.disabled = false; labels(); };

  window.NATIVE = {
    start(a) { api = a; labels(); refresh(); },
    changed() { if (!api) return; clearTimeout(later); later = setTimeout(refresh, 1500); },
    daily: (a, btn) => press(btn, async () => {
      if (a.S.meta.set.nDaily) { await drop([DAILY]); a.setMeta(m => m.set.nDaily = 0); a.msg('Daily reminder is off.'); return; }
      if (!await allowed(true)) { a.msg('Notifications are off for this app. Turn them on in your phone\'s settings, then try again.'); return; }
      await setDaily(true); last = ''; a.setMeta(m => m.set.nDaily = 1); a.msg('You\'ll be reminded every day at ' + a.S.meta.set.rtime + '.');
    }),
    ekadashi: (a, btn) => press(btn, async () => {
      if (a.S.meta.set.nEk) { await drop(ekIds); a.setMeta(m => m.set.nEk = 0); a.msg('Ekadashi reminders are off.'); return; }
      if (!await allowed(true)) { a.msg('Notifications are off for this app. Turn them on in your phone\'s settings, then try again.'); return; }
      const n = await setEkadashi(); a.setMeta(m => m.set.nEk = 1); a.msg('On for the next ' + n + ' Ekadashis, at about 8 pm the evening before. Opening the app keeps this going.');
    }),
    async where() { let p; try { p = await Geo.getCurrentPosition({ enableHighAccuracy: false, timeout: 20000, maximumAge: 3600000 }); } catch (e) { window.LOCERR = (e.code || '') + ' ' + e.message; throw e; } return { lat: p.coords.latitude, lon: p.coords.longitude }; }
  };
  // keep scheduled reminders in step with the chosen time, mantra, place and calendar
  let last = '';
  function refresh() {
    chain = chain.then(async () => {
      const s = api.S.meta.set, key = JSON.stringify([s.nDaily, s.rtime, api.nameOf(api.cur()), s.nEk, s.city, s.trad, new Date().toDateString()]);
      if (key === last || (!s.nDaily && !s.nEk)) return; last = key;
      if (!await allowed(false)) return; if (s.nDaily) await setDaily(false); if (s.nEk) await setEkadashi();
    }).catch(() => {});
  }
  App.addListener('backButton', () => { if (!api || !api.back()) App.minimizeApp(); });
  App.addListener('appStateChange', e => { if (e.isActive && api) refresh(); });
})();
