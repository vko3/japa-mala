{
const BEADS_ = window.BEADS, NATIVE = window.NATIVE || null; // set only inside the Android app
const $ = id => document.getElementById(id), P = window.Panchang, KEY = 'japa.v1', BEADS = 108;
// how much bigger the phone makes letters. Read from the page, because the phone enlarges them after the styles are worked out
function letters() { const e = document.createElement('i'); e.style.cssText = 'position:absolute;visibility:hidden;font-size:100px'; e.textContent = 'x'; document.body.append(e); const z = window.LETTERS || parseFloat(getComputedStyle(e).fontSize) / 100 || 1; e.remove(); const r = document.documentElement; r.classList.toggle('big', z > 1.1); r.style.setProperty('--k', (Math.min(z, 1.12) / z).toFixed(3)); }
letters(); addEventListener('resize', letters);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const nf = n => Number(n).toLocaleString('en-IN');
const dkey = d => { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }, today = () => dkey(new Date());
const hindi = () => HINDI.on, LOC = () => hindi() ? 'hi-IN-u-nu-latn' : 'en-AU', T = HINDI.T;
// 5:30 am, or सुबह 5:30
const clock = (d, tz) => { const [h, m] = d.toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).split(':'), n = +h % 24, t = (n % 12 || 12) + ':' + m; return (hindi() ? (n < 4 ? 'रात' : n < 12 ? 'सुबह' : n < 16 ? 'दोपहर' : n < 20 ? 'शाम' : 'रात') + ' ' + t : t + (n < 12 ? ' am' : ' pm')).replace(/ /g, '\u00a0'); };
const clone = o => JSON.parse(JSON.stringify(o));

/* ---------- state: saved counts (base) + changes not yet saved (delta) ---------- */
const guess = () => { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone; return CITIES.find(c => c.tz === tz) || CITIES.find(c => c.tz.split('/')[0] === tz.split('/')[0]) || CITIES[0]; };
const DEF = { at: 0, cur: 'm1', mantras: [{ id: 'm1', name: 'ॐ नमः शिवाय', goal: 1, target: 125000, carry: 0 }], set: { wall: 'shivparvati', sound: 'both', vib: '1', trad: 'smarta', mstyle: 'pm', region: '', theme: '', lang: 'hi', autob: '0', off: {}, dmin: '10', dpat: 'calm', ddr: '1', dimg: '', rtime: '06:00', rdays: '1111111', etime: '20:00', nsound: 'conch', beads: 'auto', look: 'mala', ui: '', city: null, lastBackup: 0, reminded: {} } };
// until 1.3.0 everyone began with Kailash, so whoever has saved counts without a choice of wallpaper keeps it
const setOf = s => ({ ...DEF.set, wall: 'kailash', ...s });
let S = { base: {}, delta: {}, meta: clone(DEF) };
try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && x.meta) S = { base: x.base || {}, delta: x.delta || {}, meta: { ...clone(DEF), ...x.meta, set: setOf(x.meta.set) } }; } catch (e) {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const city = () => S.meta.set.city || guess();
const cur = () => S.meta.mantras.find(m => m.id === S.meta.cur) || S.meta.mantras[0];
const get = (id, d) => Math.max(0, (S.base[id]?.[d] || 0) + (S.delta[id]?.[d] || 0));
const add = (id, d, n) => { n = Math.max(n, -get(id, d)); (S.delta[id] ||= {})[d] = (S.delta[id][d] || 0) + n; changed(); };
/* A list is one mantra, or a set of mantras chanted in order (items, each with n malas). Every item has its own id and count, so the same mantra
   can sit in several lists and nothing is counted twice. ids() gives what a list counts under. */
const ids = m => m.items ? m.items.map(x => x.id) : [m.id];
/* Taught chants under one mantra also have a count each, under 'v.' + the mantra's id + '.' + the chant's id. Those are only for showing which chant had
   how many malas. The mantra's own count already has every chant in it, so they are never added to a total. */
const vid = (a, x) => 'v.' + a.id + '.' + (x.main ? 'main' : x.id), allIds = m => ids(m).flatMap(i => [i, ...new Set([...Object.keys(S.base), ...Object.keys(S.delta)].filter(k => k.startsWith('v.' + i + '.')))]);
const daysOf = id => [...new Set([...Object.keys(S.base[id] || {}), ...Object.keys(S.delta[id] || {})])].filter(d => get(id, d) > 0).sort().reverse();
const live = m => m.items.filter(x => !x.gone); // a mantra taken out of a set is marked gone: its chants still count in the list's total
const got = (m, d) => ids(m).reduce((a, i) => a + get(i, d), 0), daysIn = m => [...new Set(ids(m).flatMap(daysOf))].sort().reverse();
const life = m => (m.carry || 0) + daysIn(m).reduce((a, d) => a + got(m, d), 0);
const allDays = () => { const o = {}; for (const id of new Set([...Object.keys(S.base), ...Object.keys(S.delta)])) { o[id] = {}; for (const d of daysOf(id)) o[id][d] = get(id, d); } return o; };
const setMeta = f => { f(S.meta); S.meta.at = Date.now(); changed(); };

/* ---------- saving to the account ---------- */
let doc = null, ready = false, pushing = false, dirty = false, timer, retry;
// saves after a short pause, but never waits long while someone keeps chanting: the phone may close the app at any moment
let since = 0; const [PAUSE, LONGEST] = NATIVE ? [250, 800] : [1200, 10000];
function later() { const t = Date.now(); since ||= t; clearTimeout(timer); timer = setTimeout(push, Math.max(0, Math.min(PAUSE, since + LONGEST - t))); }
function changed() { keep(); dirty = true; NATIVE?.changed?.(); later(); }
async function push() {
  if (!doc || !ready || pushing || !dirty) return;
  pushing = true; dirty = false; since = 0;
  try {
    // read the saved copy first, so counts added on another device are kept and ours are added on top
    const now = await doc.get(); if (now.metadata.fromCache) throw { code: 'unavailable' };
    if (now.exists) { const q = clone(now.data()); S.base = q.days || {}; if ((q.meta?.at || 0) > S.meta.at) S.meta = { ...clone(DEF), ...q.meta, set: setOf(q.meta.set) }; }
    const sent = clone(S.delta), days = allDays(), meta = clone(S.meta);
    await doc.set({ v: 1, days, meta }); S.base = days;
    for (const id in sent) for (const d in sent[id]) { S.delta[id][d] -= sent[id][d]; if (!S.delta[id][d]) delete S.delta[id][d]; }
    keep(); if (tab === 'japa') renderCount(); syncMsg(OKMSG);
  } catch (e) { dirty = true; syncMsg('Not saved to your account yet. Counts are safe on this device and will be retried.'); clearTimeout(retry); retry = setTimeout(push, 15000); }
  pushing = false; if (dirty) later();
}
const OKMSG = NATIVE ? 'Counts are saved on this phone, and work without internet. If backup is on in your phone\'s settings, Android also keeps a copy in your Google account and brings it back on a new phone.' : 'Counts save to your Claude account as you go, and stay in step on every device.';
const syncMsg = t => { $('syncmsg').textContent = t; };
addEventListener('online', () => push());
addEventListener('visibilitychange', () => { if (document.hidden) push(); else tick(); });
async function connect() {
  try {
    const [db, user] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')]); const id = await user?.id();
    if (!db || !id) throw 0;
    doc = db.doc('data/users/' + id + '/japa');
    doc.onSnapshot(s => {
      if (s.metadata.fromCache || s.metadata.hasPendingWrites || pushing) return;
      const r = s.exists ? clone(s.data()) : null, first = !ready; ready = true;
      if (r) { S.base = r.days || {}; if ((r.meta?.at || 0) > S.meta.at) S.meta = { ...clone(DEF), ...r.meta, set: setOf(r.meta.set) }; keep(); renderAll(); }
      if (Object.values(S.delta).some(o => Object.keys(o).length) || S.meta.at > (r?.meta?.at || 0)) { dirty = true; push(); }
      else syncMsg(OKMSG);
      if (first) { autoBackup(); if (!r) welcome(); NATIVE?.start(API); NATIVE?.voices?.get().then(t => { if (t && !Object.keys(prints).length) { prints = JSON.parse(t) || {}; named(); savePrints(); renderRows(); } else if (!t && Object.keys(prints).length) savePrints(); }).catch(() => {}); }
    }, () => { ready = false; syncMsg('Account saving stopped. Counts are kept on this device. Reopen the app to reconnect.'); });
  } catch (e) { syncMsg('Counts are kept on this device only here. Use a backup so you don\'t lose them.'); welcome(); }
}

/* ---------- sound ---------- */
let ac;
function tone(f, len, vol, type = 'sine', wait = 0) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + wait; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); }
function sound(bell, times = 1) { const k = bell && ear ? 2 : 1; // louder while listening, for a phone in a car
  const s = S.meta.set.sound; if (s === 'off' || s === (bell ? 'tick' : 'bell')) return; // both, tick only, bell only, off
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); if (bell) for (let i = 0; i < times; i++) [[528, 3.2, .22], [1062, 2.4, .12], [1589, 1.6, .07], [2350, .9, .04]].forEach(([f, l, v]) => tone(f, l, v * k, 'sine', i * 1.3)); else tone(820, .05, .12, 'triangle'); } catch (e) {}
}
const buzz = p => { if (S.meta.set.vib === '1') try { navigator.vibrate?.(p); } catch (e) {} };

