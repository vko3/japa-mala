// Android layer. Gives the shared app its storage, sharing, reminders, location and back button.
// Loaded before the app's own scripts; the web version does not include this file.
(function () {
  const cap = window.capacitorExports, reg = n => cap.registerPlugin(n);
  const Preferences = reg('Preferences'), Notify = reg('LocalNotifications'), Geo = reg('Geolocation'), Files = reg('Filesystem'), Share = reg('Share'), App = reg('App'), Awake = reg('KeepAwake'), Mala = reg('Mala');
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
  let api = null;
  const TEST = 3000, DAILY = 1, EK = 100, EKN = 12, FE = 300, FEN = 30;
  const tr = t => api ? api.T(t) : t;
  let chain = Promise.resolve(), later;
  const allowed = async ask => { let p = await Notify.checkPermissions(); if (p.display !== 'granted' && ask) p = await Notify.requestPermissions(); return p.display === 'granted'; };
  // Android fixes a channel's sound when it is made, so the conch and the phone's own sound each have a channel
  const channel = async () => {
    const want = api.S.meta.set.nsound, bell = want === 'bell' && !!window.BELL, ours = bell || (!!window.CONCH && want !== 'phone' && want !== 'none'), id = want === 'none' ? 'japa-still' : !ours ? 'japa-2' : bell ? 'japa-bell-2' : 'japa-conch-2', name = tr(want === 'none' ? 'Reminders without sound' : bell ? 'Reminders with a temple bell' : ours ? 'Reminders with conch' : 'Reminders with your phone\'s sound');
    if (!channel.tidy) { channel.tidy = true; for (const old of ['japa-conch', 'japa']) await Notify.deleteChannel({ id: old }).catch(() => {}); } // made without vibration, and a channel can't be changed later
    // the notification brings the sound. If a phone keeps it silent (Oppo can), the app plays it itself, see Conch.java
    if (id === 'japa-still') { await Mala.category({ id, name }); return id; }
    await Notify.createChannel({ id, name, importance: 4, visibility: 1, vibration: true, ...(ours ? { sound: bell ? 'bell.mp3' : 'conch.mp3' } : {}) }); return id;
  };
  const drop = ids => Notify.cancel({ notifications: ids.map(id => ({ id })) });
  const ekIds = Array.from({ length: EKN }, (_, i) => EK + i);
  // Each day gets its own alarm, so messages vary and a day that is already done can be skipped. Two months are set at a time, and opening the app renews them.
  const AHEAD = 60, MORN = 1000, EVE = 2000, ids = b => [...(b === MORN ? [DAILY] : []), ...Array.from({ length: AHEAD }, (_, i) => b + i)];
  // short and warm, never blaming. The first line changes with the time of day the person picked
  const DAY = [
    ['Ready to connect to the divine?', 'Spend a few moments in bliss.'],
    ['Time for Naam Jap', 'Sit comfortably, take a slow breath and begin.'],
    ['The world can wait', 'Five quiet minutes for Naam Jap.'],
    ['Come, sit for a while', 'One bead is enough to begin.'],
    ['Pause. Breathe. Chant.', 'A few minutes of Naam Jap, just for you and the divine.'],
    ['Your Naam Jap is waiting', 'Your mantra is here whenever you are ready.'] ];
  const DAWN = ['Begin the day with the Name', 'A few minutes of Naam Jap before the day begins.'], DUSK = ['Let the day go', 'Sit for a while and take the Name.'], NOON = ['Take the Name', 'A few quiet minutes in the middle of the day.'];
  const morning = t => { const h = +t.split(':')[0]; return [...DAY, h < 11 ? DAWN : h < 17 ? NOON : DUSK]; };
  // the second reminder, only when the day's sankalp is not complete
  const EVENING = [
    ['Still time for Naam Jap', 'A few beads are enough today.'],
    ['Your Naam Jap is waiting', 'Pick up where you left off.'],
    ['End the day in peace', 'Sit for a few minutes and take the Name.'],
    ['Have you done your Naam Jap today?', 'There is still time for a mala.'] ];
  // soon: the person has just set this time or pressed the button. If it is the current minute, it rings straight away instead of tomorrow
  let soon = {};
  // what was set, so a reminder the phone is late with is never thrown away, and Settings can say if one did not come. t: its time, from: the first one set at that time
  const dueKey = b => 'japa.due' + b, dueOf = b => { try { return JSON.parse(localStorage.getItem(dueKey(b))); } catch (e) { return null; } };
  const zone = () => new Date().getTimezoneOffset(), setDue = (b, t, from, fresh) => { const o = dueOf(b); try { if (!from) localStorage.removeItem(dueKey(b)); else if (fresh || o?.t !== t || o.z !== zone() || o.from > from) localStorage.setItem(dueKey(b), JSON.stringify({ t, from, z: zone() })); } catch (e) {} };
  // the time of today's reminder if it is past, was set, and has not come. rang: what the phone wrote down
  function missing(b, rang) {
    const s = api.S.meta.set, t = b === EVE ? s.etime || '20:00' : s.rtime || '06:00', o = dueOf(b), d = new Date(); d.setHours(...t.split(':').map(Number), 0, 0); const at = d.getTime();
    return !!rang && o?.t === t && o.z === zone() && o.from <= at && at <= Date.now() && !!s[b === EVE ? 'nEve' : 'nDaily'] && api.planned(api.today()) && !(b === EVE && api.doneToday()) && !((rang[b / 1000]?.at || 0) >= at - 5000) ? at : 0;
  }
  async function setDays(base, time, list, ask) {
    const now = ask || soon[base]; delete soon[base];
    const [h, mi] = time.split(':').map(Number), out = [], done = base === EVE && api.doneToday(), run = api.streak(), t = api.today(), channelId = await channel(), rang = await Mala.rang().catch(() => null), miss = now ? 0 : missing(base, rang); let keep = [], skip = false;
    for (let i = 0; i < AHEAD; i++) {
      const k = api.addDays(t, i), [y, m, d] = k.split('-').map(Number), at = new Date(y, m - 1, d, h, mi, 0); if (now && i === 0 && at <= new Date() && Date.now() - at < 60e3) at.setTime(Date.now() + 2000);
      // today's is overdue: up to 10 minutes late it comes now, later than that it is left with the phone
      if (i === 0 && miss === at.getTime()) { if (Date.now() - miss < 6e5) at.setTime(Date.now() + 1500); else { keep = [base]; continue; } }
      if (i === 0 && at > new Date() && (!api.planned(k) || done)) skip = true; // nothing is set for today, so nothing can be missing later
      if (!api.planned(k) || at <= new Date() || (i === 0 && done)) continue;
      let [title, body] = list[Math.floor(Date.UTC(y, m - 1, d) / 864e5) % list.length]; if (i === 0 && base === EVE && run > 1) body = 'You have chanted ' + run + ' days in a row. Keep it going with a mala.';
      out.push({ id: base + i, channelId, title: tr(title), body: tr(body), schedule: { at, allowWhileIdle: true } });
    }
    setDue(base, time, out.length ? miss || +out[0].schedule.at : 0, skip);
    await put(out.map(n => ({ ...n, isExactNotification: exact })), ids(base).filter(i => !keep.includes(i)));
  }
  // without the person's "Alarms & reminders" permission Android may bring a reminder up to an hour late
  let exact = false; const canExact = async () => { try { exact = (await Notify.checkExactNotificationSetting()).exact_alarm === 'granted'; } catch (e) {} return exact; };
  // new alarms first (setting one replaces the old one with its number), then the leftovers go, so there is never a moment without an alarm
  const put = async (out, all) => { if (out.length) await Notify.schedule({ notifications: out }); const kept = new Set(out.map(n => n.id)), rest = all.filter(i => !kept.has(i)); if (rest.length) await drop(rest); };
  const setDaily = ask => setDays(MORN, api.S.meta.set.rtime || '06:00', morning(api.S.meta.set.rtime || '06:00'), ask), setEvening = ask => setDays(EVE, api.S.meta.set.etime || '20:00', EVENING, ask);
  async function setEkadashi() {
    const channelId = await channel(), out = [];
    for (const v of api.upcoming('ekadashi').slice(0, EKN)) {
      const k = api.vdate(v), [y, m, d] = api.addDays(k, -1).split('-').map(Number), at = new Date(y, m - 1, d, 20, 0, 0);
      if (at > new Date()) out.push({ id: EK + out.length, channelId, title: tr('Tomorrow is ' + v.name), body: tr('Fast on ' + api.dshort(k) + '. Break it ' + api.parTxt(v)) + ', ' + tr(api.city().name), schedule: { at, allowWhileIdle: true }, isExactNotification: exact });
    }
    await put(out, ekIds); return out.length;
  }
  // festivals: 6 pm the evening before
  const feIds = Array.from({ length: FEN }, (_, i) => FE + i);
  async function setFestivals() {
    const channelId = await channel(), out = [];
    for (const v of api.upcoming('fest').slice(0, FEN)) {
      const [y, m, d] = api.addDays(v.date, -1).split('-').map(Number), at = new Date(y, m - 1, d, 18, 0, 0);
      if (at > new Date()) out.push({ id: FE + out.length, channelId, title: tr('Tomorrow is ' + v.name), body: tr(v.note) + (v.sug ? '. ' + v.sug : ''), schedule: { at, allowWhileIdle: true }, isExactNotification: exact });
    }
    await put(out, feIds); return out.length;
  }

  /* backup: one file, in the place the person picked. Written when they leave the app and when it opens, if anything changed since */
  let bk = false, last0 = '', busy = null;
  const sum = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return t.length + '.' + h; };
  const plain = t => t.replace(/"(saved|lastBackup)": ?("[^"]*"|\d+),?/g, ''); // the time of saving is not a change
  async function save(force) {
    if (!bk || !api || busy) return; const t = api.backup(), k = sum(plain(t)); if (!force && k === last0) return;
    busy = Mala.write({ text: t }).then(() => { last0 = k; try { localStorage.setItem('japa.bk', k); } catch (e) {} api.bkDone(true); return true; }, () => { api.bkDone(false); return false; }).finally(() => { busy = null; }); return busy;
  }
  const backupApi = {
    on: async () => { const r = await Mala.create({ name: 'Japa Mala backup.json' }); if (r.cancelled) return null; if (!(await Mala.state()).on) throw new Error('place'); bk = true; const ok = await save(true); if (!ok) { bk = false; await Mala.off(); } return { ok }; },
    off: async () => { bk = false; await Mala.off(); },
    open: async () => { const r = await Mala.open(); return r.cancelled ? null : r; },
    link: async uri => { bk = (await Mala.link({ uri })).on; if (bk) await save(true); return bk; }
  };
  try { last0 = localStorage.getItem('japa.bk') || ''; } catch (e) {}

  /* counting by voice: the phone's own microphone (Ear.java), in pieces of 64 ms. bg: this version may go on listening with another app open */
  let heardBy = null; const bytes = t => { const b = atob(t), o = new Float32Array(b.length >> 1); for (let i = 0; i < o.length; i++) { const v = b.charCodeAt(2 * i) | b.charCodeAt(2 * i + 1) << 8; o[i] = (v > 32767 ? v - 65536 : v) / 32768; } return o; };
  Mala.addListener('mic', e => heardBy?.sound(bytes(e.d))); Mala.addListener('micQuiet', e => heardBy?.quiet?.(e.on)); Mala.addListener('micEnd', e => { const h = heardBy; heardBy = null; h?.end?.(e.why); });
  const mic = {
    bg: false,
    // h: { sound, quiet, end }, keep: the words for the notification, or nothing if it should stop when the app is left
    async on(h, keep) { heardBy = h; try { const r = await Mala.micOn(keep ? { stay: true, title: tr('Counting by voice'), text: keep, stop: tr('Stop') } : {}); if (heardBy !== h && !heardBy) Mala.micOff(); return r.stay; } catch (e) { if (heardBy === h) heardBy = null; throw { name: e?.code === 'denied' ? 'NotAllowedError' : 'NotFoundError' }; } },
    off() { heardBy = null; Mala.micOff().catch(() => {}); }, say: t => Mala.micSay({ text: t }).catch(() => {}),
    // Android shows the notification only if the person allows notifications. Asked once, after the first start
    async ask() { try { if (localStorage.getItem('japa.mnote')) return; localStorage.setItem('japa.mnote', '1'); if ((await Notify.checkPermissions()).display !== 'granted') await Notify.requestPermissions(); } catch (e) {} }
  };
  Mala.micCan().then(r => { mic.bg = r.bg; document.documentElement.classList.toggle('bgmic', r.bg); }).catch(() => {});
  // taught chants are also kept beside the counts, so Android's own backup has them
  const voices = { get: async () => (await Preferences.get({ key: 'japa.voice' })).value, set: t => Preferences.set({ key: 'japa.voice', value: t }).catch(() => {}) };

  /* Home screen widget: the app prepares what it shows, in the chosen language, with enough days ahead for when the app stays closed */
  let wlast = '', wt, pics = {};
  async function symbol(k) {
    if (pics[k]) return pics[k]; const svg = window.SYMBOLS.svg(k).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" color="#f6f1e6" ').replace(/var\([^)]*\)/g, '#0d2233');
    const i = new Image(); await new Promise((r, j) => { i.onload = r; i.onerror = j; i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); }); const c = document.createElement('canvas'); c.width = c.height = 192; c.getContext('2d').drawImage(i, 0, 0, 192, 192); return pics[k] = c.toDataURL('image/png').split(',')[1];
  }
  let ahead = null; // tithi at sunrise for the next 45 days, and the days to come. Worked out again only when the day, place or language changes
  function days() {
    const c = api.city(), t = api.today(), key = [t, c.lat, c.lon, api.S.meta.set.trad, api.S.meta.set.region, tr('Settings')].join(); if (ahead?.key === key) return ahead; const tithi = {};
    for (let i = 0; i < 45; i++) { const k = api.addDays(t, i), s = api.P.sun(k, c); if (s) { const n = Math.floor(api.P.F.tithi(s.rise) / 12); tithi[k] = tr((n < 15 ? 'Shukla ' : 'Krishna ') + api.P.tithiName(n)); } }
    const list = [...api.upcoming('ekadashi').slice(0, 6).map(v => [api.vdate(v), v.name]), ...api.upcoming('fest').slice(0, 8).map(v => [v.date, v.name])].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([date, n]) => ({ date, text: tr(n) + ', ' + api.dshort(date), today: tr('Today: ' + n) }));
    return ahead = { key, tithi, days: list };
  }
  async function widget() {
    if (!api) return; const m = api.cur(), n = api.want(m), g = d => tr(n ? d + ' of ' + n + ' malas' : d === 1 ? '1 mala today' : d + ' malas today'), a = days();
    const o = { date: api.today(), name: api.nameOf(m), count: api.got(m, api.today()).toLocaleString('en-IN'), goal: g(api.malasDone(m)), goal0: g(0), bg: api.S.meta.set.theme === 'light' ? '#48190f' : api.wall().getPropertyValue('--bg').trim(), symbol: await symbol(api.symOf(api.act())), tithi: a.tithi, days: a.days }, t = JSON.stringify(o);
    if (t === wlast) return; wlast = t; await Mala.widget({ data: t });
  }
  const showWidget = ms => { clearTimeout(wt); wt = setTimeout(() => widget().catch(() => {}), ms); };
  // on Android the reminder buttons are switches, each with its state in words under it, above the time it belongs to
  const el = i => document.getElementById(i), SWITCH = [['rday', 'nday', 'nDaily', 'Daily reminder'], ['reve', 'neve', 'nEve', 'Remind me again if I haven\'t finished'], ['rek', 'nek', 'nEk', 'Ekadashi reminders'], ['rfe', 'nfe', 'nFe', 'Festival reminders']];
  function switches() {
    if (el('nday')) return; const more = document.createElement('div'); more.id = 'rmore'; el('reveb').querySelector('[data-conch]').before(more);
    for (const [b, n, , name] of SWITCH) { const e = el(b), p = document.createElement('p'); p.id = n; p.className = 'nxt'; e.className = 'sw'; e.setAttribute('role', 'switch'); e.innerHTML = '<span>' + name + '</span><i></i>'; if (b === 'rday') el('rdayb').before(e, p); else if (b === 'reve') el('again').prepend(e, p); else more.append(e, p); }
  }
  const labels = () => { switches(); for (const [b, , k] of SWITCH) el(b).setAttribute('aria-checked', !!api.S.meta.set[k]); api.renderNext(); };
  const press = async (btn, f) => { btn.disabled = true; try { await f(); } catch (e) { api.msg('That reminder couldn\'t be set. Check that notifications are allowed for this app in your phone\'s settings.'); } btn.disabled = false; labels(); api.renderNext(); api.renderGuard(); };

  // Oppo's own "Set as silent" switch: asked about once when a reminder is turned on, after the alarm permission if that was missing too
  let silentNext = false;
  const silent = async () => { silentNext = false; let done = true; try { done = api.heard() || localStorage.getItem('japa.silent'); } catch (e) {} if (done) return; const g = await NATIVE.guard().catch(() => ({})); if (!g.oppo || g.own) return; try { localStorage.setItem('japa.silent', '1'); } catch (e) {} api.askSilent(); };

  // reminder changes run one after another, so an update and a press never set the same alarm twice
  const inTurn = f => { const r = chain.then(f); chain = r.catch(() => {}); return r; };
  async function toggle(a, key, base, set, off, on) {
    if (a.S.meta.set[key]) { a.setMeta(m => m.set[key] = 0); setDue(base, '', 0); await inTurn(() => drop(ids(base))); a.msg(off); return; }
    if (!await allowed(true)) { a.msg('Notifications are off for this app. Turn them on in your phone\'s settings, then try again.'); return; }
    await canExact(); await inTurn(() => set(true)); a.setMeta(m => m.set[key] = 1); last = keyOf(); a.msg(on()); if (!exact) { a.askAlarm(); silentNext = true; } else await silent();
  }

  // after a test: did the phone let it through? A record that is still kept but was never shown means the phone held it back
  async function tested() {
    let due = 0; try { due = +localStorage.getItem('japa.test'); } catch (e) {} if (!due || Date.now() < due + 4000) return;
    const has = l => l.notifications.some(n => +n.id === TEST); let came = true; try { came = has(await Notify.getDeliveredNotifications()) || !has(await Notify.getPending()); } catch (e) {}
    try { localStorage.removeItem('japa.test'); } catch (e) {} document.getElementById('rtm').textContent = came ? 'The test arrived. Did you hear it?' : 'The test did not arrive. Your phone held it back. Check the list below, then try again.'; document.getElementById('rhear').hidden = !came; api.renderGuard();
    if (!came) try { localStorage.removeItem('japa.batt'); } catch (e) {}
  }

  let bar; const Bars = reg('SystemBars');
  window.NATIVE = {
    // Light temple needs dark clock and battery signs at the top of the phone
    bars(light) { if (bar === light || (bar === undefined && !light)) return; bar = light; Bars.setStyle({ style: light ? 'LIGHT' : 'DARK' }).catch(() => {}); },
    backup: backupApi, mic, voices,
    start(a) { api = a; Mala.quiet({ until: 0 }).catch(() => {}); labels(); // a new start means no Dhyan is running, so nothing may still wait for one
      refresh(); showWidget(1500); Mala.state().then(r => { bk = r.on; api.bkSet(bk); return save(); }).catch(() => {}); },
    changed() { if (!api) return; clearTimeout(later); later = setTimeout(refresh, 1500); showWidget(2500); },
    missing: (eve, rang) => missing(eve ? EVE : MORN, rang),
    quiet: until => { Mala.quiet({ until }).catch(() => {}); },
    addWidget: async () => (await Mala.pin()).asked,
    timeSet(id) { soon = id === 'rtime' ? { [MORN]: true } : id === 'etime' ? { [EVE]: true } : {}; refresh(); const s = api.S.meta.set; if (id !== 'nsound' && (s.nDaily || s.nEve)) canExact().then(y => { if (!y) api.askAlarm(true); }); },
    info: () => Mala.info(),
    play: async () => Mala.play({ channel: await channel() }),
    guard: async () => Mala.guard({ channel: await channel() }),
    fix: async what => Mala.fix({ what, channel: await channel() }),
    // one real reminder a minute from now, on the same channel and kind of alarm as the daily one
    test: async (a, btn) => {
      const say = t => { document.getElementById('rtm').textContent = t; }; btn.disabled = true;
      try {
        if (!await allowed(true)) say('Notifications are off for this app. Turn them on in your phone\'s settings, then try again.');
        else if (!await canExact()) { say('Allow alarms first, then send the test again.'); a.askAlarm(); }
        else { const at = new Date(Date.now() + 60e3); await drop([TEST]); await Notify.schedule({ notifications: [{ id: TEST, channelId: await channel(), title: tr('Test reminder'), body: tr('It works. Your reminders will come like this.'), schedule: { at, allowWhileIdle: true }, isExactNotification: true }] }); try { localStorage.setItem('japa.test', at.getTime()); localStorage.setItem('japa.testat', at.getTime()); } catch (e) {} setTimeout(tested, 65e3); const g = await NATIVE.guard().catch(() => ({})); say(g.quiet ? 'Lock your phone now. The test comes in 1 minute, without sound, because the phone is on silent or vibrate.' : 'Lock your phone now. The test comes in 1 minute.'); }
      } catch (e) { say('That reminder couldn\'t be set. Check that notifications are allowed for this app in your phone\'s settings.'); }
      btn.disabled = false; a.renderGuard();
    },
    daily: (a, btn) => press(btn, async () => { const off = a.S.meta.set.nDaily && a.S.meta.set.nEve; if (off) { a.setMeta(m => m.set.nEve = 0); setDue(EVE, '', 0); await inTurn(() => drop(ids(EVE))); } return toggle(a, 'nDaily', MORN, setDaily, 'Daily reminder is off.', () => 'Saved. ' + a.nextRing(a.S.meta.set.rtime || '06:00').text); }),
    evening: (a, btn) => press(btn, () => toggle(a, 'nEve', EVE, setEvening, 'The second reminder is off.', () => 'Saved. ' + a.nextRing(a.S.meta.set.etime || '20:00', true).text)),
    festivals: (a, btn) => press(btn, async () => {
      if (a.S.meta.set.nFe) { a.setMeta(m => m.set.nFe = 0); await inTurn(() => drop(feIds)); a.msg('Festival reminders are off.'); return; }
      if (!await allowed(true)) { a.msg('Notifications are off for this app. Turn them on in your phone\'s settings, then try again.'); return; }
      await inTurn(setFestivals); a.setMeta(m => m.set.nFe = 1); a.msg('On for the festivals of the next 12 months, at about 6 pm the evening before. Opening the app keeps this going.');
    }),
    ekadashi: (a, btn) => press(btn, async () => {
      if (a.S.meta.set.nEk) { a.setMeta(m => m.set.nEk = 0); await inTurn(() => drop(ekIds)); a.msg('Ekadashi reminders are off.'); return; }
      if (!await allowed(true)) { a.msg('Notifications are off for this app. Turn them on in your phone\'s settings, then try again.'); return; }
      const n = await inTurn(setEkadashi); a.setMeta(m => m.set.nEk = 1); a.msg('On for the next ' + n + ' Ekadashis, at about 8 pm the evening before. Opening the app keeps this going.');
    }),
    async where() { let p; try { p = await Geo.getCurrentPosition({ enableHighAccuracy: false, timeout: 20000, maximumAge: 3600000 }); } catch (e) { window.LOCERR = (e.code || '') + ' ' + e.message; throw e; } return { lat: p.coords.latitude, lon: p.coords.longitude }; }
  };
  // keep scheduled reminders in step with the chosen times, days, today's chanting, place and calendar
  let last = ''; const keyOf = () => { const s = api.S.meta.set; return JSON.stringify([exact, s.nDaily, s.rtime, api.rdays(), api.doneToday(), s.nEve, s.etime, s.nEk, s.nFe, tr('Settings'), s.nsound, s.city, s.trad, s.region, new Date().toDateString(), new Date().getTimezoneOffset()]); };
  function refresh() {
    clearTimeout(later); if (!api) return;
    inTurn(async () => {
      await canExact(); const s = api.S.meta.set, key = keyOf();
      if (key === last || (!s.nDaily && !s.nEve && !s.nEk && !s.nFe)) return;
      if (!await allowed(false)) return; if (s.nDaily) await setDaily(false); if (s.nEve) await setEvening(false); if (s.nEk) await setEkadashi(); if (s.nFe) await setFestivals(); last = key;
      const now = await channel(); for (const old of ['japa-shankh', 'japa-bell', 'japa-conch-2', 'japa-bell-2', 'japa-2', 'japa-still']) if (old !== now) await Notify.deleteChannel({ id: old }).catch(() => {}); // only the one in use shows in the phone's settings
    }).catch(() => {});
  }
  App.addListener('backButton', () => { if (!api || !api.back()) App.minimizeApp(); });
  App.addListener('appStateChange', e => { refresh(); if (!e.isActive) save(); else if (api) { api.renderNext(); api.renderGuard(); tested(); if (silentNext) canExact().then(y => y && silent()); } widget().catch(() => {}); });
})();