/* ---------- mala ---------- */
// the first and last bead lie just beside the guru bead, not under it. The larger beads 27, 54 and 81 stand exactly left, top and right
const BESIDE = .099, turnOf = n => { const q = Math.PI / 2; return n <= 27 ? BESIDE + (n - 1) * (q - BESIDE) / 26 : n <= 81 ? n * q / 27 : 3 * q + (n - 81) * (q - BESIDE) / 27; };
const AT = [...Array(BEADS)].map((_, i) => { const n = i + 1, a = Math.PI / 2 + turnOf(n); return [180 + 158 * Math.cos(a), 172 + 158 * Math.sin(a), n % 27 || n === BEADS ? 4.7 : 6.2, (a * 180 / Math.PI + 90) % 360]; });
const fixWall = () => { const to = MOVED[S.meta.set.wall]; if (to) S.meta.set.wall = to; }; // a wallpaper that was taken out
const isFull = () => fixWall() || !!WALLS.find(w => w.id === S.meta.set.wall)?.full, inLap = () => isFull() && S.meta.set.look !== 'whole'; // look: big mala in front, or the whole figure
const spot = ([x, y, r, a], k = 1) => `transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)}) scale(${(r * k / 10).toFixed(3)})"`;
$('mala').innerHTML = `<defs><radialGradient id="dg" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="var(--d1)"/><stop offset="1" stop-color="var(--d2)"/></radialGradient><radialGradient id="gg1"><stop offset="0" stop-color="#fff6d0"/><stop offset=".3" stop-color="#ffd36b" stop-opacity=".9"/><stop offset=".62" stop-color="#ffab3d" stop-opacity=".35"/><stop offset="1" stop-color="#ffab3d" stop-opacity="0"/></radialGradient><radialGradient id="gold" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fffbe0"/><stop offset=".4" stop-color="#ffd566"/><stop offset="1" stop-color="#b8720f"/></radialGradient><g id="bdefs"></g></defs><circle id="disc" cx="180" cy="172" r="140" fill="url(#dg)"/><circle cx="180" cy="172" r="158" fill="none" stroke="var(--thread)" stroke-width="1.6"/><g id="mbeads"></g><g id="curb"></g><path d="M180 338V352" stroke="var(--thread)" stroke-width="4"/><path d="M172 352H188L193 398Q180 404 167 398Z" fill="var(--thread)"/><path d="M174 360L171 398M180 358V400M186 360L189 398" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/><rect x="171" y="349" width="18" height="6" rx="3" fill="#d8a53a" stroke="rgba(0,0,0,.35)"/><circle id="gglow" cx="180" cy="330" r="42" fill="url(#gg1)"/><g id="guru"></g><clipPath id="symc"><rect x="20" y="332" width="320" height="0"/></clipPath><g id="sym"></g><g clip-path="url(#symc)"><g id="symg"></g></g><text class="n" x="180" y="237" id="cnt">0</text><text class="u" x="180" y="265" id="cntu">of 108</text>`;
let beads = [], beadKind = '', gold = false; // gold: chanted beads turn gold, under a full picture
const kindOf = a => { const k = S.meta.set.beads; return k === 'plain' || BEADS_.list[k] ? k : BEADS_.of(symOf(a)); };
function renderBeads(a) {
  const k = kindOf(a), q = isFull(); sizeCount(); if (k === beadKind && q === gold) return; beadKind = k; gold = q; lastB = -1; const plain = k === 'plain';
  $('bdefs').innerHTML = plain ? '' : BEADS_.defs(k); $('app').style.setProperty('--thread', plain ? 'var(--ac)' : BEADS_.thread(k));
  if (q) $('mbeads').innerHTML = AT.map(p => `<g ${spot(p)}>${plain ? '<circle r="9.700" fill="var(--bead)" stroke="rgba(0,0,0,.35)"/>' : '<use href="#bd1" x="-11" y="-11" width="22" height="22"/>'}<circle class="bd2" r="9.900" fill="url(#gold)" opacity="0"/></g>`).join('');
  else $('mbeads').innerHTML = AT.map(p => plain ? `<circle class="bd" r="${p[2]}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}"/>` : `<g ${spot(p)}><use class="bd" href="#bd0" x="-11" y="-11" width="22" height="22"/></g>`).join('');
  $('guru').innerHTML = plain ? '<circle cx="180" cy="330" r="10" fill="var(--ac)" stroke="rgba(0,0,0,.35)"/>' : `<g ${spot([180, 330, 11, 0])}><use href="#bd1" x="-11" y="-11" width="22" height="22"/></g>`; beads = [...document.querySelectorAll(q ? '#mbeads .bd2' : '#mbeads .bd')];
}
let lastB = -1;
// the symbol in the centre fills with gold from below, a little with every bead, and the 108th lights all of it (owner's idea, 2 Jan 2027)
let symBox = null, lastF = -1;
function fillSym(b) {
  if (!symBox) { const q = $('sym').getBBox(), m = $('sym').transform.baseVal.consolidate()?.matrix; if (!m || !q.height) return; symBox = [m.f + q.y * m.d - 3, m.f + (q.y + q.height) * m.d + 3].map(y => Math.max(30, Math.min(314, y))); lastF = -1; }
  if (b === lastF) return; lastF = b; const [y0, y1] = symBox, h = (y1 - y0) * b / BEADS, r = $('symc').firstElementChild; r.setAttribute('y', (y1 - h).toFixed(1)); r.setAttribute('height', h.toFixed(1)); $('mala').classList.toggle('lit', b === BEADS);
}
function drawBeads(b) { fillSym(b); // only beads that change are touched, so fast tapping stays smooth
  const plain = beadKind === 'plain'; if (b === lastB) return;
  if (gold) {
    const from = lastB < 0 ? 0 : Math.min(b, lastB), to = lastB < 0 ? BEADS : Math.max(b, lastB); lastB = b;
    for (let i = from; i < to; i++) beads[i].setAttribute('opacity', i < b ? 1 : 0);
    const p = AT[b - 1]; $('curb').innerHTML = !b || b === BEADS ? '' : `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${b === 1 ? 8 : 12}" fill="rgba(0,0,0,.5)"/><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${b === 1 ? 6.800 : 10.400}" fill="url(#gold)"/>`; return;
  }
  const from = lastB < 0 ? 0 : Math.min(b, lastB), to = lastB < 0 ? BEADS : Math.max(b, lastB); for (let i = from; i < to; i++) plain ? beads[i].classList.toggle('on', i < b) : beads[i].setAttribute('href', i < b ? '#bd1' : '#bd0');
  lastB = b; const p = AT[b - 1], r = b === 1 ? 7.4 : 10.6; // at 108 the mala is whole again: no large bead, only the guru bead glows
  $('curb').innerHTML = !b || b === BEADS ? '' : plain ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${b === 1 ? 5.6 : 7}" fill="var(--lit)" stroke="var(--ac)" stroke-width="2.6"/>` : `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r + 1.9}" fill="rgba(0,0,0,.45)"/><g ${spot(p, r / p[2])}><use href="#bd1" x="-11" y="-11" width="22" height="22"/></g>`;
}
// beads run from the last "start the round again"; a finished mala shows full for a moment, then goes back to 0
let full = 0, fullT, glow = '';
const offs = m => { const o = S.meta.set.off?.[m.id]; return o && o.d === today() ? o.n : 0; };
// rounds finished today for one mantra, and which mantra of a set comes next: the first one that is behind, unless the person picked another
const rounds = m => { const t = get(m.id, today()), o = offs(m); return t < o ? Math.floor(t / BEADS) : Math.floor(o / BEADS) + Math.floor((t - o) / BEADS); };
let chosen = null, hold = null, trail = [];
const turn = (m, l = live(m)) => { const a = l.map(x => Math.floor(rounds(x) / x.n)), lo = Math.min(...a); return l[a.indexOf(lo)]; };
const act = (m = cur()) => !m.items ? m : m.items.find(x => x.id === hold) || (chosen?.d === today() && live(m).find(x => x.id === chosen.id)) || turn(m);
const setMalas = m => live(m).reduce((a, x) => a + x.n, 0), malasDone = m => m.items ? live(m).reduce((a, x) => a + rounds(x), 0) : Math.floor(get(m.id, today()) / BEADS);
const want = m => need(m) * (m.items ? setMalas(m) : 1); // malas a day
const pos = m => { const p = (get(m.id, today()) - offs(m)) % BEADS; return p < 0 ? p + BEADS : p; };
const need = m => m.goal > 0 ? m.goal : 0;
const symOf = m => SYMBOLS.list[m.sym] ? m.sym : SYMBOLS.guess(m.name, [m.text, m.en, m.we].filter(Boolean).join(' '));
function renderSym() { const k = symOf(act()); if ($('sym').dataset.k !== k) { $('sym').dataset.k = k; const a = SYMBOLS.at(k); $('sym').innerHTML = SYMBOLS.art(k); $('sym').setAttribute('transform', a.t); $('sym').setAttribute('opacity', a.o); $('symg').innerHTML = SYMBOLS.art(k); $('symg').setAttribute('transform', a.t); symBox = null; if (!still.matches) $('sym').animate?.([{ opacity: 0 }, { opacity: a.o }], { duration: 700, easing: 'ease-out' }); } }
function sizeCount() { const a = SYMBOLS.at(symOf(act())), q = isFull() && !inLap(), y = q ? 196 : a.y; $('cnt').setAttribute('y', y); $('cnt').style.fontSize = (q ? 104 : a.z) + 'px'; $('cntu').setAttribute('y', y + (q ? 38 : 29)); $('cntu').style.fontSize = q ? '25px' : ''; }
// lists are shown with the most regular first (days chanted in the last 30)
const regular = m => { let n = 0; for (let i = 0; i < 30; i++) if (got(m, P.addDays(today(), -i))) n++; return n; };
const byHabit = () => S.meta.mantras.map(m => [regular(m), m]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
let shown = '';
function renderName() { // the mantra being chanted, and in a set where it sits
  const m = cur(), a = act(m), w = fullWords(a); $('mname').innerHTML = `<span data-notr>${esc(nameOf(a))}</span>`;
  $('mtext').innerHTML = `<span data-notr>${esc(w)}</span>`; $('mtext').hidden = !w; $('mtext').classList.toggle('e', lang() === 'en'); $('v-japa').classList.toggle('full', !!w); $('mset').classList.toggle('lone', !m.items); $('mset').innerHTML = (!m.items ? '' : `<span data-notr>${esc(m.name)}</span>${live(m).map(x => `<i class="${x.id === a.id ? 'on' : rounds(x) >= x.n * Math.max(1, need(m)) ? 'ok' : ''}"></i>`).join('')}<span>${live(m).indexOf(a) + 1} of ${live(m).length}</span>`) + '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 4l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  renderSym(); shown = a.id + rounds(a); renderBeads(a); if (ear && !hold && ear.a !== a.id) ear.aim?.();
}
function renderCount() {
  const m = cur(), a = act(m), t = got(m, today()), b = full ? BEADS : onV(m, a) ? get(vid(a, ear.vs[ear.f.at]), today()) % BEADS : pos(a), malas = malasDone(m), k = skDay(m), n = want(m);
  if (m.items && shown !== a.id + rounds(a)) renderName();
  drawBeads(b); if (glow && !full && (b || glow !== m.id)) { glow = ''; $('mala').classList.remove('done'); }
  $('cnt').textContent = b; $('cntu').textContent = b === BEADS ? 'mala complete' : 'of 108';
  $('n-today').textContent = nf(t);
  $('n-goal').textContent = n ? malas + ' of ' + n : malas; $('n-gl').textContent = (n ? 'malas' : 'malas, all day') + (k ? ', day ' + k + ' of ' + m.sk.days : ' today').replace(n ? '' : ' today', ''); $('n-life').textContent = nf(life(m));
}
// a finished mala shows full for a moment. In a set the next mantra then takes its place
function unhold() { clearTimeout(fullT); const moved = hold; full = 0; hold = null; if (moved) renderName(); }
// while it listens for several chants, the mala on the screen is the one of the chant they are on, so it is full when the bell rings
const onV = (m, a) => ear?.f && !m.items && ear.a === a.id;
function count(byVoice, w) { // by voice there is no bead tick, because the microphone would hear it. w: which of the taught chants it was
  if (ear) ear.last = Date.now(); unhold(); const m = cur(), a = act(m), before = malasDone(m), set = ear?.set, rs = () => set ? roundsSet(m) : ear?.f && ear.a === a.id ? roundsV(ear) : 0, rb = rs(); add(a.id, today(), 1); trail.push(a.id); if (trail.length > 500) trail.shift(); const r = malasDone(m), bell = ear?.f && ear.a === a.id ? tally(w) : pos(a) === 0, done = onV(m, a) ? bell : pos(a) === 0; // with several taught chants the bell follows the chant they are on
  if (done) { full = 1; $('mala').classList.add('done'); glow = m.id; // the guru bead glows until the next chant, an undo or another mantra
    if (m.items) { hold = a.id; if (chosen?.id === a.id) chosen = null; if (ear?.set) chosen = { d: today(), id: nextItem(m, a).id }; else if (ear) voiceTurn(m); } fullT = setTimeout(() => { const was = hold; unhold(); renderCount(); if (was) { const x = act(m); if (x.id !== was && r !== want(m)) toast(nameOf(x)); } }, 1500); } renderCount();
  if (need(m) && r > before && r === want(m)) { const n = streak(); calm(false); toast(m.sk?.days && skDay(m) === m.sk.days ? 'Your sankalp is complete. Feed someone or make someone smile today.' : 'Today\'s sankalp is complete' + (n > 1 ? '. ' + n + ' days in a row' : '')); }
  if (bell) { sound(true, bells(rb, rs())); buzz([90, 60, 160]); } else { if (!byVoice && !ear) sound(false); buzz(14); }
}
/* while chanting: after a few beads everything but the mala, its count and the mantra fades. A tap beside the mala, a minute without a chant,
   or a completed sankalp brings it back. Only for fingers and voice, so a screen reader or keyboard never loses a button */
let beadsNow = 0, calmT;
function calm(on) {
  clearTimeout(calmT); if (!on) { beadsNow = 0; $('app').classList.remove('calm'); return; }
  calmT = setTimeout(() => calm(false), 60e3); if (++beadsNow < 5 || $('app').classList.contains('calm')) return;
  $('app').classList.add('calm'); if (!S.meta.set.calmed) { setMeta(m => m.set.calmed = '1'); toast('Tap beside the mala to bring everything back'); }
}
addEventListener('pointerdown', e => { if ($('app').classList.contains('calm') && !onMala(e) && !e.target.closest('#ear,#toast')) { calm(false); eat = e.timeStamp; } }, true);
// that tap only brings the screen back. It must not press the button that appears under the finger
let eat = -1e9; addEventListener('click', e => { if (e.detail && e.timeStamp - eat < 700) { e.stopPropagation(); e.preventDefault(); } eat = -1e9; }, true);
/* A count is one finger touching the mala and lifting again. Not counted: taps away from the mala, swipes, a second finger that lands
   while one is down, and a bounce straight after a count. With the screen dimmed, anywhere in the dimmed area counts, for chanting with eyes closed. */
const REACH = 176, SLIP = 24, BOUNCE = 100; // reach is in drawing units: the beads sit at 158
let press = null, lastTap = -1e9;
function onMala(e) {
  if ($('app').classList.contains('focus')) return true;
  const t = $('mala').getScreenCTM(); return !!t && Math.hypot((e.clientX - t.e) / t.a - 180, (e.clientY - t.f) / t.d - 172) <= REACH;
}
$('tap').addEventListener('pointerdown', e => { if (e.button || press || e.timeStamp - lastTap < BOUNCE || !onMala(e)) return; press = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', e => { if (press?.id !== e.pointerId) return; const p = press; press = null; if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > SLIP) return; lastTap = e.timeStamp; calm(true); count(); });
addEventListener('pointercancel', e => { if (press?.id === e.pointerId) press = null; }); addEventListener('blur', () => { press = null; });
$('tap').addEventListener('click', e => { if (!e.detail) count(); }); // screen readers press without a finger position
$('tap').addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.key === 'Tab') calm(false); if (e.key === 'Escape') { if (!$('sheet').hidden) closeSheet(); else if (PUJA.on) PUJA.close(); else if (DHYAN.on) DHYAN.back(); else if (tab === 'settings' && grp) openGrp(null); } if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && (e.target === $('tap') || e.target === document.body) && tab === 'japa' && $('sheet').hidden && $('diya').hidden && !PUJA.on) { e.preventDefault(); count(); } });
$('undo').onclick = () => { unhold(); const m = cur(), l = ids(m); let i; while (trail.length && !i) { const x = trail.pop(); if (l.includes(x) && get(x, today())) i = x; } i ||= get(act(m).id, today()) ? act(m).id : l.findLast(x => get(x, today())); if (i) { add(i, today(), -1); const v = ear?.f && ear.a === i && vid(act(m), ear.vs[ear.f.at]); if (v && get(v, today())) { add(v, today(), -1); ear.say(); } } if (m.items) { chosen = null; renderName(); } renderCount(); };
/* reset: every choice can be undone from the message that follows */
function undoable(text, f) {
  const m = cur(), had = Object.fromEntries(allIds(m).map(i => [i, Object.fromEntries(daysOf(i).map(d => [d, get(i, d)]))])), carry = m.carry, off = clone(S.meta.set.off || {}); unhold(); f(m); closeSheet(); renderAll();
  toast(text, () => { for (const i in had) for (const d of new Set([...Object.keys(had[i]), ...daysOf(i)])) { const n = (had[i][d] || 0) - get(i, d); if (n) add(i, d, n); } setMeta(x => { const q = x.mantras.find(z => z.id === m.id); if (q) q.carry = carry; x.set.off = off; }); renderAll(); });
}
$('dhome').onclick = openDiya;
$('pujab').onclick = () => PUJA.open($('puja'), hasBell(), () => { try { $('pujab').focus({ preventScroll: true }); } catch (e) {} }); // abhishek and puja, puja.js
$('more').onclick = () => {
  sheet(`<h2>More</h2><div class="opt"><button id="dchant"><b>Chant with eyes closed</b><br><span class="sm dim">Dark screen. Tap anywhere to count.</span></button></div><div class="opt"><button id="reset"><b>Reset</b><br><span class="sm dim">Start a round again, or clear a count.</span></button></div>`);
  $('dchant').onclick = () => { closeSheet(); focus(true); }; $('reset').onclick = resetSheet;
};
function resetSheet() {
  unhold(); const m = cur(), a = act(m), t = got(m, today()), p = pos(a), clear = x => { if (x.set.off) for (const i of ids(m)) delete x.set.off[i]; };
  sheet(`<h2>Reset</h2><p class="sm dim hi">${esc(nameOf(m))}</p>
  <div class="opt"><button id="r0"><b>Beads back to 0</b><br><span class="sm dim">Start a new round. Today's ${nf(t)} stays counted.</span></button></div>
  ${p ? `<div class="opt"><button id="r1"><b>Remove this unfinished round</b><br><span class="sm dim">Takes the last ${p} off today's count.</span></button></div>` : ''}
  <div class="opt"><button id="r2"><b>Today back to 0</b><br><span class="sm dim">Removes today's ${nf(t)}. Other days stay.</span></button></div>
  <div class="opt"><button id="r3"><b>${m.items ? 'Everything in this list back to 0' : 'Everything for this mantra back to 0'}</b><br><span class="sm dim">Removes all ${nf(life(m))} in its lifetime count.</span></button></div>`);
  $('r0').onclick = () => undoable('Beads are at 0', () => setMeta(x => (x.set.off ||= {})[a.id] = { d: today(), n: get(a.id, today()) }));
  if (p) $('r1').onclick = () => undoable('Unfinished round removed', () => add(a.id, today(), -p));
  $('r2').onclick = () => undoable('Today is back to 0', () => { for (const i of allIds(m)) add(i, today(), -get(i, today())); chosen = null; setMeta(clear); });
  $('r3').onclick = e => { const b = e.currentTarget; if (!b.dataset.ok) { b.dataset.ok = 1; b.firstChild.textContent = 'Tap again to clear all ' + nf(life(m)); return; } undoable(m.items ? 'This list is back to 0' : 'This mantra is back to 0', () => { for (const i of allIds(m)) for (const d of daysOf(i)) add(i, d, -get(i, d)); chosen = null; setMeta(x => { x.mantras.find(q => q.id === m.id).carry = 0; clear(x); }); }); };
};

const ml = n => `${nf(n)} ${n === 1 ? 'mala' : 'malas'}`;
/* sankalp: rounds a day, or all day with no limit, for as many days as they choose */
const skDay = m => { if (!m.sk?.days) return 0; const n = Math.round((Date.parse(today()) - Date.parse(m.sk.start)) / 864e5) + 1; return n >= 1 && n <= m.sk.days ? n : 0; };
const kept = (m, d) => got(m, d) >= (want(m) || 1) * (want(m) ? BEADS : 1);
/* habit: any chanting keeps a day. Days the person doesn't plan to chant never break the run. */
const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], wday = k => (new Date(k + 'T00:00:00Z').getUTCDay() + 6) % 7;
const rdays = () => /^[01]{7}$/.test(S.meta.set.rdays) && /1/.test(S.meta.set.rdays) ? S.meta.set.rdays : '1111111', planned = k => rdays()[wday(k)] === '1';
const chanted = () => { const o = new Set(); for (const id of new Set([...Object.keys(S.base), ...Object.keys(S.delta)])) if (id !== '_diya' && !id.startsWith('v.')) for (const d of daysOf(id)) o.add(d); return o; };
function streak(c = chanted()) { let n = 0, d = today(); if (!c.has(d)) d = P.addDays(d, -1); for (let i = 0; i < 4000; i++, d = P.addDays(d, -1)) { if (c.has(d)) n++; else if (planned(d)) break; } return n; }
const doneToday = () => S.meta.mantras.some(m => kept(m, today()));
const daysText = () => { const r = rdays(); return r === '1111111' ? 'every day' : r === '1111100' ? 'Monday to Friday' : 'on ' + WD.filter((_, i) => r[i] === '1').join(', '); };
const PATHS = {
  daily: ['Daily', [1, 3, 5, 7, 11, 21, 51, 108], 'Many people start with 1 mala and grow to 3, 5, then 11. There is no single rule for every family.'],
  hk: ['Hare Krishna', [1, 2, 4, 8, 16, 32, 64], 'Rounds are grouped in fours. 16 is the daily number in ISKCON, and 64 is the older full standard. Start with what you can keep, then increase.'],
  anu: ['Anushthan', [], 'A fixed total in a fixed number of days, taken as a vow. The daily rounds come to a little more than the total. These are the Gayatri Pariwar counts, and other mantras can differ, so follow your guru if you have one.'],
  own: ['My own', [], 'Choose any number. Keep it the same each day, and raise it when it feels steady.'] };
const ANU = [[27, 9, '24,000 in 9 days'], [33, 40, '1,25,000 in 40 days'], [66, 365, '24,00,000 in a year']];
function sankalp() {
  unhold(); const m = cur(); let g = need(m), days = m.sk?.days || 0, path = ANU.some(a => a[0] === g && a[1] === days) ? 'anu' : /कृष्ण|krishna/i.test(m.name) ? 'hk' : 'daily'; if (path !== 'anu' && g && !PATHS[path][1].includes(g)) path = 'own';
  sheet(`<h2>Your sankalp</h2><p class="hi">${esc(nameOf(m))}</p><p class="sm dim">${m.items ? 'How many times a day you chant the whole list.' : 'One mala is 108 chants.'}</p><div class="seg" id="sk-p">${Object.entries(PATHS).map(([k, p]) => `<button data-n="${k}">${p[0]}</button>`).join('')}</div><p class="sm" id="sk-w"></p>
  <p class="msg" style="font-weight:600">Each day I will chant</p><div class="seg" id="sk-g"></div><p id="sk-t"></p>
  <p class="msg" style="font-weight:600">For</p><div class="seg" id="sk-d"></div>${life(m) ? '' : `<p class="msg" style="font-weight:600">Already counting elsewhere? Add your total</p>${totalPick('sk-c', 0)}`}<div class="seg stick"><button id="sk-s" style="background:var(--ac);color:var(--acInk);font-weight:600">Take this sankalp</button></div>`);
  const many = m.items ? setMalas(m) : 1, rd = n => nf(n) + (m.items ? n === 1 ? ' time' : ' times' : n === 1 ? ' mala' : ' malas');
  const mark = () => {
    $('sk-p').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.n === path)); $('sk-g').querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', path === 'anu' ? +b.dataset.g === g && +b.dataset.d === days : +b.dataset.g === g)); $('sk-d').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === days));
    $('sk-t').textContent = g ? `${nf(g * many)} ${g * many === 1 ? 'mala' : 'malas'} is ${nf(g * many * BEADS)} chants a day${days ? `, ${nf(g * many * BEADS * days)} in ${days} days` : ''}.` : 'Chant whenever you can. Every bead is counted and there is no target.';
  };
  const draw = () => {
    $('sk-w').textContent = PATHS[path][2]; const all = '<button data-g="0">All day, no limit</button>';
    $('sk-g').className = 'seg' + (path === 'anu' || path === 'own' ? '' : ' k'); $('sk-g').innerHTML = path === 'anu' ? ANU.map(([n, d, t]) => `<button data-g="${n}" data-d="${d}">${t}<br><span class="sm">${rd(n)} a day</span></button>`).join('') : path === 'own' ? `<button id="sk-m" aria-label="One mala fewer" style="font-size:24px">−</button><input class="in" id="sk-n" type="number" inputmode="numeric" min="1" max="1000" aria-label="Malas a day" style="width:110px;text-align:center" value="${g || 1}"><button id="sk-u" aria-label="One mala more" style="font-size:24px">+</button>` : PATHS[path][1].map(n => `<button data-g="${n}">${rd(n)}</button>`).join('') + all;
    $('sk-d').innerHTML = [...new Set([0, 9, 11, 21, 40, 108, ...(days ? [days] : [])])].sort((a, b) => a - b).map(n => `<button data-n="${n}">${n ? n + ' days' : 'No end date'}</button>`).join('');
    if (path === 'own') { g ||= 1; const put = (n, k) => { g = Math.min(1000, Math.max(1, Math.round(n) || 1)); if (!k) $('sk-n').value = g; mark(); }; $('sk-m').onclick = () => put(g - 1); $('sk-u').onclick = () => put(g + 1); $('sk-n').oninput = e => put(+e.target.value, true); }
    mark();
  };
  $('sk-p').onclick = e => { const b = e.target.closest('button'); if (b) { path = b.dataset.n; draw(); } };
  $('sk-g').onclick = e => { const b = e.target.closest('[data-g]'); if (b) { g = +b.dataset.g; if (b.dataset.d) { days = +b.dataset.d; draw(); } else mark(); } };
  $('sk-d').onclick = e => { const b = e.target.closest('button'); if (b) { days = +b.dataset.n; mark(); } };
  $('sk-s').onclick = () => { const c = $('sk-c') ? totalOf('sk-c') : 0; setMeta(x => { if (c) x.mantras.find(z => z.id === m.id).carry = c; const q = x.mantras.find(z => z.id === m.id), same = q.sk?.days === days && q.goal === g; q.goal = g; q.sk = days ? { days, start: same ? q.sk.start : today() } : null; }); closeSheet(); renderAll(); toast('Sankalp set'); }; draw(); if ($('sk-c')) wireTotal('sk-c');
}
$('sank').onclick = $('ssank').onclick = sankalp;
let lock;
const focus = async on => { $('app').classList.toggle('focus', on); $('unfocus').hidden = !on; try { if (on) lock = await navigator.wakeLock?.request('screen'); else { lock?.release(); lock = null; } } catch (e) {} };
$('unfocus').onclick = () => focus(false);

/* ---------- diya breathing ---------- */
// The page itself is dhyan.js. Here: which deity, the settings, the minutes, the reminders that wait, and the soft background sound
let dio = null, drone = null; const still = matchMedia('(prefers-reduced-motion:reduce)');
function startDrone() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const g = ac.createGain(), n = []; g.gain.setValueAtTime(.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(.09, ac.currentTime + 4); g.connect(ac.destination); [[110, .5], [110.4, .4], [165, .28], [220, .3], [220.7, .2], [330, .08]].forEach(([f, v], i) => { const o = ac.createOscillator(), a = ac.createGain(), l = ac.createOscillator(), d = ac.createGain(); o.type = i < 2 ? 'triangle' : 'sine'; o.frequency.value = f; a.gain.value = v; l.frequency.value = .11 + i * .043; d.gain.value = v * .35; l.connect(d).connect(a.gain); o.connect(a).connect(g); o.start(); l.start(); n.push(o, l); }); drone = { g, n }; } catch (e) {} }
function stopDrone() { if (!drone) return; const { g, n } = drone; drone = null; try { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(.0001, ac.currentTime, .6); n.forEach(o => o.stop(ac.currentTime + 3)); } catch (e) {} }
const dauto = () => DHYAN.of(nameOf(act()) + ' ' + act().name, symOf(act()));
const dsnd = () => S.meta.set.dsnd || (S.meta.set.ddr === '0' || S.meta.set.sound === 'off' ? 'off' : 'chime'); // who chose Silent before 1.3 keeps it
function openDiya() {
  const s = S.meta.set; $('app').classList.add('inpuja');
  DHYAN.open($('diya'), { who: DHYAN.was[s.dimg] || s.dimg || dauto(), min: /^(5|10|20)$/.test(s.dmin) ? s.dmin : '10', pat: s.dpat, snd: dsnd(), guide: s.dguide !== '0' }, {
    save: d => setMeta(m => Object.assign(m.set, { dimg: d.who === dauto() ? '' : d.who, dmin: d.min, dpat: d.pat, dsnd: d.snd, dguide: d.guide ? '1' : '0' })),
    begin: (secs, soft) => { dio = { soft }; NATIVE?.quiet?.(Date.now() + secs * 1000 + 12e3); if (soft) startDrone(); },
    breath: w => { if (w === 'Breathe in') buzz(20); else if (w === 'Breathe out') buzz([20, 80, 20]); },
    end: (done, secs) => { const min = done ? Math.round(secs / 60) : Math.floor(secs / 60); dio = null; setTimeout(() => { if (!dio) NATIVE?.quiet?.(0); }, done ? 8000 : 2500); stopDrone(); if (min) { add('_diya', today(), min); toast(min + (min === 1 ? ' minute' : ' minutes') + ' of breathing saved'); } },
    closed: () => { $('app').classList.remove('inpuja'); try { $('dhome').focus({ preventScroll: true }); } catch (e) {} } });
}

/* ---------- panchang view ---------- */
let pkey = null, chNight = false;
const tf = (ms, ref) => { if (!ms) return 'none'; const c = city(), s = clock(new Date(ms), c.tz); return ref && P.localKey(ms, c.tz) !== ref ? s + ', ' + dshort(P.localKey(ms, c.tz)) : s; };
const D0 = k => new Date(k + 'T00:00:00Z');
const dshort = k => D0(k).toLocaleDateString(LOC(), { timeZone: 'UTC', day: 'numeric', month: hindi() ? 'long' : 'short' });
const dlong = k => D0(k).toLocaleDateString(LOC(), { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const range = (x, ref) => { if (hindi()) { const a = tf(x.start, ref), b = tf(x.end, ref), p = a.split('\u00a0')[0]; return a + ' से ' + (!/,/.test(a) && b.startsWith(p + '\u00a0') ? b.slice(p.length + 1) : b); }  const a = tf(x.start, ref), b = tf(x.end, ref); return (a.slice(-2) === b.slice(-2) && a.length < 9 && b.length < 9 ? a.slice(0, -3) : a) + ' to ' + b; };
const mname = m => (m.adhik ? 'Adhik ' : '') + P.MONTH[S.meta.set.mstyle === 'am' ? m.am : m.pm];
const cityNow = () => P.localKey(Date.now(), city().tz);
function moonSvg(deg) { // lit fraction from sun-moon angle; south of the equator the disc is mirrored
  const w = deg < 180, k = Math.cos(deg * Math.PI / 180), r = 48, rx = Math.abs(k) * r, f = city().lat < 0 ? 'scale(-1 1)' : '';
  const outer = w ? 1 : 0, inner = w ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
  return `<svg viewBox="-54 -54 108 108" role="img" aria-label="Moon phase"><g transform="${f}"><circle r="${r}" fill="rgba(var(--w),.13)"/><path d="M0 ${-r}A${r} ${r} 0 0 ${outer} 0 ${r}A${rx} ${r} 0 0 ${inner} 0 ${-r}Z" fill="var(--moon)"/><g fill="#8b8a7c" opacity=".28"><circle cx="-14" cy="-16" r="10"/><circle cx="12" cy="-4" r="7"/><circle cx="-6" cy="18" r="8"/><circle cx="20" cy="20" r="5"/></g></g></svg>`;
}
// one thin gold line from sunrise to sunset, with the sun where it is now, Rahu Kaal marked on it, and today's real moon
function skyArc(d, deg, now) {
  const at = t => { const a = Math.PI * (1 - (t - d.rise) / (d.set - d.rise)); return [180 + 146 * Math.cos(a), 156 - 132 * Math.sin(a)].map(n => n.toFixed(1)); };
  const day = now > d.rise && now < d.set, [x, y] = at(day ? now : d.rise), [a, b] = [at(d.rahu.start), at(d.rahu.end)];
  const rays = Array.from({ length: 12 }, (_, i) => { const r = i * Math.PI / 6, p = n => (n * Math.cos(r)).toFixed(1) + ' ' + (n * Math.sin(r)).toFixed(1); return `M${p(15)}L${p(20)}`; }).join('');
  return `<svg id="sky" viewBox="0 0 360 184" aria-hidden="true"><defs><clipPath id="skyc"><path d="M0 -40H360V156H0Z"/></clipPath></defs><g fill="none" stroke="var(--gold)" stroke-linecap="round">
  <path d="M34 156A146 132 0 0 1 326 156" stroke-width="1.5" opacity=".75"/><path d="M${a}A146 132 0 0 1 ${b}" stroke="var(--ac)" stroke-width="5"/><path d="M8 156H352" stroke-width="1.5"/><path d="M96 166H264M130 174H230M158 182H202" opacity=".4"/></g>
  <g clip-path="url(#skyc)"><g transform="translate(${x} ${y})"><circle r="10" fill="#ffd98c"/><path d="${rays}" stroke="#ffd98c" stroke-width="1.8" stroke-linecap="round"/></g></g>${moonSvg(deg).replace('<svg ', '<svg x="132" y="50" width="96" height="96" ')}</svg>`;
}
// an invitation on the panchang page, never a notification: the next big festival and a sankalp of its mantra until that day. One at a time, and it can be put away
const BIG = { shivaratri: 'Bhagwan Shiva', chaitra: 'Maa Durga', navratri: 'Maa Durga', janma: 'Bhagwan Krishna', diwali: 'Maa Lakshmi', ram: 'Bhagwan Ram', hanuman: 'Hanuman ji', ganesh: 'Ganesh ji', vasant: 'Maa Saraswati', makar: 'Surya Dev' };
const daysTo = d => Math.round((Date.parse(d) - Date.parse(today())) / 864e5);
const nextBig = () => loadFests().filter(v => BIG[v.id] && LIB[v.sug] && daysTo(v.date) >= 0 && daysTo(v.date) <= (v.id === 'shivaratri' ? 40 : 30) && !(S.meta.set.nofest || {})[v.id + v.date]).sort((a, b) => daysTo(a.date) - daysTo(b.date) - (a.id === 'shivaratri' ? 30 : 0) + (b.id === 'shivaratri' ? 30 : 0))[0];
const takenFor = v => S.meta.mantras.find(m => !m.items && m.name === v.sug && m.sk?.days && P.addDays(m.sk.start, m.sk.days - 1) === v.date && m.sk.start <= today());
function festCard() {
  const v = nextBig(); if (!v) return ''; const n = daysTo(v.date), m = takenFor(v), name = nameOf({ name: v.sug });
  return `<div id="fcard"><h2>${n ? `${n} ${n === 1 ? 'day' : 'days'} to ${v.name}` : `Today is ${v.name}`}</h2><p class="hi">${esc(name)}</p>${m ? `<p class="sm">Your sankalp: day ${skDay(m)} of ${m.sk.days}</p><div class="row"><button class="b" id="fgo">Chant now</button></div>` : `<p class="sm">${n ? `Chant it every day until then, to seek the blessings of ${BIG[v.id]}.` : `Chant it today, to seek the blessings of ${BIG[v.id]}.`}</p><div class="row"><button class="b" id="ftake">${n ? 'Take a sankalp' : 'Chant now'}</button><button class="b q" id="fno">Not now</button></div>`}</div>`;
}
function wireFest() {
  if (!$('fcard')) return; const v = nextBig(), m = takenFor(v), use = f => { setMeta(x => { let q = x.mantras.find(z => !z.items && z.name === v.sug); if (!q) { q = { id: newId(), name: v.sug, goal: 1, target: 125000, carry: 0 }; x.mantras.push(q); } f?.(q); x.cur = q.id; }); chosen = null; renderAll(); go('japa'); };
  if ($('fno')) $('fno').onclick = () => { setMeta(x => (x.set.nofest ||= {})[v.id + v.date] = 1); renderPanchang(); };
  if ($('fgo')) $('fgo').onclick = () => use();
  if ($('ftake')) $('ftake').onclick = () => {
    const days = daysTo(v.date) + 1; if (days === 1) return use(); const old = S.meta.mantras.find(z => !z.items && z.name === v.sug); let g = 1;
    sheet(`<h2>Sankalp until ${v.name}</h2><p class="hi" style="font-size:22px;margin:8px 0">${esc(nameOf({ name: v.sug }))}</p><p class="msg" style="font-weight:600">Malas a day</p><div class="seg" id="fs-g">${[1, 3, 5, 7, 11].map(n => `<button data-g="${n}">${n}</button>`).join('')}</div><p class="msg" id="fs-t"></p>${old && skDay(old) ? '<p class="msg">This takes the place of the sankalp you now have for this mantra. Your counts stay.</p>' : ''}<div class="row" style="margin-top:14px"><button class="b p" id="fs-s">Take this sankalp</button></div>`);
    const draw = () => { $('fs-g').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.g === g)); $('fs-t').textContent = `${days} days from today, ${nf(days * g * BEADS)} chants. The last day is ${v.name}, ${dshort(v.date)}.`; };
    $('fs-g').onclick = e => { const b = e.target.closest('button'); if (b) { g = +b.dataset.g; draw(); } }; draw();
    $('fs-s').onclick = () => { closeSheet(); use(q => { q.goal = g; q.sk = { days, start: today() }; }); toast('Sankalp set'); };
  };
}
const folds = new Set(), fold = (id, t) => `<details class="pf" data-f="${id}"${folds.has(id) ? ' open' : ''}><summary>${t}</summary>`; // the main things stay in view, the rest opens with a tap
// a day's lists begin at sunrise, so before it the running tithi, nakshatra, yoga and karana are in the list of the day before
const nowDay = (k, c, d) => (Date.now() < d.rise && P.day(P.addDays(k, -1), c)) || d;
function renderPanchang() {
  const c = city(), now = Date.now(), k = pkey || cityNow(), isT = k === cityNow();
  $('pdate').textContent = (isT ? 'Today, ' : '') + D0(k).toLocaleDateString(LOC(), { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: hindi() ? 'long' : 'short', year: 'numeric' }); $('pplace').textContent = c.name; $('pinput').value = k;
  const d = P.day(k, c); if (!d) { $('pbody').innerHTML = '<p>The sun doesn\'t both rise and set here on this date, so a panchang can\'t be worked out.</p>'; return; }
  const h0 = isT ? nowDay(k, c, d) : d, ti = isT ? h0.tithi.find(x => now < x.end) || h0.tithi[0] : d.tithi[0], deg = P.F.tithi(isT ? now : d.rise);
  const rk = isT && now >= d.rahu.start && now < d.rahu.end, L = d.set - d.rise, y = t => ((t - d.rise) / L * 100).toFixed(2) + '%', h = x => ((x.end - x.start) / L * 100).toFixed(2) + '%';
  const blk = (n, x, cl = '') => `<i class="${cl}" style="top:${y(x.start)};height:${h(x)}"><b>${n}</b><span>${range(x)}</span></i>`;
  const ln = (l, extra) => l.map(x => `<div>${esc(x.name)} <small>until ${tf(x.end, k)}</small></div>`).join('') + (extra || '');
  const now1 = l => [(isT && l.find(x => now < x.end)) || l[0]]; // the one running now; the full list is folded below
  const Q = { Amrit: ['#b7dd8a', 'best'], Shubh: ['#b7dd8a', 'good'], Labh: ['#b7dd8a', 'gain'], Char: ['#f1d489', 'fine for travel'], Rog: ['#e86a52', 'avoid'], Kaal: ['#e86a52', 'avoid'], Udveg: ['#e86a52', 'avoid'] };
  $('pbody').innerHTML = `${skyArc(d, deg, isT ? now : 0)}<div class="skyt"><span>Sunrise<b>${tf(d.rise)}</b></span><span>Sunset<b>${tf(d.set)}</b></span></div><div id="hero"><p class="t">${ti.hi}</p><p><b>${ti.paksha} ${ti.name}</b> until ${tf(ti.end, k)}</p>${(x => x ? `<p class="sm" id="preg">${x}</p>` : '')(Festivals.regional(k, c, S.meta.set.region, d))}<p class="dim sm">${mname(h0.month)}, Vikram Samvat ${S.meta.set.region === 'guj' ? Festivals.kartikadi(h0) : h0.vikram}, Shaka ${h0.shaka}</p></div>${isT ? festCard() : ''}
  <div class="rk ${rk ? 'on' : ''}"><span>Rahu Kaal<small>${rk ? 'Now. ' : ''}Avoid starting new work</small></span><b>${range(d.rahu)}</b></div>
  <dl class="pk"><div><dt>Nakshatra</dt><dd>${ln(now1(h0.nakshatra))}</dd></div><div><dt>Yoga</dt><dd>${ln(now1(h0.yoga))}</dd></div><div><dt>Karana</dt><dd>${ln(now1(h0.karana))}</dd></div><div><dt>Abhijit</dt><dd>${d.abhijit ? range(d.abhijit, k) : 'Not used on Wednesdays'}</dd></div><div><dt>Yamaganda</dt><dd>${range(d.yama)}</dd></div><div><dt>Gulika Kaal</dt><dd>${range(d.gulika)}</dd></div></dl>
  ${fold('day', 'The day at a glance')}<div class="hd"><span></span><span>Avoid new work</span><span>Good time</span></div>
  <div class="tl"><div class="ax"><span style="top:0;transform:none">${tf(d.rise)}</span><span style="top:25%">${tf(d.rise + L / 4)}</span><span style="top:50%">${tf(d.rise + L / 2)}</span><span style="top:75%">${tf(d.rise + L * .75)}</span><span style="top:100%;transform:translateY(-100%)">${tf(d.set)}</span></div>
  <div class="bad">${blk('Rahu Kaal', d.rahu, 'r')}${blk('Yamaganda', d.yama)}${blk('Gulika Kaal', d.gulika)}</div><div class="good">${d.abhijit ? blk('Abhijit', d.abhijit).replace(range(d.abhijit), tf(d.abhijit.start)) : ''}${blk('Vijaya', d.vijaya).replace(range(d.vijaya), tf(d.vijaya.start))}</div>${isT && now > d.rise && now < d.set ? `<i id="nowline" style="top:${y(now)};left:54px" title="Now"></i>` : ''}</div>
  </details>${fold('muh', 'More muhurat')}<dl><div><dt>Brahma</dt><dd>${range(d.brahma, k)}</dd></div><div><dt>Vijaya</dt><dd>${range(d.vijaya, k)}</dd></div><div><dt>Nishita</dt><dd>${range(d.nishita, k)}<br><small>midnight Shiva puja</small></dd></div>${d.bhadra.length ? `<div><dt>Bhadra</dt><dd>${d.bhadra.map(x => range(x, k)).join('<br>')}<br><small>avoid auspicious starts</small></dd></div>` : ''}</dl>
  </details>${fold('sky', 'All timings, sun and moon')}<dl><div><dt>Tithi</dt><dd>${ln(d.tithi.map(x => ({ ...x, name: x.paksha + ' ' + x.name })))}</dd></div><div><dt>Nakshatra</dt><dd>${ln(d.nakshatra)}</dd></div><div><dt>Yoga</dt><dd>${ln(d.yoga)}</dd></div><div><dt>Karana</dt><dd>${ln(d.karana)}</dd></div><div><dt>${hindi() ? 'सूर्य' : 'Sun'}</dt><dd>${tf(d.rise)} to ${tf(d.set)}<br><small>in ${d.sunSign}</small></dd></div><div><dt>Moon</dt><dd>Rises ${d.moonrise ? tf(d.moonrise) : 'not today'}, sets ${d.moonset ? tf(d.moonset) : 'not today'}<br><small>in ${d.moonSign}</small></dd></div></dl>
  </details>${fold('cho', 'Choghadiya')}<div class="seg"><button data-ch="0" aria-pressed="${!chNight}">Day</button><button data-ch="1" aria-pressed="${chNight}">Night</button></div>${d.chog.filter(x => x.night === chNight).map(x => `<div class="ch ${isT && now >= x.start && now < x.end ? 'on' : ''}" style="--q:${Q[x.name][0]}"><span>${x.name} <span class="dim sm">${Q[x.name][1]}</span></span><span>${range(x)}</span></div>`).join('')}</details>`;
  wireFest(); $('pbody').querySelectorAll('details').forEach(e => e.ontoggle = () => { e.open ? folds.add(e.dataset.f) : folds.delete(e.dataset.f); });
  $('pbody').querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { chNight = b.dataset.ch === '1'; renderPanchang(); });
}
const step = n => { pkey = P.addDays(pkey || cityNow(), n); if (pkey === cityNow()) pkey = null; renderPanchang(); };
$('pprev').onclick = () => step(-1); $('pnext').onclick = () => step(1); $('pdate').onclick = () => { pkey = null; renderPanchang(); };
$('pinput').onchange = e => { if (e.target.value) { pkey = e.target.value === cityNow() ? null : e.target.value; renderPanchang(); } };

function tick() { // strip on the japa screen, for those who turned it on
  if (tab === 'japa') renderCount(); else if (tab === 'settings') renderNext(); $('strip').hidden = S.meta.set.homep !== '1'; if ($('strip').hidden) return;
  try {
    const c = city(), now = Date.now(); let k = cityNow(), d = P.day(k, c); if (!d) return;
    const l = nowDay(k, c, d).tithi, ti = l.find(x => now < x.end) || l[0], r = d.rahu, on = now >= r.start && now < r.end; let nx = d;
    if (now >= r.end) nx = P.day(P.addDays(k, 1), c) || d;
    $('strip').innerHTML = `<span><b>${ti.paksha} ${ti.name}</b> until ${tf(ti.end, k)}</span><span class="${on ? 'now' : ''}"><b>Rahu Kaal</b> ${on ? 'now, until ' + tf(r.end) : (nx === d ? '' : 'tomorrow ') + range(nx.rahu)}</span>`;
  } catch (e) { $('strip').textContent = 'Open panchang'; }
}
$('strip').onclick = () => { pkey = null; go('panchang'); };

/* ---------- vrats ---------- */
let vrats = [], vfor = '', vfilter = 'ekadashi';
function loadVrats() {
  const c = city(), id = [c.lat, c.lon, c.tz, cityNow()].join(); if (vfor === id) return vrats; vfor = id; vrats = [];
  let t = Date.now() - 20 * 864e5; for (let i = 0; i < 14; i++) { const l = P.lunation(t, c); vrats.push(...l.items); t = l.next; } return vrats;
}
const vdate = v => v.kind === 'ekadashi' ? v[S.meta.set.trad] : v.date;
let fests = [], ffor = '';
function loadFests() { const c = city(), g = S.meta.set.region, id = [c.lat, c.lon, c.tz, cityNow(), g].join(); if (ffor !== id) { ffor = id; fests = Festivals.list(Date.now(), c, 13, g); } return fests; }
const upcoming = f => { const k = cityNow(); return (f === 'fest' ? loadFests() : loadVrats()).filter(v => v.kind === f && vdate(v) >= k).sort((a, b) => vdate(a) < vdate(b) ? -1 : 1).slice(0, f === 'ekadashi' ? 25 : 34); };
const par = v => S.meta.set.trad === 'vaish' ? v.pVaish : v.pSmarta;
const parTxt = v => { const p = par(v); return dshort(P.localKey(p.start, city().tz)) + ', ' + (p.end ? range(p) : 'after sunrise at ' + tf(p.start)); };
const daysTo2 = k => Math.round((D0(k) - D0(cityNow())) / 864e5); // by the chosen place's day
// one small drawing in the card on top: the chakra, a trishul, a diya, or the moon as it looks that night
const vsym = e => /Purnima|Amavasya/.test(e.name) && e.kind !== 'fest' ? moonSvg(/Purnima/.test(e.name) ? 179.9 : 1).replace(/role="img" aria-label="[^"]*"/, 'aria-hidden="true"') : SYMBOLS.svg({ ekadashi: 'chakra', fest: 'diya' }[e.kind] || 'trishul');
// how the day is commonly kept, in a line. Customs differ, so it only says what many do
const HOW = v => v.kind === 'ekadashi' ? 'Full fast, or fruit and milk. No grains or beans.' : /Pradosh/.test(v.name) ? 'Many fast in the day and do Shiva puja just after sunset.' : /Shivaratri/.test(v.name) ? 'Many fast in the day and do Shiva puja around midnight.' : v.name === 'Purnima' ? 'Many fast until they see the full moon.' : v.name === 'Amavasya' ? 'Many remember their ancestors and offer water (tarpan).' : '';
const vfacts = (v, k) => { const row = (t, d) => `<div><dt>${t}</dt><dd>${d}</dd></div>`, vai = S.meta.set.trad === 'vaish', ek = v.kind === 'ekadashi', how = HOW(v);
  return (v.start ? row('Tithi', range(v, k)) : '') + (ek ? row('Break the fast', parTxt(v)) : v.vrat ? row('Purnima fast', dshort(v.vrat)) : '') + (how ? row('How to keep it', how) : '')
    + (ek || v.kind === 'fest' ? row('Date kept by', (ek && vai ? 'Vaishnava temples' : v.reg ? $('region').querySelector(`[value=${S.meta.set.region}]`).textContent : 'Most households in India') + (ek && v.smarta !== v.vaish ? `<br><small>${vai ? 'Most households keep' : 'Vaishnava temples keep'} ${dshort(vai ? v.smarta : v.vaish).replace(' ', '\u00a0')}</small>` : '')) : ''); };
// a tap on any date shows that day's own panchang for the chosen place
function vday(v) {
  const k = vdate(v), d = P.day(k, city()), row = (t, x) => `<div><dt>${t}</dt><dd>${x}</dd></div>`, l = a => a.map(x => `<div style="display:block;padding:0;border:0">${esc(x.name)} <small>until ${tf(x.end, k)}</small></div>`).join('');
  sheet(`<h2>${v.name}</h2><p><b>${dlong(k)}</b></p>${v.kind === 'fest' && v.note ? `<p class="dim">${v.note}</p>` : ''}<dl class="vd">${vfacts(v, k)}</dl>${HOW(v) ? '<p class="sm dim msg">Customs differ between families. Do what your health allows.</p>' : ''}<p class="mon">The day in ${city().name}</p><dl class="vd" style="margin-top:0">${d ? row('Sunrise', tf(d.rise)) + row('Sunset', tf(d.set)) + row('Tithi', l(d.tithi.map(x => ({ ...x, name: x.paksha + ' ' + x.name })))) + row('Nakshatra', l(d.nakshatra)) + row('Yoga', l(d.yoga)) : ''}</dl><div class="row" style="margin-top:14px"><button class="b" id="vfull">Full panchang of this day</button></div>`);
  $('vfull').onclick = () => { closeSheet(); pkey = k; go('panchang'); renderPanchang(); };
}
function renderVrat() {
  $('vnote').textContent = 'Hindu festivals and vrat, calculated for your location and time zone: ' + city().name + '.';
  const list = upcoming(vfilter), e = list[0];
  if (e) { const k = vdate(e), n = daysTo2(k), ek = e.kind === 'ekadashi'; $('nextek').innerHTML = `<div class="tp"><p>${ek ? (n === 0 ? 'Ekadashi is today' : n === 1 ? 'Ekadashi is tomorrow' : 'Next Ekadashi in ' + n + ' days') : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : 'In ' + n + ' days'}</p><p class="big">${e.name}</p><p><b>${dlong(k)}</b></p>${e.note ? `<p>${e.note}</p>` : ''}<i>${vsym(e)}</i></div><dl class="vd">${vfacts(e, k)}</dl>`; }
  let mon = ''; $('vlist').innerHTML = list.map((v, i) => { const k = vdate(v), m = D0(k).toLocaleDateString(LOC(), { timeZone: 'UTC', month: 'long', year: 'numeric' }), h = m !== mon ? `<p class="mon">${mon = m}</p>` : '';
    const other = v.kind === 'ekadashi' && v.smarta !== v.vaish ? `<p class="sm">${S.meta.set.trad === 'vaish' ? 'Most households keep' : 'Vaishnava temples keep'} ${dshort(S.meta.set.trad === 'vaish' ? v.smarta : v.vaish)}</p>` : '';
    return h + `<div class="vr" data-i="${i}"><div class="d"><b>${+k.slice(8)}</b>${D0(k).toLocaleDateString(LOC(), { timeZone: 'UTC', weekday: 'short' })}</div><div><h3><button><span>${v.name}</span><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M5 2l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button></h3>${v.kind === 'ekadashi' ? `<p class="sm dim">${mname(v.month)}, ${v.paksha} paksha</p>` : ''}${v.kind === 'fest' ? `<p class="sm dim">${v.note}</p>${v.sug ? `<button class="sug" data-sug="${v.sug}"><span>Chant</span> <span class="hi" data-notr>${esc(nameOf({ name: v.sug }))}</span></button>` : ''}` : `<p class="sm dim">Tithi ${tf(v.start, k)} to ${tf(v.end, k)}</p>`}${v.kind === 'ekadashi' ? `<p class="sm">Break fast ${parTxt(v)}</p>` : ''}${v.vrat ? `<p class="sm">Purnima fast ${dshort(v.vrat)}</p>` : ''}${other}</div></div>`; }).join('') + (vfilter === 'fest' ? '<p class="sm dim msg">Families and temples can keep a festival a day apart. If yours does, follow yours.</p>' : vfilter === 'moon' ? '<p class="sm dim msg">Where the Purnima fast is a day earlier than Purnima, both days are shown.</p>' : '');
  $('vlist').onclick = x => { const q = x.target.closest('.vr'); if (q && !x.target.closest('.sug')) vday(list[q.dataset.i]); };
  $('vlist').querySelectorAll('[data-sug]').forEach(b => b.onclick = () => { go('japa'); useMantra(made(b.dataset.sug)); });
}
$('vf').onclick = e => { const f = e.target.dataset.f; if (!f) return; vfilter = f; $('vf').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.target)); renderVrat(); };

/* ---------- history ---------- */
function skCard(m) {
  const k = skDay(m), t = today(), br = daysOf('_diya'), min = br.reduce((a, d) => a + get('_diya', d), 0); let kd = 0; if (m.sk?.days) for (let i = 0; i < m.sk.days; i++) { const d = P.addDays(m.sk.start, i); if (d > t) break; if (kept(m, d)) kd++; }
  return `<h2>Sankalp</h2><p>${need(m) ? `${nf(want(m))} ${want(m) === 1 ? 'mala' : 'malas'} a day, ${nf(want(m) * BEADS)} chants` : 'All day, no limit'}</p>${m.sk?.days ? `<div class="prog"><i style="width:${(kd / m.sk.days * 100).toFixed(1)}%"></i></div><p class="sm">${k ? `Day ${k} of ${m.sk.days}` : 'This sankalp has finished'}, kept on ${kd} ${kd === 1 ? 'day' : 'days'}</p>${kd && (t > P.addDays(m.sk.start, m.sk.days - 1) || k === m.sk.days && kept(m, t)) ? `<p>${$('seva').innerHTML}</p>` : ''}` : ''}<button class="b" id="hsk" style="margin:10px 0 20px">Change sankalp</button>${min ? `<p class="sm" style="margin-bottom:20px">Dhyan: ${nf(min)} minutes over ${br.length} ${br.length === 1 ? 'day' : 'days'}</p>` : ''}`;
}
// out of the way until opened: each mantra of a set, or one mantra's total over every list it is in
function acrossHtml(m) {
  const row = (n, v) => `<div class="hr"><span class="hi" data-notr>${esc(n)}</span><span class="dim">${ml(Math.floor(v / BEADS))}</span><b>${nf(v)}</b></div>`, own = x => daysOf(x.id).reduce((a, d) => a + get(x.id, d), 0);
  if (m.items) return `<details class="more"><summary>Each mantra in this list</summary>${m.items.map(x => row(nameOf(x), own(x))).join('')}${m.carry ? `<p class="sm dim msg">Your earlier total of ${nf(m.carry)} is for the whole list.</p>` : ''}</details>`;
  const same = S.meta.mantras.flatMap(l => l.items ? l.items.filter(x => x.name === m.name).map(x => [l.name, own(x)]) : l.name === m.name ? [[nameOf(l), life(l)]] : []); if (same.length < 2) return '';
  return `<details class="more"><summary>This mantra in all your lists: ${nf(same.reduce((a, x) => a + x[1], 0))}</summary>${same.map(x => row(...x)).join('')}</details>`;
}
function renderHistory() {
  const m = cur(), ds = daysIn(m), t = today(), L = life(m), last = [...Array(14)].map((_, i) => P.addDays(t, i - 13)), mx = Math.max(BEADS, ...last.map(d => got(m, d)));
  const c = chanted(), run = streak(c), mon = P.addDays(t, -wday(t)), week = WD.map((n, i) => [n, P.addDays(mon, i)]);
  const wk = last.slice(-7).filter(x => got(m, x)), avg = wk.length ? wk.reduce((a, x) => a + got(m, x), 0) / wk.length : 0, left = Math.max(0, (m.target || 0) - L);
  const best = ds.reduce((a, x) => Math.max(a, got(m, x)), 0);
  $('hname').innerHTML = `<span data-notr>${esc(nameOf(m))}</span>`;
  $('hbody').innerHTML = `<div id="hday"><b>${nf(got(m, t))}</b><span>today, ${ml(Math.floor(got(m, t) / BEADS))}</span>${need(m) ? `<div class="prog"><i style="width:${Math.min(100, got(m, t) / (want(m) * BEADS) * 100).toFixed(1)}%"></i></div>` : ''}</div><div class="two"><div><b>${nf(L)}</b><span>lifetime, ${ml(Math.floor(L / BEADS))}</span></div><div><b>${nf(ds.length)}</b><span>${ds.length === 1 ? 'day' : 'days'} chanted here</span></div><div><b>${nf(Math.round(avg))}</b><span>average per day this week</span></div><div><b>${nf(best)}</b><span>best day here</span></div></div>
  <h2>Your habit</h2><p>${run > 1 ? `${run} days in a row` : c.has(t) ? 'You chanted today' : 'Today is a good day to begin'}</p><div id="week">${week.map(([n, k]) => `<div class="${c.has(k) ? 'y' : ''}${k === t ? ' t' : ''}"><i>${c.has(k) ? '<svg viewBox="0 0 18 18"><path d="M4 9.500l3.500 3.500L14 5.500" fill="none" stroke="currentColor" stroke-width="2.600"/></svg>' : ''}</i>${n}<span class="vh">${c.has(k) ? ', chanted' : k > t ? '' : ', not chanted'}</span></div>`).join('')}</div><p class="sm dim">Counts all your mantras.${rdays() === '1111111' ? '' : ' Days you left out of your reminders never break the run.'}</p><div class="seg" style="margin-bottom:20px"><button id="hreal">Add malas from real beads</button><button id="htot">Add a total from another app</button>${S.meta.set.nDaily ? '' : '<button id="hrem">Set a reminder</button>'}</div>
  ${skCard(m)}${acrossHtml(m)}${m.target ? `<h2>Lifetime goal of ${nf(m.target)}</h2><div class="prog"><i style="width:${Math.min(100, L / m.target * 100).toFixed(1)}%"></i></div>` : '<h2>Lifetime goal</h2>'}<p class="sm">${!m.target ? 'No limit. Your count just keeps growing.' : left ? nf(left) + ' to go' + (avg && ds.length > 6 ? '. At this pace you finish around ' + D0(P.addDays(t, Math.min(36500, Math.ceil(left / avg)))).toLocaleDateString(LOC(), { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }) + '.' : '.') : 'Complete.'}</p><button class="b" id="hedit" style="margin:10px 0 22px">Change goal</button>
  ${last.filter(x => got(m, x)).length > 1 ? `<h2>Last 14 days</h2><div id="bars">${last.map(x => `<div class="${x === t ? 't' : ''}" title="${dshort(x)}: ${got(m, x)}"><i style="height:${(got(m, x) / mx * 84).toFixed(1)}%"></i>${+x.slice(8)}</div>`).join('')}</div>` : ''}
  <h2>Every day</h2>${ds.length ? ds.slice(0, 400).map(x => `<button class="hr" data-d="${x}"><span>${D0(x).toLocaleDateString(LOC(), { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: hindi() ? 'long' : 'short', year: 'numeric' })}</span><span class="dim">${ml(+(got(m, x) / BEADS).toFixed(1))}</span><b>${nf(got(m, x))}</b></button>`).join('') : '<p class="dim">Your days will list here once you start counting.</p>'}<div class="seg two" style="margin-top:14px"><button id="hadd">Add a past day</button><button id="hback">Backup</button></div>`;
  $('hsk').onclick = sankalp; $('hreal').onclick = realMalas; $('htot').onclick = oldTotal; if ($('hrem')) $('hrem').onclick = () => { go('settings'); $('rday').scrollIntoView({ block: 'center' }); }; $('hback').onclick = () => { go('settings'); $('bksw').scrollIntoView({ block: 'center' }); };
  $('hedit').onclick = () => editMantra(m); $('hadd').onclick = () => editDay(P.addDays(t, -1)); $('hbody').querySelectorAll('[data-d]').forEach(b => b.onclick = () => editDay(b.dataset.d));
}

/* ---------- sheets ---------- */
let back;
function sheet(html) { hush(); if ($('sheet').hidden) back = document.activeElement; $('sbox').innerHTML = html + '<div style="margin-top:16px"><button class="b" id="sx">Close</button></div>'; $('sheet').hidden = false; $('sx').onclick = closeSheet; $('sbox').scrollTop = 0; }
function closeSheet() { if ($('sheet').hidden) return; if (mic && !ear) closeMic(); $('sheet').hidden = true; try { back?.focus({ preventScroll: true }); } catch (e) {} }
$('sheet').onclick = e => { if (e.target === $('sheet')) closeSheet(); };
const LIB = Object.fromEntries(MANTRAS.map(x => [x.hi, x])), lang = () => S.meta.set.lang === 'en' ? 'en' : 'hi';
const nameOf = m => lang() === 'en' ? (m.en || LIB[m.name]?.en || m.name) : m.name;
const words = m => m.text || LIB[m.name]?.w || '';
// the full words of a long mantra, in the chosen language
const fullWords = (m, l = lang()) => { const b = LIB[m.name], own = m.text && (!b || m.text !== b.w), e = m.we || (own ? '' : b?.we) || ''; return l === 'en' ? e || (m.en || b?.en ? '' : words(m)) : words(m); };
// tapping the mantra: the other language and the meaning
function aboutMantra() {
  unhold(); const m = act(), b = LIB[m.name], en = m.en || b?.en || '', we = fullWords(m, 'en'), w = words(m), hi = `<h2 class="hi" style="font-weight:400;font-size:24px" data-notr>${esc(m.name)}</h2>${w ? `<p class="hi" style="white-space:pre-line;font-size:18px" data-notr>${esc(w)}</p>` : ''}`, e = en || we !== w ? `<p style="font-weight:600;margin-top:10px" data-notr>${esc(en)}</p>${we && we !== w ? `<p style="white-space:pre-line" data-notr>${esc(we)}</p>` : ''}` : '';
  sheet(`${lang() === 'en' ? e + hi : hi + e}${b?.m ? `<p class="dim" style="margin-top:12px">${b.m}</p>` : ''}<div class="seg" style="margin-top:16px"><button id="am-c">Change mantra</button></div>`); $('am-c').onclick = () => cur().items ? showSet() : pickMantra();
}
$('mname').onclick = $('mtext').onclick = aboutMantra; $('mset').onclick = () => showSet(); $('smantra').onclick = () => pickMantra();
let asked = false;
function welcome() { // someone new, with nothing saved: ask which mantra they chant
  if (asked || S.meta.at || Object.values(allDays()).some(o => Object.keys(o).length)) return; asked = true; pickMantra(true);
}
function made(full, eng, sym) { // a mantra from its words: long ones get a short name and keep the full text
  full = full.trim(); const flat = full.replace(/\s+/g, ' '); let name = flat, text; if (flat.length > 44 || /\n/.test(full)) { text = full; name = flat.slice(0, 34).replace(/\s+\S*$/, '') + '…'; }
  return { name, ...(sym ? { sym } : {}), ...(text ? { text } : {}), ...(eng ? (text || eng.length > 44 ? { we: eng, en: eng.replace(/\s+/g, ' ').slice(0, 34).replace(/\s+\S*$/, '') + '…' } : { en: eng }) : {}) };
}
// a new person's first picture is of the deity in their first mantra. Only then: later it changes only when they choose one
const FIRSTPIC = { trishul: 'shivparvati', flute: 'radhakrishna', chakra: 'vishnuji', shankh: 'vishnuji', bow: 'ramdarbar', eyes: 'adishakti', lion: 'adishakti', lotus: 'lakshmiji', veena: 'saraswatiji', ganesh: 'ganeshji', gada: 'hanumanji', sun: 'ganga' };
function useMantra(v, first) { // same name: switch to it. Untouched starter: replace it. Otherwise add it with its own count.
  setMeta(x => { const h = x.mantras.find(m => !m.items && m.name === v.name); if (h) { x.cur = h.id; if (v.sym) h.sym = v.sym; return; } if (first && !x.mantras[0].items) { Object.assign(x.mantras[0], v); x.cur = x.mantras[0].id; return; } const id = newId(); x.mantras.push({ id, ...v, goal: 1, target: 125000, carry: 0 }); x.cur = id; });
  if (first) setMeta(x => { if (x.set.wall === DEF.set.wall) x.set.wall = FIRSTPIC[symOf(act())] || x.set.wall; });
  closeSheet(); renderAll(); sankalp();
}
const MG = [['top', 'Popular'], ['shiva', 'Bhagwan Shiva'], ['krishna', 'Bhagwan Krishna'], ['vishnu', 'Bhagwan Vishnu and Ram'], ['maa', 'Maa'], ['other', 'Ganesh ji, Hanuman ji, Surya Dev'], ['peace', 'Guru and peace']];
let mg = 'top';
function pickMantra(first, into) { // into: choosing a mantra for a set, not a list of its own
  const use = v => into ? into(v) : useMantra(v, first);
  const mine = first || into ? '' : `<h2>${S.meta.mantras.length > 1 ? 'Your mantras' : 'Your mantra'}</h2>${byHabit().map(m => `<div class="opt"><button data-m="${esc(m.id)}" aria-current="${m.id === S.meta.cur}"><span class="hi" data-notr>${esc(nameOf(m))}</span><br><span class="sm dim">${m.items ? live(m).length + ' mantras, ' : ''}${ml(Math.floor(life(m) / BEADS))}, ${nf(life(m))} chants</span></button><button class="b" data-e="${esc(m.id)}">Edit</button></div>`).join('')}`;
  sheet(`${first ? `<div class="seg" id="wl" data-notr><button data-n="en" aria-pressed="${!hindi()}">English</button><button data-n="hi" aria-pressed="${hindi()}">हिन्दी</button></div>` : ''}${mine}<h2 style="margin-top:${mine ? 18 : 0}px">${first ? 'Which mantra do you chant?' : into ? 'Add a mantra' : 'Choose another mantra'}</h2><p class="sm dim">${first ? 'You can change it any time by tapping its name.' : into ? '' : 'Each one keeps its own count and sankalp.'}</p><input class="in" id="mq" type="search" autocomplete="off" aria-label="Search in Hindi or English" placeholder="Search in Hindi or English" style="margin-top:8px"><div class="seg x" id="mg">${MG.map(([k, n]) => `<button data-n="${k}">${n}</button>`).join('')}</div><div class="seg own"><details><summary>Add my own</summary><label class="fld"><span>The mantra, in any language</span><textarea class="in hi" id="own-n" maxlength="600" rows="2"></textarea></label><label class="fld"><span>In English letters (optional)</span><textarea class="in" id="own-e" maxlength="600" rows="2"></textarea></label>${symPick('own-y')}<div class="seg"><button id="own-s" style="background:var(--ac);color:var(--acInk);font-weight:600">Use my mantra</button></div></details>${into ? '' : '<button id="mk-set">Several together</button>' + (first && NATIVE ? '<button id="w-bk">Restore my backup</button>' : '')}</div><div id="ml"></div>`);
  if (first) { $('wl').onclick = e => { const b = e.target.closest('button'); if (b) { const at = S.meta.at; pickLang(b.dataset.n); S.meta.at = at; pickMantra(true); } }; if ($('w-bk')) $('w-bk').onclick = bring; }
  if ($('mk-set')) $('mk-set').onclick = () => editSet(); if (into) $('sx').onclick = () => into();
  // the same words typed another way: गोविंदाय and गोविन्दाय, त्र्यम्बकम् and त्र्यम्बकं, Mahamrityunjay and Maha Mrityunjaya, with or without commas
  const fold = t => t.toLowerCase().replace(/[^\p{L}\p{M}\s]/gu, ' ').replace(/[ङञणनम]्(?=[क-म])|म्(?=\s|$)/g, 'ं').replace(/[ःऽ]/g, '').replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/sh/g, 's').replace(/w/g, 'v').replace(/y/g, 'i').replace(/i+/g, 'i').replace(/\s+/g, ' ').trim(), tight = t => fold(t).replace(/ /g, '');
  const list = () => { const q = fold($('mq').value), all = x => [x.hi, x.en, x.w, x.we, x.m].join(' '); $('mg').hidden = !!q; $('mg').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.n === mg));
    let l = MANTRAS.filter(x => q ? fold(all(x)).includes(q) : mg === 'top' ? x.top : x.g === mg); if (q && !l.length) l = MANTRAS.filter(x => tight(all(x)).includes(tight(q)));
    $('ml').innerHTML = l.map(x => `<button class="mn" data-p="${x.hi}"><b data-notr>${x.hi}</b><span style="font-weight:600" data-notr>${x.en}</span>${x.w ? `<span class="hi" style="margin-top:4px">${x.w}</span><span class="sm" data-notr>${x.we}</span>` : ''}<span class="sm dim" style="margin-top:3px">${x.m}</span></button>`).join('') || '<p class="msg">Not in the list. Tap Add my own above.</p>';
    $('ml').querySelectorAll('[data-p]').forEach(b => b.onclick = () => use(made(b.dataset.p))); };
  $('mq').oninput = list; $('mg').onclick = e => { const b = e.target.closest('button'); if (b) { mg = b.dataset.n; list(); } }; list();
  pickList();
  $('sbox').querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const m = S.meta.mantras.find(q => q.id === b.dataset.e); m.items ? editSet(m) : editMantra(m); });
  const oy = wireSym('own-y', '', () => [$('own-n').value, $('own-e').value]); $('own-n').oninput = $('own-e').oninput = oy.mark;
  $('own-s').onclick = () => { const n = $('own-n').value.trim() || $('own-e').value.trim(); if (n) use(made(n, $('own-e').value.trim(), oy.get())); else $('own-n').focus(); };
}
// centre symbol: '' follows the words of the mantra
const symPick = id => `<p class="msg" style="font-weight:600">Symbol in the centre</p><div class="syms" id="${id}"><button data-s="" aria-pressed="false"><span></span>Match mantra</button>${Object.entries(SYMBOLS.list).map(([k, x]) => `<button data-s="${k}" aria-pressed="false">${SYMBOLS.svg(k)}${x[0]}</button>`).join('')}</div>`;
function wireSym(id, v, words) { // returns a function that gives the chosen symbol
  const mark = () => { $(id).firstElementChild.firstElementChild.innerHTML = SYMBOLS.svg(SYMBOLS.guess(...words())); $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === v)); };
  $(id).onclick = e => { const b = e.target.closest('button'); if (b) { v = b.dataset.s; mark(); } }; mark(); return { get: () => v, mark };
}
function editMantra(m) {
  sheet(`<h2>${m ? 'Edit mantra' : 'Add a mantra'}</h2><label class="fld"><span>Name</span><input class="in hi" id="em-n" maxlength="200" value="${esc(m?.name || '')}"></label>${lifeHtml('em', m, m?.target ?? 125000)}<label class="fld"><span>Full words, shown while you chant (optional)</span><textarea class="in hi" id="em-w" maxlength="600" rows="3">${esc(m ? words(m) : '')}</textarea></label><label class="fld"><span>In English letters (optional)</span><textarea class="in" id="em-e" maxlength="600" rows="2">${esc(m ? m.we || m.en || LIB[m.name]?.we || LIB[m.name]?.en || '' : '')}</textarea></label>${symPick('em-y')}<div class="seg" style="margin-top:16px"><button class="b p" id="em-s" style="background:var(--ac)">Save</button>${m && S.meta.mantras.length > 1 ? '<button class="b" id="em-d">Remove from list</button>' : ''}${m && taught(m) ? '<button class="b" id="em-v">Teach my voice again</button>' : ''}</div>`); if ($('em-v')) $('em-v').onclick = () => { setMeta(x => x.cur = m.id); teach(m); };
  const ey = wireSym('em-y', SYMBOLS.list[m?.sym] ? m.sym : '', () => [$('em-n').value, $('em-w').value + ' ' + $('em-e').value]); $('em-n').oninput = $('em-w').oninput = $('em-e').oninput = ey.mark;
  const num = wireLife('em', m);
  $('em-s').onclick = () => { const name = $('em-n').value.trim(); if (!name) { $('em-n').focus(); return; } const v = { name, sym: ey.get(), text: $('em-w').value.trim(), ...(e => e.length > 44 || /\n/.test(e) ? { we: e, en: LIB[name]?.en || e.replace(/\s+/g, ' ').slice(0, 34).replace(/\s+\S*$/, '') + '…' } : { we: '', en: e })($('em-e').value.trim()), ...num() };
    if (m && name !== m.name && voices(m).length && !prints[name]) { for (const k of ['', '+']) if (prints[k + m.name]) prints[k + name] = prints[k + m.name]; if (!S.meta.mantras.some(q => q.id !== m.id && (q.name === m.name || q.items?.some(y => y.name === m.name)))) { delete prints[m.name]; delete prints['+' + m.name]; } savePrints(); } // a new name keeps the voice
    setMeta(x => { if (m) Object.assign(x.mantras.find(q => q.id === m.id), v); else { const id = 'm' + Date.now().toString(36); x.mantras.push({ id, goal: 1, ...v }); x.cur = id; } }); closeSheet(); renderAll(); };
  if ($('em-d')) $('em-d').onclick = e => { if (!e.target.dataset.ok) { e.target.dataset.ok = 1; e.target.textContent = 'Tap again to remove'; return; } setMeta(x => { x.mantras = x.mantras.filter(q => q.id !== m.id); x.cur = x.mantras[0].id; }); closeSheet(); renderAll(); };
}
function editDay(d) {
  const m = act(); sheet(`<h2>Set a day's count</h2><label class="fld"><span>Date</span><input class="in" type="date" id="ed-d" max="${today()}" value="${d}"></label><label class="fld"><span>Count (one mala is 108)</span><input class="in" type="number" inputmode="numeric" min="0" id="ed-n" value="${get(m.id, d)}"></label><div class="seg" style="margin-top:16px"><button class="b" id="ed-s" style="background:var(--ac);color:var(--acInk)">Save</button></div>`);
  $('ed-d').onchange = () => { $('ed-n').value = get(m.id, $('ed-d').value); };
  $('ed-s').onclick = () => { const k = $('ed-d').value, n = Math.max(0, Math.round(+$('ed-n').value) || 0); if (!k || k > today()) return; add(m.id, k, n - get(m.id, k)); closeSheet(); renderAll(); };
}
// malas for a set go to its mantras in order, as if they had been chanted here
function spread(m, n) { while (n-- > 0) add(turn(m).id, today(), BEADS); chosen = null; }
function realMalas() {
  const m = cur(); sheet(`<h2>Add malas from real beads</h2><p class="hi">${esc(nameOf(m))}</p><p class="sm dim">For malas you chanted away from the app today. Each one adds 108.</p><label class="fld"><span>How many malas</span><input class="in" type="number" inputmode="numeric" min="1" max="1000" id="rm-n" value="1"></label><div class="seg" style="margin-top:16px"><button id="rm-s" style="background:var(--ac);color:var(--acInk);font-weight:600">Add</button></div>`);
  $('rm-s').onclick = () => { const n = Math.min(1000, Math.max(0, Math.round(+$('rm-n').value) || 0)); if (!n) { $('rm-n').focus(); return; } undoable('Added ' + nf(n) + (n === 1 ? ' mala' : ' malas'), () => m.items ? spread(m, n) : add(m.id, today(), n * BEADS)); };
}
// a total from elsewhere, typed as chants or as malas
const totalPick = (id, v) => `<div class="tot"><input class="in" id="${id}" type="number" inputmode="numeric" min="0" value="${v || ''}" placeholder="0" aria-label="Total so far"><div class="seg" id="${id}-u"><button data-n="1" aria-pressed="true">Chants</button><button data-n="108" aria-pressed="false">Malas</button></div></div><p class="sm dim" id="${id}-t"></p>`;
const totalOf = id => Math.min(1e10, Math.max(0, Math.round((+$(id).value || 0) * +$(id + '-u').querySelector('[aria-pressed=true]').dataset.n)));
function wireTotal(id, f) {
  let typed = false; const show = () => { const n = totalOf(id); $(id + '-t').textContent = f ? f(n) : n ? nf(n) + ' chants, ' + nf(+(n / BEADS).toFixed(1)) + ' malas' : ''; };
  $(id).oninput = () => { typed = true; show(); };
  $(id + '-u').onclick = e => { const b = e.target.closest('button'), u = $(id + '-u').querySelector('[aria-pressed=true]'); if (!b || b === u) return; if (!typed && +$(id).value) $(id).value = +(totalOf(id) / b.dataset.n).toFixed(2); $(id + '-u').querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); show(); }; show();
}
/* the two lifetime numbers, for one mantra or a set. The total is the whole number the person wants to see: what this app has counted is taken off
   before it is kept as carry, so nothing is counted twice. A goal of 0 means no limit. */
const GOALS = [125000, 1000000, 10000000], counted = m => m ? life(m) - (m.carry || 0) : 0;
const lifeHtml = (id, m, target) => `<p class="msg" style="font-weight:600">Lifetime count so far</p>${totalPick(id + '-c', m ? life(m) : 0)}
  <p class="msg" style="font-weight:600">Lifetime goal, in chants</p><div class="seg" id="${id}-g">${GOALS.map(g => `<button data-g="${g}">${nf(g)}</button>`).join('')}<button data-g="0">No limit</button><button data-g="own">My own</button></div><input class="in" id="${id}-t" type="number" inputmode="numeric" min="1" step="any" value="${target || ''}" aria-label="Lifetime goal, in chants" style="margin-top:8px"><p class="sm dim" id="${id}-gt"></p>`;
function wireLife(id, m) { // returns a function that gives { target, carry }
  const was = counted(m), t = $(id + '-t'); let g = m && !m.target ? '0' : GOALS.includes(+t.value) ? t.value : 'own';
  const val = () => g === '0' ? 0 : g === 'own' ? Math.min(1e13, Math.max(0, Math.round(+t.value || 0))) : +g;
  const draw = () => { $(id + '-g').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === g)); t.hidden = g !== 'own'; const v = val(); $(id + '-gt').textContent = v ? nf(v) + ' chants, ' + nf(+(v / BEADS).toFixed(1)) + ' malas' : 'Your count just keeps growing.'; };
  $(id + '-g').onclick = e => { const b = e.target.closest('button'); if (!b) return; g = b.dataset.g; draw(); if (g === 'own') { t.focus(); t.select(); } }; t.oninput = draw; draw();
  wireTotal(id + '-c', n => n < was ? 'This app has already counted ' + nf(was) + ', so it starts there.' : n ? nf(n) + ' chants, ' + nf(+(n / BEADS).toFixed(1)) + ' malas' : '');
  return () => ({ target: val(), carry: Math.max(0, totalOf(id + '-c') - was) });
}
function oldTotal() { // chants counted elsewhere go into the lifetime number, not into any one day
  const m = cur(); sheet(`<h2>Add a total from another app</h2><p class="hi" data-notr>${esc(nameOf(m))}</p>${totalPick('ot-n', m.carry)}<div class="seg" style="margin-top:16px"><button id="ot-s" style="background:var(--ac);color:var(--acInk);font-weight:600">Save</button></div>`);
  wireTotal('ot-n', n => 'Your lifetime count will be ' + nf(life(m) - (m.carry || 0) + n));
  $('ot-s').onclick = () => { const n = totalOf('ot-n'); undoable('Total saved', () => setMeta(x => { x.mantras.find(q => q.id === m.id).carry = n; })); };
}

/* ---------- a set of mantras chanted in order ---------- */
const pickList = () => $('sbox').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { unhold(); setMeta(x => x.cur = b.dataset.m); closeSheet(); renderAll(); });
function showSet() {
  unhold(); const m = cur(); if (!m.items) return pickMantra(); const a = act(m);
  sheet(`<h2 data-notr>${esc(m.name)}</h2><p class="sm dim">Tap one to chant it now. The next follows by itself.</p>${live(m).map(x => `<div class="opt"><button data-x="${esc(x.id)}" aria-current="${x.id === a.id}"><span class="hi" data-notr>${esc(nameOf(x))}</span></button><span class="dim">${rounds(x)}/${x.n * Math.max(1, need(m))}</span></div>`).join('')}<div class="seg" style="margin-top:16px"><button id="ss-e">Edit this list</button><button id="ss-o">Change mantra</button></div>${S.meta.mantras.length > 1 ? `<h2 style="margin-top:14px">Your other mantras</h2>${byHabit().filter(x => x.id !== m.id).map(x => `<div class="opt"><button data-m="${esc(x.id)}"><span class="hi" data-notr>${esc(nameOf(x))}</span></button><span class="dim">${nf(life(x))}</span></div>`).join('')}` : ''}`);
  pickList();
  $('sbox').querySelectorAll('[data-x]').forEach(b => b.onclick = () => { chosen = { d: today(), id: b.dataset.x }; closeSheet(); renderAll(); }); $('ss-e').onclick = () => editSet(m); $('ss-o').onclick = () => pickMantra();
}
const newId = (() => { let n = 0; return () => 'm' + Date.now().toString(36) + (n++).toString(36); })();
function editSet(m, d) { // d is the draft while mantras are being picked
  d ||= m ? { ...clone(m), items: live(clone(m)) } : { name: '', items: [], carry: 0, target: 1000000, goal: 1 };
  const D = { ...(m || d), items: m ? m.items : [], carry: d.carry, target: d.target };
  sheet(`<h2>${m ? 'Edit this list' : 'Several mantras, one count'}</h2><label class="fld"><span>Name of this list</span><input class="in" id="es-n" maxlength="60" placeholder="My daily japa" value="${esc(d.name)}"></label>
  <p class="msg" style="font-weight:600">Mantras, in the order you chant them</p><div id="es-l"></div><div class="seg"><button id="es-a">Add a mantra</button></div>
  ${lifeHtml('es', D, d.target)}
  <div class="seg" style="margin-top:16px"><button id="es-s" style="background:var(--ac);color:var(--acInk);font-weight:600">Save</button>${m && S.meta.mantras.length > 1 ? '<button id="es-d">Remove this list</button>' : ''}</div><p class="msg" id="es-m" role="status"></p>`);
  const num = wireLife('es', D);
  const keepD = () => { d.name = $('es-n').value; Object.assign(d, num()); };
  const list = () => { $('es-l').innerHTML = d.items.map((x, i) => `<div class="it"><span class="hi" data-notr>${i + 1}. ${esc(nameOf(x))}</span><div><button data-a="up" data-i="${i}" aria-label="Move up" ${i ? '' : 'disabled'}>↑</button><button data-a="dn" data-i="${i}" aria-label="Move down" ${i < d.items.length - 1 ? '' : 'disabled'}>↓</button><button data-a="less" data-i="${i}" aria-label="One mala fewer">−</button><span class="q">${x.n} ${x.n === 1 ? 'mala' : 'malas'}</span><button data-a="more" data-i="${i}" aria-label="One mala more">+</button><button data-a="x" data-i="${i}" aria-label="Remove">✕</button></div></div>`).join('') || '<p class="dim sm">No mantras yet.</p>'; const n = d.items.reduce((a, x) => a + x.n, 0); $('es-m').textContent = n ? nf(n) + (n === 1 ? ' mala' : ' malas') + ' a day, ' + nf(n * BEADS) + ' chants' : ''; };
  list();
  $('es-l').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, l = d.items, x = l[i]; ({ up: () => l.splice(i - 1, 0, l.splice(i, 1)[0]), dn: () => l.splice(i + 1, 0, l.splice(i, 1)[0]), less: () => { x.n = Math.max(1, x.n - 1); }, more: () => { x.n = Math.min(108, x.n + 1); }, x: () => { l.splice(i, 1); } })[b.dataset.a](); list(); };
  $('es-a').onclick = () => { keepD(); pickMantra(false, x => { if (x) d.items.push({ id: newId(), n: 1, ...x }); editSet(m, d); }); };
  $('es-s').onclick = () => {
    keepD(); if (!d.items.length) { $('es-m').textContent = 'Add at least one mantra.'; return; } d.name = d.name.trim() || T('My daily japa'); unhold(); chosen = null;
    if (m) for (const x of m.items) if (!d.items.some(q => q.id === x.id) && daysOf(x.id).length) { const h = d.items.findIndex(q => q.name === x.name && !daysOf(q.id).length); if (h >= 0) d.items[h].id = x.id; else d.items.push({ ...x, gone: 1 }); }
    setMeta(x => { if (m) { const q = x.mantras.find(z => z.id === m.id); Object.assign(q, { name: d.name, items: d.items, carry: d.carry, target: d.target }); } else { const id = newId(), only = x.mantras.length === 1 && !life(x.mantras[0]); x.mantras.push({ ...d, id }); if (only) x.mantras.shift(); x.cur = id; } }); closeSheet(); renderAll();
  };
  if ($('es-d')) $('es-d').onclick = e => { if (!e.target.dataset.ok) { e.target.dataset.ok = 1; e.target.textContent = 'Tap again to remove'; return; } unhold(); setMeta(x => { x.mantras = x.mantras.filter(q => q.id !== m.id); if (x.cur === m.id) x.cur = x.mantras[0].id; }); closeSheet(); renderAll(); };
}
document.querySelectorAll('[data-sheet=place]').forEach(b => b.onclick = pickPlace);
function pickPlace() {
  const c = city(); let zones = []; try { zones = Intl.supportedValuesOf('timeZone'); } catch (e) { zones = [...new Set(CITIES.map(x => x.tz))]; } if (!zones.includes(c.tz)) zones.unshift(c.tz);
  sheet(`<h2>Your place</h2><p class="sm dim">Sunrise, Rahu Kaal and Ekadashi change with the place.</p>${NATIVE ? '<div class="seg"><button id="pl-g">Use my location</button></div><p class="msg" id="pl-gm"></p>' : ''}<label class="fld"><span>Search city</span><input class="in" id="pl-q" autocomplete="off"></label><div id="pl-l"></div>
  <details style="margin-top:14px"><summary style="min-height:44px">My town isn't listed</summary><label class="fld"><span>Name</span><input class="in" id="pl-n" value="${esc(c.name)}"></label><label class="fld"><span>Latitude (south is minus)</span><input class="in" id="pl-a" value="${c.lat}"></label><label class="fld"><span>Longitude (west is minus)</span><input class="in" id="pl-o" value="${c.lon}"></label><label class="fld"><span>Time zone</span><select class="in" id="pl-z">${zones.map(z => `<option ${z === c.tz ? 'selected' : ''}>${z}</option>`).join('')}</select></label><div class="seg"><button id="pl-s">Use this place</button></div><p class="msg" id="pl-m"></p></details>`);
  const use = x => { setMeta(m => m.set.city = { name: x.name, lat: x.lat, lon: x.lon, tz: x.tz }); closeSheet(); renderAll(); tick(); };
  const list = () => { const q = $('pl-q').value.trim().toLowerCase(), l = CITIES.filter(x => (x.name + ' ' + x.country + ' ' + T(x.name)).toLowerCase().includes(q)).sort((a, b) => (b.tz === c.tz) - (a.tz === c.tz)).slice(0, q ? 20 : 8); $('pl-l').innerHTML = l.map(x => `<div class="opt"><button data-i="${CITIES.indexOf(x)}" aria-current="${x.name === c.name}">${x.name} <span class="dim">${x.country}</span></button></div>`).join('') || '<p class="msg">No match. Add it below by latitude and longitude.</p>'; $('pl-l').querySelectorAll('[data-i]').forEach(b => b.onclick = () => use(CITIES[+b.dataset.i])); };
  $('pl-q').oninput = list; list();
  if ($('pl-g')) $('pl-g').onclick = async () => { $('pl-gm').textContent = 'Finding your place'; try { const g = await NATIVE.where(), d = x => Math.hypot(x.lat - g.lat, (x.lon - g.lon) * Math.cos(g.lat * Math.PI / 180)) * 111, n = CITIES.reduce((a, x) => d(x) < d(a) ? x : a); if (Math.abs(g.lat) > 66) throw 0; use({ name: d(n) < 40 ? n.name : 'My location', lat: +g.lat.toFixed(2), lon: +g.lon.toFixed(2), tz: tzHere() }); } catch (x) { $('pl-gm').textContent = 'Your location isn\'t available. Allow location for this app, or choose a city below.'; } };
  $('pl-s').onclick = () => { const lat = parseFloat($('pl-a').value), lon = parseFloat($('pl-o').value); if (!(Math.abs(lat) <= 66) || !(Math.abs(lon) <= 180)) { $('pl-m').textContent = 'Latitude must be between -66 and 66, longitude between -180 and 180.'; return; } use({ name: $('pl-n').value.trim() || 'My place', lat, lon, tz: $('pl-z').value }); };
}

/* ---------- wallpaper ---------- */
let photo = null; try { photo = localStorage.getItem('japa.photo'); } catch (e) {}
// colours for the whole app. Without a theme they come from the wallpaper; with one the wallpaper stays and is toned to match (see #wall::after)
const THEMES = {
  dark: { name: 'Dark temple', bg: '#0c0a08', ac: '#e3ae55', acInk: '#241500', disc: ['#231d18', '#130f0c'], ink: '#f3e2bd', bead: '#54412f', lit: '#f3d291' },
  warm: { name: 'Warm temple', bg: '#48190f', ac: '#ffc061', acInk: '#371300', disc: ['#fff0cf', '#f6c778'], ink: '#5a1e0c', bead: '#7d3b24', lit: '#ffe3a8' },
  light: { name: 'Light temple', bg: '#fbf0db', ac: '#a8380c', acInk: '#fff6e6', disc: ['#fffaf0', '#f4dfb4'], ink: '#5a2410', bead: '#dcbf90', lit: '#c47d1a' } };
function renderThemes() {
  const now = S.meta.set.theme || '', own = S.meta.set.wall === 'own' ? OWN : WALLS.find(x => x.id === S.meta.set.wall) || WALLS[0], h = [['', { ...own, name: 'From wallpaper' }], ...Object.entries(THEMES)].map(([k, t]) => `<button data-n="${k}" aria-pressed="${k === now}"><i style="background:${t.bg}"><u style="background:${t.disc[0]}"></u><u style="background:${t.ac}"></u></i>${t.name}</button>`).join('');
  if ($('themes').dataset.h !== h) { $('themes').dataset.h = h; $('themes').innerHTML = h; }
}
$('themes').onclick = e => { const b = e.target.closest('button'); if (b) { setMeta(m => m.set.theme = b.dataset.n); renderAll(); } };
function applyWall() {
  fixWall(); let id = S.meta.set.wall; if (id === 'own' && !photo) id = 'kailash'; const own = id === 'own' ? OWN : WALLS.find(x => x.id === id) || WALLS[0], th = THEMES[S.meta.set.theme], w = th ? { ...own, id: '', ...th } : own, r = document.documentElement.style; $('app').dataset.theme = S.meta.set.theme || '';
  for (const [k, v] of Object.entries({ bg: w.bg, ac: w.ac, acInk: w.acInk, bead: w.bead, lit: w.lit, cut: w.id === 'own' ? '#1c1b1e' : w.disc[0], d1: w.disc[0], d2: w.disc[1], dink: w.ink })) r.setProperty('--' + k, v);
  $('mala').classList.toggle('pale', /^#[ef]/i.test(w.ink)); // a pale count on a dark disc needs a deeper gold behind it
  NATIVE?.bars?.(S.meta.set.theme === 'light');
  const lap = inLap(); if ($('app').classList.contains('lap') !== lap) { $('app').classList.toggle('lap', lap); beadKind = ''; renderBeads(act(cur())); if (tab === 'japa') renderCount(); place(); }
  if ($('wall').dataset.id === id && id !== 'own') return; $('wall').dataset.id = id; $('app').classList.toggle('darshan', !!own.full); frame(); renderBeads(act(cur())); if (tab === 'japa') renderCount();
  if (id === 'own') { const i = new Image(); i.alt = ''; i.src = photo; $('wall').replaceChildren(i); } else { $('wall').innerHTML = own.svg(); place(); }
}
// A window wider than a phone gets a phone-shaped app, or the picture would be cut at the top and the mala would lie over it
function frame() { if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return; const side = isFull() && innerWidth >= 580 && innerWidth > innerHeight * 1.05 && innerHeight < 720; $('app').classList.toggle('side', side); $('app').style.maxWidth = side ? Math.max(580, innerHeight * 1.5) + 'px' : innerWidth < 500 ? '' : Math.min(560, Math.max(360, innerHeight * .52)) + 'px'; }
// Slides the picture up or down so that its own place for the mala (centre y 385 of 860) lies under the real mala.
// Then the parts that must be seen are fitted: data-up="top y" goes between the mantra and the mala, and
// data-dn="x y  x y ..." shrinks towards its first point until its other points (heads) are clear of the beads
let lapK = 1;
function lapSize() { // as large as fits: the crown just under the mantra, 80% of the width at most, less where the picture says so (owner: no small mala, but in balance with the deity, 1 Jan 2027)
  const fit = $('wall').querySelector('[data-fit]'), on = fit && !$('app').classList.contains('side') && $('app').classList.contains('lap') && $('tap').offsetHeight && !$('app').classList.contains('focus'), q = $('tap').style; if (!on) { q.height = q.marginTop = ''; return; }
  const [, y, r, top, , , part = .4] = fit.dataset.lap.split(' ').map(Number), a = $('app').getBoundingClientRect(), text = Math.max(...['mname', 'mtext'].map(i => $(i).getBoundingClientRect().bottom)), low = document.querySelector('main').getBoundingClientRect().bottom - 12 - ($('acts').offsetHeight || $('ear').offsetHeight);
  // crown to beads (head) and the mala share the height, so the deity and the mala stay in balance on every screen
  const A = low - text - 46, R = Math.max(76, Math.min(a.width * part, A / (2.42 + (part < .4 ? (y - r - top) / r : .88)))), head = Math.max(R * .7, Math.min(A - 2.42 * R, (y - r - top) * a.width * part / r)), h = R * 404 / 164;
  lapK = head / (y - r - top); q.height = h.toFixed(1) + 'px'; q.marginTop = Math.max(0, head + R + 2 - h * 172 / 404 - 10).toFixed(1) + 'px';
}
function place() {
  lapSize();
  const v = $('wall').querySelector('svg'), t = $('mala').getScreenCTM(), a = $('app').getBoundingClientRect(); if (!v || !t || $('v-japa').hidden || !$('ear').hidden || !$('tap').offsetHeight || $('app').classList.contains('focus')) return;
  const fit = v.querySelector('[data-fit]'), side = fit && $('app').classList.contains('side'), pic = fit?.querySelector('image');
  const lap = fit && !side && $('app').classList.contains('lap'), L = lap && fit.dataset.lap.split(' ');
  if (fit) { const wide = fit.dataset.pic ||= pic.getAttribute('href') + '|' + pic.getAttribute('height'), f = side ? fit.dataset.side.split(' ')[2] : lap && L[4], [u, h] = f ? ['gods/' + f + '.webp', ((side ? 1500 : +L[5]) + 270) * .4] : wide.split('|'); if (pic.getAttribute('href') !== u) { pic.setAttribute('href', u); pic.setAttribute('height', h); fit.querySelector('[data-over]').style.display = lap && L[4] ? 'none' : ''; } }
  if (side) { // the whole picture on the left, as high as the page
    const W = a.width / 2, H = document.querySelector('main').clientHeight, q = Math.max(W / 400, H / 860), [from, to] = fit.dataset.side.split(' ').map(Number), k = H / q / (to - from);
    v.style.cssText = `position:absolute;left:0;top:0;width:50%;height:${(860 * q).toFixed(1)}px`; fit.setAttribute('transform', `translate(${200 - 200 * k} ${-from * k}) scale(${k})`); v.querySelectorAll('[data-fade]').forEach(g => g.setAttribute('transform', 'translate(0 2000)')); return; }
  const s = Math.max(a.width / 400, a.height / 860), y0 = Math.round(Math.min(0, Math.max(a.height - 860 * s, t.f + t.d * 172 - a.top - 385 * s)));
  v.style.cssText = `position:absolute;left:0;width:100%;height:${(860 * s).toFixed(1)}px;top:${y0}px`;
  if (lap) { // the real mala lies exactly where it lies on the picture
    const [x, y, r] = L.map(Number), e = t.a * 164 / s, k = lapK / s; fit.setAttribute('transform', `translate(${(t.e + t.a * 180 - a.left) / s - x * k} ${(t.f + t.d * 172 - a.top - y0) / s - e - (y - r) * k}) scale(${k})`);
    v.querySelectorAll('[data-fade]').forEach(g => g.setAttribute('transform', `translate(0 ${(t.f + t.d * 172 - a.top - y0) / s + e * .45})`)); return; }
  const Y = y => (y - a.top - y0) / s, off = g => g.parentNode.transform?.baseVal.consolidate()?.matrix.f || 0, cy = Y(t.f + t.d * 172), R = t.a * 168 / s, text = Y(Math.max(...['mname', 'mtext'].map(i => $(i).getBoundingClientRect().bottom)));
  v.querySelectorAll('[data-up]').forEach(g => { const h = 214 - g.dataset.up, k = Math.min(1, a.width / s / 400, Math.max(.4, (cy - R - text) / h)); g.setAttribute('transform', `translate(${200 - 200 * k} ${cy - R + 4 - off(g) - 214 * k}) scale(${k})`); });
  v.querySelectorAll('[data-fit]').forEach(g => { const [top, low] = g.dataset.fit.split(' ').map(Number), y = text + 2, k = Math.min(1.35, Math.max(.6, (cy - R - y + 8) / (low - top))); g.setAttribute('transform', `translate(${200 - 200 * k} ${y - top * k}) scale(${k})`); });
  v.querySelectorAll('[data-fade]').forEach(g => g.setAttribute('transform', `translate(0 ${cy - R - 62})`));
  v.querySelectorAll('[data-dn]').forEach(g => { const [x, y, ...p] = g.dataset.dn.split(' ').map(Number); let k = 1; while (k > .5 && p.some((_, i) => i % 2 === 0 && Math.hypot(x + (p[i] - x) * k - 200, y + (p[i + 1] - y) * k + off(g) - cy) < R + 3)) k -= .04; g.setAttribute('transform', `translate(${x - x * k} ${y - y * k}) scale(${k})`); });
}
frame(); addEventListener('resize', () => { frame(); place(); }); { const o = new ResizeObserver(place); ['tap', 'mname', 'mtext', 'acts'].forEach(i => o.observe($(i))); }
let wfilter = 'all', wall = false; const thumbs = {}, thumb = w => thumbs[w.id] ||= THUMBS[w.id] ? 'data:image/webp;base64,' + THUMBS[w.id] : 'data:image/svg+xml,' + encodeURIComponent(w.svg('t'));
function renderWalls() {
  $('lookb').hidden = !isFull(); $('lookn').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.n === (S.meta.set.look === 'whole' ? 'whole' : 'mala')));
  const card = w => `<button data-w="${w.id}" aria-pressed="${S.meta.set.wall === w.id}"><span class="th"><img alt="" src="${thumb(w)}"><u style="background:${w.disc[0]}"></u></span>${w.name}</button>`;
  $('wf').querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.n === wfilter); b.onclick = () => { wfilter = b.dataset.n; renderWalls(); }; });
  // a short choice first, so the settings under it are easy to reach. The one in use is always there
  let list = WALLS.filter(w => wfilter === 'all' || w.group === wfilter); const few = innerWidth > 380 ? 7 : 5, short = wfilter === 'all' && !wall && list.length > few; $('wmore').hidden = !short;
  if (short) { const i = list.findIndex(w => w.id === S.meta.set.wall); list = i >= few ? [list[i], ...list.slice(0, few - 1)] : list.slice(0, few); }
  $('walls').innerHTML = list.map(card).join('') + `<button data-w="own" aria-pressed="${S.meta.set.wall === 'own'}"><span class="th" style="display:grid;place-items:center">${photo ? '' : '<svg viewBox="0 0 24 24" style="width:34px;height:34px"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2"/></svg>'}</span>My photo</button>`;
  if (photo) { const i = new Image(); i.alt = ''; i.src = photo; $('walls').lastElementChild.firstElementChild.append(i); }
  $('walls').querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.w === 'own') { if (!photo || S.meta.set.wall === 'own') return $('photo').click(); } setMeta(m => m.set.wall = b.dataset.w); applyWall(); renderThemes(); $('lookb').hidden = !isFull(); $('walls').querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); });
}
$('wmore').onclick = () => { wall = true; renderWalls(); };
$('photo').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const u = URL.createObjectURL(f), i = new Image();
  i.onload = () => { const s = Math.min(1, 1600 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * s; c.height = i.height * s; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); photo = c.toDataURL('image/jpeg', .8); URL.revokeObjectURL(u); let ok = true; try { localStorage.setItem('japa.photo', photo); } catch (x) { ok = false; } setMeta(m => m.set.wall = 'own'); applyWall(); renderWalls(); toast(ok ? 'Wallpaper set' : 'Set for now, but too large to remember'); };
  i.onerror = () => toast('That picture couldn\'t be opened. Try a JPG or PNG.'); i.src = u; };

/* ---------- backup ---------- */
const RESTORED = ['region', 'theme', 'beads', 'look', 'homep', 'ui', 'wall', 'sound', 'vib', 'trad', 'mstyle', 'lang', 'dmin', 'dpat', 'ddr', 'dimg', 'dsnd', 'dguide', 'rtime', 'rdays', 'etime', 'nsound', 'hands'], get2 = id => Object.fromEntries(daysOf(id).map(d => [d, get(id, d)]));
const FILE = 'Japa mala backup', DRIVE = 'Google Drive', CAL = 'Google Calendar';
// slim: without the taught chants, for Google Drive through Claude, which takes only short text
const backup = slim => JSON.stringify({ app: 'japa-mala', v: 1, saved: new Date().toISOString(), days: allDays(), meta: S.meta }, null, 1).replace(/\n}$/, () => slim || !Object.keys(prints).length ? '\n}' : ',\n "voice": ' + JSON.stringify(prints) + '\n}');
// taught chants from a backup. Ones already here are kept as they are. Gives back which chant in the backup is which one here
function restoreVoice(b) {
  const ok = p => { try { if (p?.v !== 2 || !(p.mid > 0 && p.mid < 4000)) return false; Voice.listener([p], () => {}); return true; } catch (e) { return false; } }, was = {}; if (!b || typeof b !== 'object') return was;
  for (const k of Object.keys(b).slice(0, 400)) {
    if (k[0] !== '+') { if (!first({ name: k }) && ok(b[k])) { const a = { name: k }, had = voices(a); prints[k] = b[k]; if (had.length && had.length < VMAX) prints['+' + k] = [...had, { main: 1 }]; } continue; }
    if (!Array.isArray(b[k])) continue; const a = { name: k.slice(1) };
    if (!voices(a).length && ok(b[a.name])) prints[a.name] = b[a.name]; const mine = voices(a), fresh = !mine.some(x => !x.main), l = fresh ? [] : mine;
    for (const x of b[k]) {
      if (x?.main) { if (fresh && first(a) && !l.some(y => y.main)) l.push({ main: 1, ...(x.n ? { n: String(x.n).slice(0, 60) } : {}) }); continue; }
      const n = String(x?.n || '').slice(0, 60), id = String(x?.id || newId()).slice(0, 40), h = l.find(y => !y.main && (y.id === id || n && y.n === n)); if (h) { was[id] = h.id; continue; }
      if (l.length < VMAX && ok(x?.p)) l.push({ id, n, p: x.p });
    }
    if (fresh) for (const x of mine) if (!l.some(y => y.main)) l.unshift(x); prints[k] = l;
  }
  savePrints(); return was;
}
const word = q => ({ name: String(q.name).slice(0, 200), ...(typeof q.text === 'string' ? { text: q.text.slice(0, 600) } : {}), ...(typeof q.en === 'string' ? { en: q.en.slice(0, 200) } : {}), ...(typeof q.we === 'string' ? { we: q.we.slice(0, 600) } : {}), ...(SYMBOLS.list[q.sym] ? { sym: q.sym } : {}) });
const clean = q => ({ ...word(q), goal: Math.max(0, +q.goal || 0), sk: q.sk?.days ? { days: +q.sk.days || 0, start: String(q.sk.start).slice(0, 10) } : null, target: q.target === 0 ? 0 : +q.target || 125000, carry: Math.max(0, +q.carry || 0) });
function restore(b) { // never lowers a count: keeps the higher number for each day. Counts follow the mantra's name, because every new install starts with the same id
  if (b?.app !== 'japa-mala' || !b.days || !Array.isArray(b.meta?.mantras) || !b.meta.mantras.length) throw new Error('bad');
  unhold(); chosen = null; const to = {}, used = id => Object.values(get2(id)).some(Boolean); // mantra id in the backup -> id here
  const fresh = !S.meta.mantras.some(m => m.carry || life(m)) && !used('_diya'); // nothing counted here yet: bring back everything, settings too
  setMeta(m => {
    const mine = fresh ? [] : m.mantras, ids = new Set(mine.flatMap(x => [x.id, ...(x.items || []).map(y => y.id)]));
    for (const q of b.meta.mantras) {
      const v = clean(q), set = Array.isArray(q.items) && q.items.length, h = mine.find(x => x.name === v.name && !!x.items === !!set);
      const free = o => { let id = String(o.id).slice(0, 40); if (!id || ids.has(id) || used(id) || id === '_diya') id = newId(); ids.add(id); return to[o.id] = id; }, item = x => ({ id: free(x), ...word(x), n: Math.min(108, Math.max(1, Math.round(+x.n) || 1)), ...(x.gone ? { gone: 1 } : {}) });
      if (h) { h.carry = Math.max(h.carry || 0, v.carry); if (set) for (const x of q.items) { const i = h.items.find(y => y.name === String(x.name).slice(0, 200)); if (i) to[x.id] = i.id; else h.items.push(item(x)); } else to[q.id] = h.id; continue; }
      mine.push({ id: free(q), ...v, ...(set ? { items: q.items.map(item) } : {}) });
    }
    m.mantras = mine;
    if (fresh) { m.cur = mine.some(x => x.id === to[b.meta.cur]) ? to[b.meta.cur] : mine[0].id; const s = b.meta.set || {}; for (const k of RESTORED) if (typeof s[k] === 'string') m.set[k] = s[k].slice(0, 40); if (m.set.wall === 'own') m.set.wall = DEF.set.wall; if ([5, 15, 30, 60].includes(s.quiet)) m.set.quiet = s.quiet; if (s.city && Math.abs(+s.city.lat) <= 66 && Math.abs(+s.city.lon) <= 180) try { P.parts(0, s.city.tz); m.set.city = { name: String(s.city.name).slice(0, 80), lat: +s.city.lat, lon: +s.city.lon, tz: s.city.tz }; } catch (e) {} }
  });
  to._diya = '_diya';
  const was = restoreVoice(b.voice), chant = k => { const m = Object.keys(to).find(x => k.startsWith('v.' + x + '.')), c = m && k.slice(m.length + 3).slice(0, 40); return m && 'v.' + to[m] + '.' + (was[c] || c); };
  for (const k in b.days) { const id = to[k] || (k.startsWith('v.') ? chant(k) : ''); if (!id) continue; for (const d in b.days[k]) { const n = Math.round(+b.days[k][d]); if (/^\d{4}-\d\d-\d\d$/.test(d) && n > get(id, d)) add(id, d, n - get(id, d)); } }
  renderAll();
}
const errText = (e, app) => ({ server_not_connected: `Connect ${app} to Claude first, in Claude's settings under connectors. Then try again.`, needs_reauth: `${app} needs you to sign in again in Claude's connector settings.`, approval_required: `${app} wasn't allowed. Try again and choose Allow.`, blocked_by_policy: `${app} is blocked for this account.` }[e?.code] || (e?.message ? `${app} said: ${String(e.message).slice(0, 140)}` : `${app} can't be reached from here.`));
async function call(app, tool, input) { const m = await window.claude?.use('mcp'); if (!m) throw { code: 'none' }; return m.callTool(app, tool, input); }
const texts = r => { const o = []; if (r?.payload !== undefined) o.push(r.payload); for (const c of r?.content || r?.result?.content || []) if (c?.text) o.push(c.text); return o; };
function find(v, test, depth = 0) { // look through a reply for the first value that passes
  if (depth > 7 || v == null) return; const hit = test(v); if (hit !== undefined) return hit;
  if (typeof v === 'string') { if (/^\s*[{[]/.test(v)) try { return find(JSON.parse(v), test, depth + 1); } catch (e) {} return; }
  if (typeof v === 'object') for (const x of Object.values(v)) { const h = find(x, test, depth + 1); if (h !== undefined) return h; }
}
async function driveBackup(quiet) {
  if (!quiet) $('bmsg').textContent = 'Saving to Google Drive';
  try { await call(DRIVE, 'create_file', { title: `${FILE} ${today()}.json`, textContent: backup(true), contentMimeType: 'application/json', disableConversionToGoogleType: true }); setMeta(m => m.set.lastBackup = Date.now()); renderSettings(); $('bmsg').textContent = ''; }
  catch (e) { $('bmsg').textContent = errText(e, DRIVE) + (quiet ? '' : ' You can save a backup file instead.'); }
}
function autoBackup() { if (NATIVE) return; const n = +S.meta.set.autob; if (n && Date.now() - (S.meta.set.lastBackup || 0) > (n - .15) * 864e5) driveBackup(true); }
$('grest').onclick = async e => {
  e.target.disabled = true; $('bmsg').textContent = 'Looking in Google Drive';
  try {
    const r = await call(DRIVE, 'search_files', { query: `title contains '${FILE}'`, orderBy: 'modifiedTime desc', pageSize: 5, excludeContentSnippets: true });
    const id = find(texts(r), v => typeof v === 'object' && !Array.isArray(v) && typeof v.id === 'string' && String(v.title || v.name || '').startsWith(FILE) ? v.id : undefined);
    if (!id) $('bmsg').textContent = 'No backup found in your Google Drive yet.';
    else {
      const d = await call(DRIVE, 'download_file_content', { fileId: id });
      const b = find(texts(d), v => { if (v && v.app === 'japa-mala') return v; if (typeof v === 'string' && /^[A-Za-z0-9+/_=\s-]{40,}$/.test(v)) try { const x = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(v.replace(/-/g, '+').replace(/_/g, '/').replace(/\s/g, '')), c => c.charCodeAt(0)))); if (x.app === 'japa-mala') return x; } catch (x) {} });
      restore(b); $('bmsg').textContent = 'Restored the latest backup. The higher count was kept for each day.';
    }
  } catch (x) { $('bmsg').textContent = x?.message === 'bad' ? 'That backup couldn\'t be read.' : errText(x, DRIVE); }
  e.target.disabled = false;
};
async function save(name, data, el) { try { const d = await window.claude?.use('downloads'); if (!d) throw 0; await d.save({ filename: name, data }); el.textContent = NATIVE ? 'Copy made: ' + name : 'File ready: ' + name; renderSettings(); } catch (e) { el.textContent = NATIVE ? 'No copy was saved.' : 'The file wasn\'t saved. Try again, or open the app in a browser.'; } }
$('fback').onclick = () => save(`japa-backup-${today()}.json`, backup(), $('bmsg'));
$('frest').onclick = () => $('ffile').click();
const restored = t => { restore(JSON.parse(t)); $('bmsg').textContent = 'Restored. The higher count was kept for each day.'; };
$('ffile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { restored(await f.text()); } catch (x) { $('bmsg').textContent = 'That isn\'t a Japa mala backup file.'; } };
/* one switch. On Android the person picks a place once, such as Google Drive, and the app keeps that one file up to date by itself (see native.js).
   In the web version the switch saves a copy to Google Drive once a day. */
let bkOn = false, bkBusy = false;
const bkIs = () => NATIVE ? bkOn : S.meta.set.autob !== '0';
const bkDone = (ok, at = Date.now()) => { if (ok) { setMeta(m => m.set.lastBackup = at); $('bmsg').textContent = ''; } else $('bmsg').textContent = 'The backup didn\'t save. Turn it off and on again to choose the place.'; renderSettings(); };
$('bksw').onclick = async () => {
  if (bkBusy) return; bkBusy = true; $('bmsg').textContent = '';
  try {
    if (NATIVE) { if (bkOn) { await NATIVE.backup.off(); bkOn = false; } else { const r = await NATIVE.backup.on(); if (r) { bkOn = r.ok; if (!r.ok) bkDone(false); } } }
    else if (bkIs()) setMeta(m => m.set.autob = '0'); else { setMeta(m => m.set.autob = '1'); renderSettings(); await driveBackup(); }
  } catch (e) { $('bmsg').textContent = 'This phone couldn\'t open a place to save. Use Send a copy instead.'; }
  bkBusy = false; renderSettings();
};
const bring = async () => {
  if (!NATIVE) return $('grest').click();
  try { const r = await NATIVE.backup.open(); if (!r) return; restored(r.text); bkOn = await NATIVE.backup.link(r.uri); closeSheet(); renderSettings(); toast('Restored'); } catch (e) { $('bmsg').textContent = 'That isn\'t a Japa mala backup file.'; toast('That isn\'t a Japa mala backup file.'); }
};
$('bkres').onclick = bring;

/* ---------- reminders ---------- */
const tzHere = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const firstDay = t => { const n = new Date(), hm = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'); let d = t > hm ? today() : P.addDays(today(), 1); while (!planned(d)) d = P.addDays(d, 1); return d; };
// the next time a reminder will ring, and why it isn't today. Same rules as setDays in native.js
const at12 = t => { const [h, m] = t.split(':').map(Number); return clock(new Date(2026, 0, 1, h, m), tzHere()); };
function nextRing(t, eve) {
  const now = new Date(), [h, mi] = t.split(':').map(Number), off = k => { const [y, m, d] = k.split('-').map(Number); return !planned(k) ? 'Today has no tick.' : new Date(y, m - 1, d, h, mi) <= now ? 'That time has already passed today.' : eve && k === today() && doneToday() ? 'Today\'s sankalp is already complete.' : ''; };
  let k = today(); const why = off(k); while (off(k)) k = P.addDays(k, 1); return { k, why, text: 'Next reminder: ' + (k === today() ? 'today' : k === P.addDays(today(), 1) ? 'tomorrow' : WD[wday(k)] + ' ' + dshort(k)) + ', ' + at12(t) };
}
// under each switch: on or off, when it rings next, and in amber what stands in the way
let guarded = null;
const HELD = 'The phone stops this app in the background, so reminders may not come.';
// Oppo, realme and OnePlus can start a new app with their own "Set as silent" switch on, and Android does not tell. Said until the person has heard a test
const SILENT = 'This phone can keep a new app silent. Tap Fix and turn off "Set as silent".', heard = () => { try { return localStorage.getItem('japa.heard') === '1'; } catch (e) { return false; } }, hear = v => { try { localStorage.setItem('japa.heard', v); } catch (e) {} };
function askSilent() {
  hear('0'); sheet('<h2>One more step</h2><p class="msg">This phone can keep a new app silent, so a reminder comes without sound.</p><p class="msg">Tap the button, turn off "Set as silent" for Japa Mala, then come back here.</p><div class="row"><button class="b p" id="xsi">Open notification settings</button></div>');
  $('xsi').onclick = () => { closeSheet(); openFix('notify'); };
}
const LATE = 'Alarms are not allowed, so it can come up to an hour late.';
let alarmAsked = false; // once per opening when a time is changed, always when a switch is turned on
function askAlarm(quiet) {
  if (quiet && alarmAsked) return; alarmAsked = true; $('toast').hidden = true;
  sheet('<h2>One more step</h2><p class="msg">Your phone does not let this app set alarms yet, so a reminder can come up to an hour late.</p><p class="msg">Tap the button, turn on "Alarms &amp; reminders" for Japa Mala, then come back here.</p><div class="row"><button class="b p" id="xal">Allow alarms</button></div>');
  $('xal').onclick = () => { closeSheet(); openFix('alarm'); };
}
function renderNext() {
  if (!NATIVE) return; const o = S.meta.set, sp = (c, t) => `<span class="${c}">${t}</span> `, no = guarded && !guarded.notify ? sp('warn', 'Notifications are off for this app.') : '', late = guarded && guarded.notify && guarded.held ? sp('warn', HELD) : guarded && guarded.notify && !guarded.alarm ? sp('warn', LATE) : '';
  const say = (id, on, f) => { const e = $(id), h = !on ? 'Off' : sp('on', 'On.') + (no || f()); if (e && e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } }, ring = (t, eve) => () => { const n = nextRing(t, eve); return (n.why ? sp('warn', n.why) : '') + sp('to', n.text) + (eve && o.nDaily ? "" : late); };
  say('nday', o.nDaily, ring(o.rtime || '06:00')); say('neve', o.nEve, () => (o.nDaily && (o.etime || '20:00') <= (o.rtime || '06:00') ? sp('warn', 'This is not later than the daily reminder.') : '') + ring(o.etime || '20:00', true)()); $('again').hidden = !o.nDaily && !o.nEve; for (const i of ['rdayb', 'rdl', 'rdays']) $(i).hidden = !o.nDaily && !o.nEve; $('rring').hidden = $('rsnd').hidden = !o.nDaily && !o.nEve && !o.nEk && !o.nFe; $('agt').hidden = !o.nEve; say('nek', o.nEk, () => 'At about 8 pm the evening before each Ekadashi.'); say('nfe', o.nFe, () => 'At about 6 pm the evening before each festival.');
}
// said after a change to a time or a day, because there is no Save button
function savedNote(id) {
  const o = S.meta.set, eve = id === 'etime', on = eve ? o.nEve : o.nDaily || (id === 'days' && o.nEve), t = (eve || !o.nDaily && id === 'days' ? o.etime || '20:00' : o.rtime || '06:00'), [h, mi] = t.split(':').map(Number), n = new Date();
  toast(!on ? 'Saved, but this reminder is off. Turn on its switch.' : id !== 'days' && planned(today()) && !(eve && doneToday()) && h === n.getHours() && mi === n.getMinutes() ? 'Saved. It rings now.' : 'Saved. ' + nextRing(t, eve).text);
}
// what on this phone could keep a reminder quiet, each with a button to the right setting
// what really happened: when the newest reminder still on the phone's screen came, and how late it was
const SOUNDED = { played: 'The sound was played.', quiet: 'The phone was on silent, vibrate or Do Not Disturb, so there was no sound.', zero: 'The alarm volume was zero, so there was no sound.', failed: 'The sound could not be played.', off: 'Notifications were off.' }, FROM = { speaker: 'It came from the phone\'s speaker.', bt: 'It went to a Bluetooth device.' };
// how: what became of the sound, then where it came from, then a note for us: 1 or 2 if Android did not take it as an alarm (Conch.java)
const sounded = h => { const [a, b = ''] = (h || '').split(':'), [w, x] = b.split('-'); return `<span>${SOUNDED[a] || ''}</span>` + (a === 'played' && FROM[w] ? ` <span>${FROM[w]}</span>` : '') + (x ? ` <span data-notr>(${x})</span>` : ''); };
function lastCame(l, rang, nums) {
  const o = S.meta.set, kept = [1, 2, 3].filter(i => rang?.[i]).map(i => ({ id: i * 1000, ...rang[i] })), n = [...kept, ...(kept.length ? [] : l || [])].filter(x => x.id >= 1000 && x.id <= 3000).sort((a, b) => b.at - a.at)[0]; let r = null; try { r = JSON.parse(localStorage.getItem('japa.last')); } catch (e) {}
  if (n && (n.at !== r?.at || n.how !== r?.how)) {
    const d = new Date(n.at), t = (n.id < 2000 ? o.rtime || '06:00' : o.etime || '20:00').split(':').map(Number), due = n.id === 3000 ? +localStorage.getItem('japa.testat') : new Date(d.getFullYear(), d.getMonth(), d.getDate(), t[0], t[1]).getTime(), gap = n.at - due, late = gap > -5000 ? Math.max(0, Math.floor(gap / 6e4)) : -1;
    r = { at: n.at, how: n.how, late: due && late >= 0 && late < 180 ? late : -1 }; try { localStorage.setItem('japa.last', JSON.stringify(r)); } catch (e) {}
  }
  const say = !r ? '' : 'Last reminder came: ' + (dkey(new Date(r.at)) === today() ? 'today' : dshort(dkey(new Date(r.at)))) + ', ' + clock(new Date(r.at)) + (r.late < 0 ? '' : r.late < 1 ? ', on time' : ', ' + r.late + (r.late === 1 ? ' minute late' : ' minutes late')); $('rlast').innerHTML = say && `<span>${say}</span> ${sounded(r.how)}${nums ? ` <span data-notr style="opacity:.6">${esc(nums)}</span>` : ''}`;
}
async function renderGuard() {
  if (!NATIVE || !$('rchk')) return; let g; try { g = await NATIVE.guard(); } catch (e) { return; } guarded = g; renderNext(); lastCame(g.came, g.rang, g.numbers);
  const seen = localStorage.getItem('japa.batt'), l = [
    !g.notify && ['notify', 'Notifications are off for this app.'], ...[0, 1].map(e => [e, NATIVE.missing(!!e, g.rang)]).filter(x => x[1] && Date.now() - x[1] > 6e4).map(x => ['app', `Today's ${clock(new Date(x[1]))} reminder has not come. The phone is holding it back. Tap Fix, open Battery usage, then allow background activity and auto launch.`]), g.notify && !g.channel && ['channel', 'The reminder notification is off or silent.'], g.notify && g.channel && g.oppo && !g.own && (g.muted || !heard()) && ['notify', SILENT], g.held && ['app', HELD + ' Tap Fix, open the battery page, then allow background use.'], !g.alarm && ['alarm', LATE],
    g.quiet && ['sound', 'The phone is on silent or vibrate, or its notification volume is zero, so reminders come without sound.'], g.dnd && ['sound', 'Do Not Disturb is on.'], g.bt && ['sound', 'A Bluetooth device is connected, so the sound may play there and not on the phone.'], g.strict && !g.free && !g.held && !seen && !NATIVE.missing(false, g.rang) && ['app', 'This phone may stop reminders to save battery. Tap Fix, open Battery usage, then allow background activity. Allow auto launch too, if you see it.'] ].filter(Boolean);
  const h = (l.length && g.notify && g.alarm ? '<p class="sm" style="margin-bottom:8px"><span class="good2">✓</span> <span>Notifications and alarms at the exact time are allowed.</span></p>' : '') + l.map(x => `<div class="chk"><span>${x[1]}</span><button class="b" data-fix="${x[0]}">Fix</button></div>`).join('') || '<p class="sm dim msg">Notifications, sound and alarms are allowed on this phone.</p>'; if ($('rchk').dataset.h !== h) { $('rchk').dataset.h = h; $('rchk').innerHTML = h; } renderRows();
}
const openFix = w => { if (w === 'app') try { localStorage.setItem('japa.batt', '1'); } catch (e) {} return NATIVE?.fix(w).catch(() => {}); };
$('rchk').onclick = e => { const b = e.target.closest('[data-fix]'); if (b) openFix(b.dataset.fix); }; $('rbat').onclick = () => openFix('app');
$('rplay').onclick = async () => {
  if (!NATIVE) return; let r; try { r = await NATIVE.play(); } catch (e) { r = {}; } $('rtm').textContent = S.meta.set.nsound === 'none' ? 'You chose no sound, so reminders only vibrate.' : !r.sound ? 'The reminder has no sound on this phone. Check it in the list below.' : r.quiet ? 'The phone is on silent or vibrate, so you hear nothing. Turn the ringer on.' : !r.volume ? (r.own ? 'The alarm volume is zero. Press a volume key and turn it up.' : 'The notification volume is zero. Press a volume key and turn it up.') : r.own ? `Played at alarm volume ${r.volume} of ${r.max}. If it was too soft, turn that volume up.` : `Played at notification volume ${r.volume} of ${r.max}. If it was too soft, turn that volume up.`; renderGuard();
};
$('rtest').onclick = e => { $('rhear').hidden = true; NATIVE?.test(API, e.currentTarget); };
$('rhy').onclick = () => { hear('1'); $('rhear').hidden = true; $('rtm').textContent = 'Good. Your reminders will sound like that.'; renderGuard(); };
$('rhn').onclick = () => { hear('0'); $('rhear').hidden = true; if (guarded?.oppo) { $('rtm').textContent = SILENT; askSilent(); } else $('rtm').textContent = 'Check the sound in the list below. If nothing is listed there, turn up the notification volume and send the test again.'; renderGuard(); };
const rrule = () => rdays() === '1111111' ? 'FREQ=DAILY' : 'FREQ=WEEKLY;BYDAY=' + ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'].filter((_, i) => rdays()[i] === '1').join(',');
const CALTXT = ['Ready to connect to the divine?', 'Spend a few moments in bliss.'];
const plus15 = (d, t) => new Date(Date.parse(d + 'T' + t + ':00Z') + 9e5).toISOString().slice(0, 19);
$('rday').onclick = async e => {
  if (NATIVE) return NATIVE.daily(API, e.currentTarget);
  const t = S.meta.set.rtime || '06:00', d = firstDay(t), key = t + (rdays() === '1111111' ? '' : ', ' + daysText()), old = S.meta.set.reminded.daily; if (old === key) { $('rmsg').textContent = 'The daily reminder at this time is already in your calendar.'; return; }
  e.target.disabled = true; $('rmsg').textContent = 'Adding to Google Calendar';
  try { await call(CAL, 'create_event', { summary: T(CALTXT[0]), description: T(CALTXT[1]) + ' ' + nameOf(cur()), startTime: d + 'T' + t + ':00', endTime: plus15(d, t), timeZone: tzHere(), recurrenceData: ['RRULE:' + rrule()], availability: 'AVAILABILITY_FREE', overrideReminders: [{ method: 'popup', minutes: 0 }] }); setMeta(m => m.set.reminded.daily = key); $('rmsg').textContent = `Added ${daysText()} at ${t}.` + (old ? ` Delete the old ${old} one in Google Calendar.` : ''); }
  catch (x) { $('rmsg').textContent = errText(x, CAL) + ' The calendar file works without it.'; }
  e.target.disabled = false;
};
$('rek').onclick = async e => {
  if (NATIVE) return NATIVE.ekadashi(API, e.currentTarget);
  const l = upcoming('ekadashi').slice(0, 6).filter(v => !S.meta.set.reminded[vdate(v)]); if (!l.length) { $('rmsg').textContent = 'The next 6 Ekadashis are already in your calendar.'; return; }
  e.target.disabled = true; let n = 0;
  try { for (const v of l) { $('rmsg').textContent = `Adding ${n + 1} of ${l.length}`; const k = vdate(v); await call(CAL, 'create_event', { summary: T(v.name) + ' ' + T('vrat'), description: T('Break the fast: ' + parTxt(v)) + ' (' + city().name + ')', startTime: k + 'T00:00:00', endTime: P.addDays(k, 1) + 'T00:00:00', allDay: true, availability: 'AVAILABILITY_FREE', overrideReminders: [{ method: 'popup', minutes: 240 }] }); n++; setMeta(m => m.set.reminded[k] = 1); } $('rmsg').textContent = `Added ${n}. You'll be reminded at 8 pm the evening before each one.`; }
  catch (x) { $('rmsg').textContent = (n ? `Added ${n}, then stopped. ` : '') + errText(x, CAL); }
  e.target.disabled = false;
};
$('rics').onclick = () => {
  const T8 = s => s.replace(/[-:]/g, ''), st = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), t = S.meta.set.rtime || '06:00', d = firstDay(t), x = s => s.replace(/[\\;,]/g, c => '\\' + c), al = tr => `BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:Reminder\r\nTRIGGER:${tr}\r\nEND:VALARM\r\n`;
  let o = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Japa mala//EN\r\nBEGIN:VEVENT\r\nUID:japa-daily-${T8(t)}@japa\r\nDTSTAMP:${st}\r\nDTSTART:${T8(d + 'T' + t + ':00')}\r\nDURATION:PT15M\r\nRRULE:${rrule()}\r\nSUMMARY:${T(CALTXT[0])}\r\nDESCRIPTION:${x(T(CALTXT[1]) + ' ' + nameOf(cur()))}\r\n${al('PT0M')}END:VEVENT\r\n`;
  for (const v of upcoming('ekadashi')) { const k = vdate(v); o += `BEGIN:VEVENT\r\nUID:ek-${k}@japa\r\nDTSTAMP:${st}\r\nDTSTART;VALUE=DATE:${T8(k)}\r\nDTEND;VALUE=DATE:${T8(P.addDays(k, 1))}\r\nSUMMARY:${T(v.name)} ${T('vrat')}\r\nDESCRIPTION:${x(T('Break the fast: ' + parTxt(v)))}\r\n${al('-PT4H')}END:VEVENT\r\n`; }
  for (const v of upcoming('fest')) o += `BEGIN:VEVENT\r\nUID:fest-${v.id}-${v.date}@japa\r\nDTSTAMP:${st}\r\nDTSTART;VALUE=DATE:${T8(v.date)}\r\nDTEND;VALUE=DATE:${T8(P.addDays(v.date, 1))}\r\nSUMMARY:${T(v.name)}\r\n${al('-PT4H')}END:VEVENT\r\n`;
  save('japa-reminders.ics', o + 'END:VCALENDAR\r\n', $('rmsg'));
};

for (const e of document.querySelectorAll('[data-conch]')) e.hidden = !CONCH;
$('hconch').onclick = async e => {
  const b = e.currentTarget; b.disabled = true;
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); await ac.resume(); const a = await ac.decodeAudioData(Uint8Array.from(atob(S.meta.set.nsound === 'bell' ? BELL : CONCH), c => c.charCodeAt(0)).buffer), o = ac.createBufferSource(); o.buffer = a; o.connect(ac.destination); o.onended = () => { b.disabled = false; }; o.start(); $('rmsg').textContent = ''; }
  catch (x) { b.disabled = false; $('rmsg').textContent = 'The conch couldn\'t play here. Check that sound is on.'; }
};
$('rfe').onclick = e => NATIVE?.festivals(API, e.currentTarget);
if ($('wadd')) $('wadd').onclick = async () => { let ok = false; try { ok = await NATIVE?.addWidget(); } catch (e) {} $('wmsg').textContent = ok ? '' : 'Hold an empty spot on your Home screen, tap Widgets and choose Japa Mala.'; };
// the address people write to. Leave it empty and the button stays hidden
const FEEDBACK = 'japamala108.app@gmail.com', VERSION = '1.2';
$('fbk').hidden = !FEEDBACK; $('fbk').onclick = async () => { let i = {}; try { i = await NATIVE?.info() || {}; } catch (e) {} location.href = 'mailto:' + FEEDBACK + '?subject=' + encodeURIComponent('Japa Mala feedback') + '&body=' + encodeURIComponent('\n\n\nApp ' + (i.version || VERSION + ' web') + (i.phone ? ', ' + i.phone + ', Android ' + i.android : '')); };
$('reve').onclick = e => NATIVE?.evening(API, e.currentTarget);
$('rdays').innerHTML = WD.map((n, i) => `<button data-i="${i}">${n}</button>`).join('');
$('rdays').onclick = e => { const b = e.target.closest('button'); if (!b) return; const r = [...rdays()], i = +b.dataset.i; r[i] = r[i] === '1' ? '0' : '1'; if (!r.includes('1')) { toast('Keep at least one day.'); return; } setMeta(m => m.set.rdays = r.join('')); $('rmsg').textContent = NATIVE || !S.meta.set.reminded.daily ? '' : 'Press Add daily reminder to put the new days in your calendar.'; renderSettings(); if (NATIVE) { NATIVE.timeSet('days'); savedNote('days'); } };

/* ---------- counting by voice ----------
   Voice prints are kept in this device's own storage under the mantra's words. They go into the person's own backup file, and nowhere else. */
const VKEY = 'japa.voice', TEACH = 4; let prints = {}; try { prints = JSON.parse(localStorage.getItem(VKEY)) || {}; } catch (e) {}
const named = () => { for (const k in prints) if (k[0] === '+' && Array.isArray(prints[k])) for (const x of prints[k]) if (x && !x.main && !x.id) x.id = newId(); }; named();
/* One mantra can have several taught chants that all count for it, such as a guru mantra and six others under one banner. prints['+' + name] is their
   order: { main: 1 } is the first lesson, which stays in prints[name] as before, and the others are { id, n: name, p: voice print } */
const first = a => prints[a.name]?.v === 2 && prints[a.name], voices = a => { const l = (Array.isArray(prints['+' + a.name]) ? prints['+' + a.name] : []).filter(x => x.main ? first(a) : x.p?.v === 2); return first(a) && !l.some(x => x.main) ? [{ main: 1 }, ...l] : l; },
  printsOf = a => voices(a).map(x => x.main ? first(a) : x.p), VMAX = 12, savePrints = () => { const t = JSON.stringify(prints); NATIVE?.voices?.set(t); NATIVE?.changed?.(); try { localStorage.setItem(VKEY, t); return true; } catch (e) { return false; } }, setVoices = (a, l) => { prints['+' + a.name] = l; return savePrints(); };
const taught = a => printsOf(a).length > 0, // lessons from before v 2 were heard through the phone's noise filter
  lists = m => m.items ? live(m) : [m];
let mic = null, ear = null; // mic: the open microphone. ear: what is being counted
const micErr = e => e?.name === 'NotFoundError' ? 'No microphone was found.' : NATIVE ? 'The microphone is off for this app. Allow it in your phone\'s settings, then try again.' : 'The microphone isn\'t available here. Open this page in Chrome and allow the microphone, or use the Android app.';
async function openMic(onSound, keep) {
  closeMic(); const me = mic = { onSound };
  try {
    if (NATIVE?.mic) { me.own = true; me.stay = await NATIVE.mic.on({ sound: x => { if (mic === me) me.onSound(x); }, quiet: on => { if (mic === me && ear) earBar.say = on ? 'Another app is using the microphone' : 'Listening. Chant aloud'; }, end: why => { if (mic === me) { stopEar(why === 'stop' ? 'Voice counting is off' : 'The microphone was taken by another app.'); } } }, keep); if (mic !== me) { if (!mic) NATIVE.mic.off(); return false; } return true; }
    if (!navigator.mediaDevices?.getUserMedia) throw { name: 'NotAllowedError' };
    const st = me.st = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: false, echoCancellation: false, autoGainControl: false } }); if (mic !== me) { st.getTracks().forEach(t => t.stop()); return false; }
    const c = me.c = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: Voice.RATE }), src = c.createMediaStreamSource(st); await c.resume();
    try { await c.audioWorklet.addModule('mic.js'); me.n = new AudioWorkletNode(c, 'mic', { numberOfOutputs: 0 }); me.n.port.onmessage = e => { if (mic === me) me.onSound(e.data); }; src.connect(me.n); }
    catch (e) { me.n = c.createScriptProcessor(1024, 1, 1); me.n.onaudioprocess = q => { if (mic === me) me.onSound(q.inputBuffer.getChannelData(0).slice()); }; src.connect(me.n); me.n.connect(c.destination); }
    st.getTracks()[0].onended = () => { if (mic === me) stopEar('The microphone was taken by another app.'); }; return true;
  } catch (e) { if (mic === me) closeMic(); throw e; }
}
function closeMic() { const m = mic; mic = null; if (!m) return; if (m.own) return NATIVE.mic.off(); m.st?.getTracks().forEach(t => t.stop()); try { m.c?.close(); } catch (e) {} }
const lvl = db => Math.max(0, Math.min(1, (db + 62) / 45));

/* Two pages, as the owner asked (2 Jan 2027, "I found it complicated"): Voice on the mala page only shows the person's own list and starts.
   Teaching, moving and deleting is in Settings, My voice, for one mantra with its chants and for a set with its mantras alike. */
// hands free: three bells when the whole round is done. Not called driving: a public app must not seem to invite phone use at the wheel (owner asked for a safety note)
const handsFree = () => S.meta.set.hands === '1', bells = (before, after) => handsFree() && after > before ? 3 : 1;
const bellOff = () => hasBell() ? '' : '<p class="sm msg">The bell at 108 is off. Turn it on in Settings, under Sound.</p>', howMany = m => m.items ? live(m).filter(taught).length : voices(m).length;
function voiceSheet() {
  stopEar(); unhold(); const m = cur(), l = m.items ? live(m) : voices(m), n = howMany(m), name = (x, i) => m.items ? nameOf(x) : nameV(m, x, i);
  sheet(`<h2>Count by voice</h2><p class="sm dim">${!n ? 'Teach the app your voice once. Then it counts for you while you chant.' : n > 1 ? 'Press Start, put the phone down and chant 108 of the first one. A bell tells you when to go on to the next. If you chant them in another order, the count follows you.' : 'Press Start, put the phone down and chant. A bell tells you when 108 is done.'}</p>${n ? bellOff() : ''}
  <button class="teach" id="${n ? 'vl-go' : 'vp-t'}" style="min-height:72px">${n ? 'Start' : 'Teach your voice'}</button>
  ${n ? `<p class="msg" style="font-weight:600">How are you chanting?</p><div class="seg" id="vp-h"><button data-h="" aria-pressed="${!handsFree()}">Sitting quietly</button><button data-h="1" aria-pressed="${handsFree()}">Hands free</button></div>${handsFree() ? `<p class="sm msg">${howMany(m) > 1 ? 'Three bells tell you that every mantra has had its mala.' : 'A bell tells you when 108 is done.'} <span>${NATIVE?.mic?.bg ? 'You can open another app, and the count goes on.' : 'Leave this app on the screen.'}</span></p><p class="safe">If you are in a vehicle, press Start before you set off. Keep your eyes on the road, don't touch the phone, follow your local law, and stop if chanting takes your attention away.</p>` : ''}` : ''}
  <div id="vp-l" style="margin-top:12px">${(l.length ? l : [m]).map((x, i) => `<div class="opt" style="display:block;padding:10px 0"><span class="hi" data-notr>${l.length > 1 ? i + 1 + '. ' : ''}${esc(l.length ? name(x, i) : nameOf(m))}</span><p class="sm dim">${m.items || !l.length ? taught(x) ? `<span>Ready</span><span> · </span><span>${x.n > 1 ? rounds(x) + ' of ' + ml(x.n) + ' today' : 'Today: ' + ml(rounds(x))}</span>` : 'Not taught yet' : tallyText(m, x)}</p></div>`).join('')}</div>
  ${n ? '<button class="b" id="vp-s" style="width:100%;margin-top:10px">Teach, move or delete</button>' : ''}
  <p class="sm dim msg">The bell plays where your music plays. Loud music, talking or open windows can add or miss counts.</p>`);
  if (n) { $('vl-go').onclick = () => { closeSheet(); listen(); }; $('vp-s').onclick = () => voiceSetup(); $('vp-h').onclick = e => { const b = e.target.closest('button'); if (!b) return; setMeta(x => { x.set.hands = b.dataset.h; }); const top = $('sbox').scrollTop; voiceSheet(); $('sbox').scrollTop = top; }; } else $('vp-t').onclick = () => m.items ? voiceSetup() : teach(m);
}
function voiceSetup(msg) {
  stopEar(); unhold(); const m = cur(), set = !!m.items, l = set ? live(m) : voices(m), n = howMany(m), full = n >= VMAX, next = set && !full && l.find(x => !taught(x)), arm = {}, save = () => setVoices(m, l);
  const again = (ok, t = '') => { const top = $('sbox').scrollTop; voiceSetup(ok ? t : 'Ready for now, but this device had no room to remember it.'); $('sbox').scrollTop = top; };
  const btn = (i, has) => `<div>${l.length > 1 ? `<button data-a="up" data-i="${i}" aria-label="Move up" ${i ? '' : 'disabled'}>↑</button><button data-a="dn" data-i="${i}" aria-label="Move down" ${i < l.length - 1 ? '' : 'disabled'}>↓</button>` : ''}<button data-a="t" data-i="${i}" class="wide" ${has || !full ? '' : 'disabled'}>${has ? 'Teach again' : 'Teach'}</button>${has ? `<button data-a="x" data-i="${i}" class="wide">Delete</button>` : ''}</div>`;
  sheet(`<h2>My voice</h2><p class="hi" data-notr style="font-size:20px;margin-top:6px">${esc(set ? m.name : nameOf(m))}</p>
  <p class="safe"><b>Your voice is yours.</b> <span>It is never recorded and never sent to anyone. The app keeps only a pattern of each chant, on this phone and in your own backup.</span></p>
  <p class="msg" role="status" id="vl-m">${msg || ''}</p><p class="msg" style="font-weight:600">${set ? `${n} of ${l.length} mantras taught` : n === 1 ? '1 chant taught' : n + ' chants taught'}</p><p class="sm dim">You can teach up to ${VMAX}.</p>
  ${next ? `<button class="teach" id="vs-n" style="min-height:72px"><span>${n ? 'Teach the next one' : 'Teach the first one'}</span><br><span class="hi" data-notr style="font-size:17px;font-weight:500">${esc(nameOf(next))}</span></button>` : n ? '' : '<button class="teach" id="vs-n" style="min-height:72px">Teach your voice</button>'}
  <div id="vl-l">${l.map((x, i) => set ? `<div class="it"><span class="hi" data-notr>${i + 1}. ${esc(nameOf(x))}</span><p class="sm dim">${taught(x) ? 'Ready' : 'Not taught yet'}</p>${btn(i, taught(x))}</div>` : `<div class="it"><input class="in hi" data-n="${i}" maxlength="60" aria-label="Name of this chant" placeholder="${esc(x.main ? nameOf(m) : T('Chant') + ' ' + (i + 1))}" value="${esc(x.n || (x.main ? nameOf(m) : ''))}">${btn(i, 1)}</div>`).join('')}</div>
  ${set ? '<button class="b" id="vl-e" style="width:100%;margin-top:10px">Add or remove mantras</button>' : n && !full ? '<button class="b" id="vl-add" style="width:100%;margin-top:10px">Teach another chant</button><p class="sm dim msg">Do you chant one mantra after another, such as a guru mantra first? Teach each one here. Each gets its own mala count, and all of them add to this mantra.</p>' : ''}
  ${n ? `<button class="${next ? 'b' : 'teach'}" id="vl-go" style="width:100%;margin-top:10px">Start chanting</button>` : ''}
  <label class="fld"><span>Stop listening when it has been quiet for</span><select class="in" id="vl-q">${[5, 15, 30, 60].map(x => `<option value="${x}" ${x === quietMin() ? 'selected' : ''}>${x} minutes</option>`).join('')}</select></label>`);
  if ($('vs-n')) $('vs-n').onclick = () => teach(next || m); if ($('vl-go')) $('vl-go').onclick = () => { closeSheet(); listen(); }; if ($('vl-add')) $('vl-add').onclick = () => teach(m, { add: 1 }); if ($('vl-e')) $('vl-e').onclick = () => editSet(m);
  $('vl-q').onchange = e => setMeta(x => { x.set.quiet = +e.target.value; });
  $('vl-l').onchange = e => { const i = e.target.dataset.n; if (i !== undefined) { const v = e.target.value.trim(); l[i].n = l[i].main && v === nameOf(m) ? '' : v; save(); } };
  $('vl-l').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, a = b.dataset.a, x = l[i]; if (a === 't') return teach(set ? x : m, set || x.main ? { main: 1 } : { i });
    if (a === 'x' && arm.i !== i) { arm.i = i; $('vl-l').querySelectorAll('[data-a=x]').forEach(q => q.textContent = q === b ? 'Tap again to delete' : 'Delete'); return; }
    if (a === 'x') { if (set) { delete prints[x.name]; return again(setVoices(x, []), 'Deleted. Your count stays.'); } l.splice(i, 1); if (x.main) delete prints[m.name]; return again(save(), 'Deleted. Your count stays.'); }
    const j = i + (a === 'up' ? -1 : 1), y = l[j]; if (set) { setMeta(d => { const q = d.mantras.find(z => z.id === m.id).items, f = z => q.findIndex(w => w.id === z.id), u = f(x), v = f(y);[q[u], q[v]] = [q[v], q[u]]; }); renderAll(); return again(true); }
    [l[i], l[j]] = [y, x]; again(save());
  };
}
const nameV = (a, x, i) => x.n || (x.main ? nameOf(a) : T('Chant') + ' ' + (i + 1)), malaPos = n => n && n % BEADS === 0 ? BEADS : n % BEADS;
const tallyText = (m, x) => { const v = vid(m, x), t = get(v, today()), all = Math.floor(daysOf(v).reduce((a, d) => a + get(v, d), 0) / BEADS); return `<span>Today: ${ml(Math.floor(t / BEADS))}</span>${t % BEADS ? ` <span>and ${t % BEADS} chants</span>` : ''}<span> · </span><span>${ml(all)} in all</span>`; };
/* Several chants, one mala each, in the person's own order. Voice.follow works out which one they are on. The bell rings when that chant has its 108,
   and then the next in the order that has the fewest malas today is expected. */
function tally(w, fix) {
  const e = ear, f = e.f, t = today(), a = { id: e.a }, id = i => vid(a, e.vs[i]), full = i => Math.floor(get(id(i), t) / BEADS), was = f.at; let k = fix ? f.fix(w) : w >= 0 ? f.hit(w) : 0, rang = false;
  if (f.at !== was) { k = Math.min(k, get(id(was), t)); if (k) { const b = full(f.at); add(id(was), t, -k); add(id(f.at), t, k); rang = full(f.at) > b; } }
  const b = full(f.at); if (!fix) add(id(f.at), t, 1); rang ||= full(f.at) > b; e.rang = rang ? f.at : -1; if (rang) f.go(nextV(e, f.at)); e.l.want = f.at; e.say(); return rang;
}
const nextV = (e, at) => { const n = e.vs.length, r = e.vs.map(x => Math.floor(get(vid({ id: e.a }, x), today()) / BEADS)), lo = Math.min(...r); for (let j = 1; j <= n; j++) if (r[(at + j) % n] === lo) return (at + j) % n; return at; };
// where to begin: the chant left part way through today, or the next one due
const startV = e => { const p = e.vs.findIndex(x => get(vid({ id: e.a }, x), today()) % BEADS); return p >= 0 ? p : nextV(e, -1); };
const quietMin = () => [5, 15, 30, 60].includes(S.meta.set.quiet) ? S.meta.set.quiet : 5;
// in a list, voice goes only through the mantras it has been taught, unless the person picks another
function voiceTurn(m) { if (!m.items || chosen?.d === today() && live(m).some(x => x.id === chosen.id) || taught(turn(m))) return; const x = turn(m, live(m).filter(taught)); if (x) chosen = { d: today(), id: x.id }; }
/* A set with two or more taught mantras: all of them are listened for, so it knows which one is chanted. Voice.follow keeps the one they are on until another
   clearly keeps coming, then that mantra gets its chants back and becomes the one they are on. The same mantra can sit in a set twice, so this goes by its words */
function setEar(m) {
  if (!m.items) return null; const U = [...new Set(live(m).filter(taught).map(x => x.name))]; if (U.length < 2) return null;
  const P = [], own = []; U.forEach((n, i) => printsOf({ name: n }).forEach(p => { P.push(p); own.push(i); })); return { U, P, own, f: Voice.follow(-1), last: U.map((n, i) => own.indexOf(i)) };
}
// whole rounds done today: how often every taught one has had its mala
const roundsSet = m => Math.min(...live(m).filter(taught).map(laps)), roundsV = e => Math.min(...e.vs.map(x => Math.floor(get(vid({ id: e.a }, x), today()) / BEADS)));
const laps = x => Math.floor(rounds(x) / x.n);
// after a mala: the same one again if it has more malas to do, else the next taught one in the order with the fewest done
function nextItem(m, a) { if (rounds(a) % a.n) return a; const l = live(m), i = l.findIndex(x => x.id === a.id), r = [...l.slice(i + 1), ...l.slice(0, i + 1)].filter(taught), lo = Math.min(...r.map(laps)); return r.find(x => laps(x) === lo) || a; }
function heardSet(w, fix) { // fix: the chant just counted was this one after all
  unhold(); const e = ear.set, m = cur(), a = act(m), t = today(), u = e.own[w], at = e.U.indexOf(a.name); e.last[u] = w; if (e.f.at !== at) e.f.go(at); let k = fix ? e.f.fix(u) : e.f.hit(u), jump = false;
  if (e.f.at !== at) { // they have moved on
    const l = live(m).filter(x => x.name === e.U[u]), b = l.find(x => laps(x) === Math.min(...l.map(laps))), was = rounds(b); k = Math.min(k, get(a.id, t));
    if (k) { add(a.id, t, -k); add(b.id, t, k); for (let i = trail.length - 1, n = k; i >= 0 && n; i--) if (trail[i] === a.id) { trail[i] = b.id; n--; } } jump = rounds(b) > was; chosen = { d: t, id: b.id }; renderName();
  }
  if (fix) renderCount(); else count(true); if (jump) { sound(true); buzz([90, 60, 160]); }
}
// the person taps once to begin, then after each chant, so the app knows where each one ends
function teach(a, o = {}) { // o.add: one more chant for this mantra, o.i: teach that one again
  closeMic();   let n = -1, got = [], seg = [], busy = false;
  sheet(`<h2>Teach your voice</h2>${o.add ? '<label class="fld" style="margin:0 0 10px"><span>Name of this chant, any you like</span><input class="in hi" id="vt-n" maxlength="60" placeholder="Guru mantra"></label>' : `<p class="hi" data-notr style="font-size:21px;margin-top:6px">${esc(o.i >= 0 && voices(a)[o.i].n || nameOf(a))}</p>`}<p class="sm dim">Chant aloud ${TEACH} times, the way you always do. Tap the button right after each one.</p><button class="teach" id="vt-b">Start</button><div class="lv"><i id="vt-l"></i></div><p class="msg" id="vt-m" role="status"></p><p class="safe"><b>Your voice is yours.</b> <span>It is never recorded and never sent to anyone. The app keeps only a pattern of each chant, on this phone and in your own backup.</span></p>`);
  const b = $('vt-b'), here = () => $('vt-b') === b && !$('sheet').hidden, label = () => { b.textContent = n < 0 ? 'Start' : `Tap after chant ${n + 1} of ${TEACH}`; };
  const bands = Voice.bands(f => { const e = $('vt-l'); if (e) e.style.width = lvl(f.db) * 100 + '%'; if (f.on && n >= 0) seg.push({ p: f.p, noise: f.noise.slice(), top: f.top, vo: f.vo }); });
  b.onclick = async () => {
    if (busy) return;
    if (n < 0) { busy = true; try { if (!await openMic(x => here() ? bands(x) : closeMic())) return; } catch (e) { if (here()) $('vt-m').textContent = micErr(e); busy = false; return; } if (!here()) return closeMic(); busy = false; n = 0; got = []; seg = []; $('vt-m').textContent = 'Listening. Chant now.'; return label(); }
    if (seg.length < 14) { $('vt-m').textContent = 'I didn\'t hear that one. Chant a little louder, then tap.'; seg = []; return; }
    got.push(seg); seg = []; n++; buzz(20); if (n < TEACH) return label();
    const p = Voice.gather(got);
    if (p.bad && n < TEACH * 2) { $('vt-m').textContent = 'One sounded different. Chant once more, the same way.'; b.textContent = 'Tap after one more chant'; return; }
    closeMic(); n = -1; label();
    if (p.bad) { $('vt-m').textContent = p.bad === 'short' ? 'That was too quiet to learn from. Move closer to the phone and try again.' : 'Those didn\'t match each other. Chant each one the same way, and tap right after it ends.'; return; }
    const l = voices(a); if (o.add) l.push({ id: newId(), n: $('vt-n').value.trim(), p }); else if (o.i >= 0) l[o.i].p = p; else prints[a.name] = p; const ok = o.add || o.i >= 0 ? setVoices(a, l) : savePrints();
    voiceSetup(ok ? 'Your voice is saved for this mantra.' : 'Ready for now, but this device had no room to remember it.');
  };
}
// the words in the bar at the bottom. With several chants it says which one, so "Listening" is left out
const earBar = { set say(t) { $('earmsg').textContent = t; $('earmsg').classList.toggle('off', t === 'Listening. Chant aloud' && !!ear?.f); } };
// it stops by itself after some minutes without a chant (5, or what the person chose), so the microphone is never left on
async function listen() {
  // also looked at with every sound, because a page behind another app gets few timers
  const tooQuiet = () => { if (ear === me && Date.now() - me.last > quietMin() * 6e4) { stopEar(`Stopped listening after ${quietMin()} quiet minutes`); return true; } };
  go('japa'); const m = cur(), me = ear = { id: m.id, last: Date.now(), t: 0 };
  const aim = () => { const c = cur(); if (!hold) voiceTurn(c); const i = after(), a = lists(c).find(x => x.id === i) || act(c); me.a = a.id; me.v = 0; if (me.set === undefined) me.set = setEar(c); me.far = Math.max(900, ...(me.set ? me.set.P : printsOf(a)).map(x => x.mid * 5));
    const onLevel = (db, on) => { if (on && ++me.v === me.far + 1) earBar.say = 'I hear you, but it doesn\'t match. Stop, then Teach again'; if (++me.t % 6 === 0) $('ear').style.setProperty('--lv', lvl(db).toFixed(2)); };
    const onHit = h => { if (ear !== me) return; me.last = Date.now(); if (me.v > me.far) earBar.say = 'Listening. Chant aloud'; me.v = 0; calm(true); if (me.set) heardSet(h.w, h.fix); else if (!h.fix) count(true, h.w); else if (me.f) { if (tally(h.w, true)) { sound(true); buzz([90, 60, 160]); } renderCount(); } if (!me.f) NATIVE?.mic?.say(note()); const x = after(); if (x !== me.a) aim(); };
    if (me.set) { const e = me.set, u = e.U.indexOf(a.name); me.l ||= Voice.listener(e.P, onHit, onLevel); if (e.f.at !== u) e.f.go(u); me.l.want = u < 0 ? -1 : e.last[u]; $('earnow').hidden = true; earBar.say = u < 0 ? 'Voice hasn\'t learned this mantra. Tap for it' : 'Listening. Chant aloud'; NATIVE?.mic?.say(note()); return; }
    me.vs = voices(a); me.f = me.vs.length > 1 ? Voice.follow(0) : null; if (me.f) me.f.go(startV(me)); me.rang = -1; earBar.say = taught(a) ? 'Listening. Chant aloud' : 'Voice hasn\'t learned this mantra. Tap for it'; if (!hold && !full) renderCount();
    me.say = () => { const s = $('earnow'), i = me.f?.at; s.hidden = !me.f; if (!me.f) return; const o = me.rang >= 0 ? me.rang : -1, n = get(vid(a, me.vs[i]), today()); s.innerHTML = `${o >= 0 ? `<span>Mala done:</span> <span data-notr>${esc(nameV(a, me.vs[o], o))}</span><br><span>Now:</span> ` : ''}<b data-notr>${esc(nameV(a, me.vs[i], i))}</b><br><span>Chant ${i + 1} of ${me.vs.length}</span><span> · </span><span>${n % BEADS} of 108</span>`; NATIVE?.mic?.say(note()); }; me.say();
    me.l = !taught(a) ? { feed() {} } : Voice.listener(printsOf(a), onHit, onLevel); if (me.f) me.l.want = me.f.at; };
  me.aim = aim; aim(); $('ear').hidden = false; $('v-japa').classList.add('ears'); earBar.say = 'Starting';
  try { if (!await openMic(x => { if (ear !== me) return; me.l.feed(x); tooQuiet(); }, note())) return; } catch (e) { stopEar(); toast(micErr(e)); return; }
  aim(); try { me.lock = await navigator.wakeLock?.request('screen'); } catch (e) {}
  me.w = setInterval(() => { if (!tooQuiet() && ear === me && cur().id !== me.id) stopEar(); }, 1000); if (mic?.stay) NATIVE.mic.ask();
}
// the words in the phone's notification while it listens. A mantra's own name stays private there, because others can see the screen
const note = () => { const e = ear, a = act(cur()); if (!e) return ''; if (e.f) return T(`Chant ${e.f.at + 1} of ${e.vs.length}`) + ' · ' + T(`${get(vid(a, e.vs[e.f.at]), today()) % BEADS} of 108`); const m = cur(); return (m.items ? T(`Chant ${live(m).findIndex(x => x.id === a.id) + 1} of ${live(m).length}`) + ' · ' : '') + T(`${pos(a)} of 108`); };
// which mantra the next chant belongs to, while a finished mala is still showing
const after = () => { const m = cur(); return m.items && hold ? (chosen?.d === today() && live(m).find(x => x.id === chosen.id) || turn(m)).id : act(m).id; };
function stopEar(why) { closeMic(); if (ear) calm(false); const e = ear; ear = null; if (e?.f && !full) renderCount(); $('ear').hidden = true; $('v-japa').classList.remove('ears'); if (!e) return; clearInterval(e.w); if (!$('app').classList.contains('focus')) try { e.lock?.release(); } catch (x) {} else focus(false); if (why) toast(why); }
$('voice').onclick = () => voiceSheet(); $('earstop').onclick = () => stopEar(); $('eardim').onclick = () => focus(true);
addEventListener('visibilitychange', () => { if (document.hidden && (ear || mic) && !(ear && mic?.stay)) { const was = ear; stopEar(); if (was) setTimeout(() => toast('Voice counting stopped when you left the app'), 0); } });

/* ---------- settings, tabs, start ---------- */
const SEL = ['lang', 'trad', 'region', 'mstyle', 'rtime', 'etime', 'nsound'];
SEL.forEach(id => $(id).onchange = () => { if (!$(id).value) return; setMeta(m => { m.set[id] = $(id).value; if (id === 'region') m.set.mstyle = Festivals.AMANTA.includes(m.set.region) ? 'am' : 'pm'; }); renderAll(); if (NATIVE && /^(rtime|etime|nsound)$/.test(id)) { NATIVE.timeSet(id); if (id !== 'nsound') savedNote(id); } });
const when = ms => { const k = P.localKey(ms, tzHere()), t = clock(new Date(ms), tzHere()); return (k === today() ? 'today' : k === P.addDays(today(), -1) ? 'yesterday' : dshort(k)) + ', ' + t; };
// the symbol inside the mala, also in Settings because nobody found it under Edit mantra (owner, 2 Jan 2027). It belongs to the mantra being chanted
function renderSymPick() { const m = act(), v = SYMBOLS.list[m.sym] ? m.sym : '', h = `<button data-s="" aria-pressed="${!v}">${SYMBOLS.svg(symOf({ ...m, sym: '' }))}Match mantra</button>` + Object.entries(SYMBOLS.list).map(([k, x]) => `<button data-s="${k}" aria-pressed="${v === k}">${SYMBOLS.svg(k)}${x[0]}</button>`).join(''); if ($('sympick').dataset.h !== h) { $('sympick').dataset.h = h; $('sympick').innerHTML = h; } }
$('sympick').onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = act().id; setMeta(x => { const q = x.mantras.flatMap(m => m.items || [m]).find(m => m.id === id); if (q) q.sym = b.dataset.s; }); renderAll(); };
function renderBeadPick() { renderSymPick(); const now = S.meta.set.beads || 'auto', h = `<button data-n="auto" aria-pressed="${now === 'auto'}">${BEADS_.svg(BEADS_.of(symOf(act())))}Match mantra</button>` + Object.entries(BEADS_.list).map(([k, n]) => `<button data-n="${k}" aria-pressed="${now === k}">${BEADS_.svg(k)}${n}</button>`).join('') + `<button data-n="plain" aria-pressed="${now === 'plain'}"><svg viewBox="-34 -13 68 26" aria-hidden="true"><path d="M-34 0H34" stroke="var(--ac)" stroke-width="2"/><g fill="var(--lit)"><circle cx="-22" r="9"/><circle r="9"/><circle cx="22" r="9"/></g></svg>Plain</button>`; if ($('beadpick').dataset.h !== h) { $('beadpick').dataset.h = h; $('beadpick').innerHTML = h; } }
$('lookn').onclick = e => { const b = e.target.closest('button'); if (b) { setMeta(m => m.set.look = b.dataset.n); renderAll(); renderWalls(); } };
$('beadpick').onclick = e => { const b = e.target.closest('button'); if (b) { setMeta(m => m.set.beads = b.dataset.n); renderAll(); } };
const hasTick = () => /^(both|tick)$/.test(S.meta.set.sound), hasBell = () => /^(both|bell)$/.test(S.meta.set.sound), sounds = (t, b) => t ? (b ? 'both' : 'tick') : b ? 'bell' : 'off';
$('bead').onchange = () => { const v = $('bead').value; setMeta(m => { m.set.sound = sounds(v === 'both' || v === 'sound', hasBell()); m.set.vib = v === 'both' || v === 'vib' ? '1' : '0'; }); sound(false); buzz(14); renderSettings(); };
$('mbell').onclick = () => { setMeta(m => m.set.sound = sounds(hasTick(), !hasBell())); sound(true); renderSettings(); };
$('homep').onclick = () => { setMeta(m => m.set.homep = m.set.homep === '1' ? '0' : '1'); renderSettings(); tick(); };
function renderSettings() { SEL.forEach(id => { if (document.activeElement !== $(id)) $(id).value = id === 'lang' ? lang() : S.meta.set[id]; }); const vb = S.meta.set.vib === '1'; $('bead').value = hasTick() ? (vb ? 'both' : 'sound') : vb ? 'vib' : 'none'; $('mbell').setAttribute('aria-checked', hasBell()); $('mbellm').textContent = vb ? 'You also feel a longer vibration at 108.' : hasBell() ? '' : 'Nothing tells you when 108 is reached.'; $('homep').setAttribute('aria-checked', S.meta.set.homep === '1'); $('rdays').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', rdays()[i] === '1')); $('splace').textContent = 'Place: ' + city().name; $('bksw').setAttribute('aria-checked', bkIs()); $('lastb').textContent = 'Last backup: ' + (S.meta.set.lastBackup ? when(S.meta.set.lastBackup) : 'never'); renderBeadPick(); renderThemes(); renderNext(); renderRows(); }
/* Settings is one short list, each name with what is chosen now. A name opens its own page, and Back returns to the list */
const GROUPS = [...document.querySelectorAll('.srow')]; let grp = null, listAt = 0;
function renderRows() {
  $('gm').textContent = nameOf(cur()); $('gmt').textContent = want(cur()) ? ml(want(cur())) + ' a day' : '';
  if (tab !== 'settings' || grp) return; const o = S.meta.set, m = cur(), pick = id => $(id).selectedOptions[0]?.textContent || '', on = id => $(id).getAttribute('aria-checked') === 'true', n = howMany(m);
  const put = (k, l, warn) => { const h = l.filter(Boolean).map((x, i) => `<i${warn ? ' class="warn"' : k === 'mantra' && !i ? ' data-notr' : ''}>${esc(x)}</i>`).join(''), e = $('v-' + k); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } };
  const w = o.wall === 'own' ? 'My photo' : (WALLS.find(x => x.id === o.wall) || WALLS[0]).name, rem = ['rday', 'rek', 'rfe'].filter(on).length;
  put('mantra', [nameOf(m), want(m) ? ml(want(m)) + ' a day' : '']); put('look', [w, BEADS_.list[o.beads] || (o.beads === 'plain' ? 'Plain' : '')]); put('sound', [pick('bead'), hasBell() ? 'Bell at 108' : 'No bell']);
  put('voice', [n ? n + (n === 1 ? ' chant taught' : ' chants taught') : 'Chant aloud and the app counts']);
  const bad = NATIVE && rem && $('rchk').querySelector('.chk'); put('rem', bad ? ['Needs a look'] : NATIVE ? [rem ? on('rday') ? 'Daily' : 'On' : 'Off', on('rday') ? at12(o.rtime || '06:00') : ''] : ['In your Google Calendar'], bad);
  put('panch', [city().name, o.trad === 'vaish' ? 'Vaishnava dates' : 'Smarta dates']); put('backup', [on('bksw') ? 'On' : 'Off', $('lastb').textContent]); put('widget', ['Today\'s count and tithi']); put('about', ['Privacy', 'Credits', 'Feedback']);
}
function openGrp(k) {
  const was = grp, box = $('v-settings'); if (k && !was) listAt = scroller().scrollTop; grp = k; $('sroot').hidden = !!k; $('ghead').hidden = !k; document.querySelectorAll('.grp').forEach(e => e.hidden = e.id !== 'g-' + k);
  if (k) { $('gname').textContent = GROUPS.find(b => b.dataset.g === k).querySelector('b').textContent; scroller().scrollTop = 0; if (k === 'rem') renderGuard(); $('gname').focus({ preventScroll: true }); }
  else { renderRows(); scroller().scrollTop = was ? listAt : 0; if (was) GROUPS.find(b => b.dataset.g === was).focus({ preventScroll: true }); }
}
const scroller = () => { let e = $('v-settings'); while (e.parentElement && e.scrollHeight <= e.clientHeight + 1) e = e.parentElement; return e; };
GROUPS.forEach(b => b.onclick = () => b.dataset.g === 'voice' ? voiceSetup() : openGrp(b.dataset.g)); $('gback').onclick = () => openGrp(null);
const lookTab = n => { $('ltabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.n === n)); document.querySelectorAll('.stab').forEach(e => e.hidden = e.dataset.tab !== n); }; $('ltabs').onclick = e => { const b = e.target.closest('button'); if (b) lookTab(b.dataset.n); };

let tab = 'japa', tt;
const toast = (t, undo) => { $('toast').textContent = t; if (undo) { const b = document.createElement('button'); b.textContent = 'Undo'; b.onclick = () => { $('toast').hidden = true; undo(); }; $('toast').append(b); } $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, undo ? 9000 : Math.max(2200, t.length * 65)); };
const draw = { japa: renderCount, panchang: renderPanchang, vrat: renderVrat, history: renderHistory, settings: () => { openGrp(null); renderSettings(); renderWalls(); renderGuard(); } };
// a short message must not lie over the next page or over a button
const hush = () => { if (!$('toast').querySelector('button')) $('toast').hidden = true; };
function go(v) { calm(false); hush(); if (ear && v !== 'japa') stopEar(); tab = v; $('app').dataset.tab = v; document.querySelectorAll('.view').forEach(e => e.hidden = e.id !== 'v-' + v); document.querySelectorAll('nav button').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); draw[v](); place(); }
document.querySelectorAll('nav button').forEach(b => b.onclick = () => go(b.dataset.v));
// language: what the person chose, else the phone's own
const uiLang = () => S.meta.set.ui || (/^hi\b/i.test(navigator.language || '') ? 'hi' : 'en');
function setLang() { const l = uiLang(); if (HINDI.on !== (l === 'hi')) { HINDI.set(l === 'hi'); } $('ui').value = l; }
$('ui').onchange = () => pickLang($('ui').value);
function pickLang(v) { setMeta(m => m.set.ui = v); renderAll(); if (tab === 'settings') draw.settings(); tick(); }
function renderAll() { setLang(); if (hold && !act().items && act().id !== hold) hold = null; applyWall(); renderName(); renderSettings(); if (tab !== 'settings') draw[tab](); }
// what the Android layer may use
const API = { S, T, backup, bkDone, bkSet: v => { bkOn = v; renderSettings(); }, act, live, got, want, malasDone, symOf, wall: () => getComputedStyle(document.documentElement), P, upcomingAll: upcoming, setMeta, today, planned, rdays, daysText, at12, renderNext, renderGuard, askAlarm, askSilent, heard, doneToday, streak, cur, nameOf, city, upcoming, vdate, parTxt, dshort, addDays: P.addDays, renderSettings, msg: t => toast(t), nextRing, back: () => { if (!$('sheet').hidden) closeSheet(); else if (PUJA.on) PUJA.close(); else if (DHYAN.on) DHYAN.back(); else if ($('app').classList.contains('focus')) focus(false); else if ($('app').classList.contains('calm')) calm(false); else if (tab === 'settings' && grp) openGrp(null); else if (tab !== 'japa') go('japa'); else return false; return true; } };
$('about').onclick = () => sheet($('about-t').innerHTML); $('respect').onclick = () => sheet($('respect-t').innerHTML); $('privacy').onclick = () => sheet($('privacy-t').innerHTML);
renderAll(); setTimeout(tick, 30); setInterval(tick, 30000); connect();
window.claude?.hot?.snapshot?.(() => ({ tab }));
window.claude?.hot?.ready?.(d => { if (d?.tab && draw[d.tab] && d.tab !== 'japa') go(d.tab); });
}
