// Drik (observed-position) panchang engine. Lahiri ayanamsa, sunrise = upper limb with refraction.
// Positions come from Astronomy Engine; every time is a JS millisecond timestamp.
(function (root) {
  const A = root.Astronomy || require('./astronomy.js');
  const H = 3600e3, D = 24 * H, mod = (x, n) => ((x % n) + n) % n;

  const TITHI = ['Pratipada','Dwitiya','Tritiya','Chaturthi','Panchami','Shashthi','Saptami','Ashtami','Navami','Dashami','Ekadashi','Dwadashi','Trayodashi','Chaturdashi'];
  const TITHI_HI = ['प्रतिपदा','द्वितीया','तृतीया','चतुर्थी','पञ्चमी','षष्ठी','सप्तमी','अष्टमी','नवमी','दशमी','एकादशी','द्वादशी','त्रयोदशी','चतुर्दशी'];
  const NAK = ['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishtha','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
  const YOGA = ['Vishkambha','Priti','Ayushman','Saubhagya','Shobhana','Atiganda','Sukarma','Dhriti','Shula','Ganda','Vriddhi','Dhruva','Vyaghata','Harshana','Vajra','Siddhi','Vyatipata','Variyana','Parigha','Shiva','Siddha','Sadhya','Shubha','Shukla','Brahma','Indra','Vaidhriti'];
  const KAR = ['Bava','Balava','Kaulava','Taitila','Garaja','Vanija','Vishti (Bhadra)'];
  const RASHI = ['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrishchika','Dhanu','Makara','Kumbha','Meena'];
  const MONTH = ['Chaitra','Vaishakha','Jyeshtha','Ashadha','Shravana','Bhadrapada','Ashwina','Kartika','Margashirsha','Pausha','Magha','Phalguna'];
  // Ekadashi names by purnimanta month
  const EK_SHUKLA = ['Kamada','Mohini','Nirjala','Devshayani','Shravana Putrada','Parsva','Papankusha','Devutthana','Mokshada','Pausha Putrada','Jaya','Amalaki'];
  const EK_KRISHNA = ['Papmochani','Varuthini','Apara','Yogini','Kamika','Aja','Indira','Rama','Utpanna','Saphala','Shattila','Vijaya'];

  /* ---------- positions ---------- */
  const T = ms => (ms / D + 2440587.5 - 2451545) / 36525;
  const nut = t => { // nutation in longitude, degrees
    const r = Math.PI / 180, O = (125.04452 - 1934.136261 * t) * r, L = (280.4665 + 36000.7698 * t) * r, M = (218.3165 + 481267.8813 * t) * r;
    return (-17.2 * Math.sin(O) - 1.32 * Math.sin(2 * L) - .23 * Math.sin(2 * M) + .21 * Math.sin(2 * O)) / 3600;
  };
  const ayan = ms => { const t = T(ms); return 23.857092 + (5028.796195 * t + 1.1054348 * t * t) / 3600 + nut(t); };
  const sunLon = ms => A.SunPosition(new Date(ms)).elon;
  const moonLon = ms => A.EclipticGeoMoon(new Date(ms)).lon;
  const F = {
    tithi: ms => mod(moonLon(ms) - sunLon(ms), 360),
    nak: ms => mod(moonLon(ms) - ayan(ms), 360),
    yoga: ms => mod(moonLon(ms) + sunLon(ms) - 2 * ayan(ms), 360),
    sun: ms => mod(sunLon(ms) - ayan(ms), 360)
  };
  const RATE = { tithi: 12.19 / D, nak: 13.18 / D, yoga: 14.16 / D, sun: .9856 / D };

  // moment nearest `ms` when angle k reaches `deg`
  function reach(k, deg, ms) {
    for (let i = 0; i < 12; i++) {
      const d = mod(deg - F[k](ms) + 180, 360) - 180;
      ms += d / RATE[k];
      if (Math.abs(d) < 1e-6) break;
    }
    return ms;
  }
  // segment (index, start, end) of width w holding at ms
  function seg(k, w, ms) {
    const v = F[k](ms), i = Math.floor(v / w);
    return { i, start: reach(k, i * w, ms - (v - i * w) / RATE[k]), end: reach(k, (i + 1) * w % 360, ms + ((i + 1) * w - v) / RATE[k]) };
  }
  // all segments touching [a,b)
  function segs(k, w, a, b) {
    const out = []; let t = a;
    while (t < b && out.length < 8) { const s = seg(k, w, t); out.push(s); t = s.end + 20e3; }
    return out;
  }

  /* ---------- local calendar ---------- */
  const fmtCache = {};
  function parts(ms, tz) {
    const f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
    const o = {}; for (const p of f.formatToParts(new Date(ms))) o[p.type] = +p.value; return o;
  }
  const off = (ms, tz) => { const p = parts(ms, tz); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000; };
  const localKey = (ms, tz) => { const p = parts(ms, tz); return p.year + '-' + String(p.month).padStart(2, '0') + '-' + String(p.day).padStart(2, '0'); };
  function midnight(key, tz) { const u = Date.parse(key + 'T00:00:00Z'); let m = u - off(u, tz); m = u - off(m, tz); return m; }
  const addDays = (key, n) => new Date(Date.parse(key + 'T00:00:00Z') + n * D).toISOString().slice(0, 10);

  /* ---------- sun and moon ---------- */
  const riseCache = new Map();
  function sun(key, c) {
    const id = key + c.lat + ',' + c.lon + c.tz; if (riseCache.has(id)) return riseCache.get(id);
    const m = midnight(key, c.tz), o = new A.Observer(c.lat, c.lon, 0);
    const r = A.SearchRiseSet('Sun', o, 1, new Date(m), 1.1), s = r && A.SearchRiseSet('Sun', o, -1, r.date, 1.1);
    const out = r && s ? { rise: +r.date, set: +s.date } : null;
    if (riseCache.size > 3000) riseCache.clear();
    riseCache.set(id, out); return out;
  }
  function moonEvent(key, c, dir) {
    const m = midnight(key, c.tz), r = A.SearchRiseSet('Moon', new A.Observer(c.lat, c.lon, 0), dir, new Date(m), 1);
    return r && localKey(+r.date, c.tz) === key ? +r.date : null;
  }

  /* ---------- lunar month ---------- */
  function lunarMonth(ms) { // amanta index, purnimanta index, adhik flag
    const v = F.tithi(ms), nm = reach('tithi', 0, ms - v / RATE.tithi), nx = reach('tithi', 0, nm + 29.53 * D);
    const a = Math.floor(F.sun(nm) / 30), b = Math.floor(F.sun(nx) / 30), adhik = a === b;
    const am = mod(a + 1, 12), krishna = v >= 180;
    return { am, pm: krishna && !adhik ? (am + 1) % 12 : am, adhik, krishna };
  }
  function samvat(key, am) { const y = +key.slice(0, 4), m = +key.slice(5, 7); const v = m <= 4 && am >= 8 ? y + 56 : y + 57; return { vikram: v, shaka: v - 135 }; }

  /* ---------- one day ---------- */
  const tithiName = i => i === 14 ? 'Purnima' : i === 29 ? 'Amavasya' : TITHI[i % 15];
  const tithiHi = i => i === 14 ? 'पूर्णिमा' : i === 29 ? 'अमावस्या' : TITHI_HI[i % 15];
  const karName = i => i === 0 ? 'Kimstughna' : i < 57 ? KAR[(i - 1) % 7] : ['Shakuni', 'Chatushpada', 'Naga'][i - 57];
  const CH = ['Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog'];
  const CH_DAY = [0, 3, 6, 2, 5, 1, 4], CH_NIGHT = [5, 1, 4, 0, 3, 6, 2];

  function day(key, c) {
    const s = sun(key, c), n = sun(addDays(key, 1), c); if (!s || !n) return null;
    const wd = new Date(key + 'T00:00:00Z').getUTCDay(), L = s.set - s.rise, N = n.rise - s.set;
    const p8 = k => ({ start: s.rise + L * (k - 1) / 8, end: s.rise + L * k / 8 });
    const m15 = k => ({ start: s.rise + L * (k - 1) / 15, end: s.rise + L * k / 15 });
    const prev = sun(addDays(key, -1), c), pn = prev ? (s.rise - prev.set) / 15 : N / 15;
    const name = (l, f) => l.map(x => ({ ...x, name: f(x.i) }));
    const mo = lunarMonth(s.rise);
    const chog = [];
    for (let i = 0; i < 8; i++) chog.push({ name: CH[(CH_DAY[wd] + i) % 7], start: s.rise + L * i / 8, end: s.rise + L * (i + 1) / 8, night: false });
    for (let i = 0; i < 8; i++) chog.push({ name: CH[(CH_NIGHT[wd] + i * 5) % 7], start: s.set + N * i / 8, end: s.set + N * (i + 1) / 8, night: true });
    const karana = name(segs('tithi', 6, s.rise, n.rise), karName);
    return {
      key, wd, rise: s.rise, set: s.set, next: n.rise,
      moonrise: moonEvent(key, c, 1), moonset: moonEvent(key, c, -1),
      tithi: segs('tithi', 12, s.rise, n.rise).map(x => ({ ...x, name: tithiName(x.i), hi: tithiHi(x.i), paksha: x.i < 15 ? 'Shukla' : 'Krishna' })),
      nakshatra: name(segs('nak', 40 / 3, s.rise, n.rise), i => NAK[i]),
      yoga: name(segs('yoga', 40 / 3, s.rise, n.rise), i => YOGA[i]),
      karana, bhadra: karana.filter(k => /Vishti/.test(k.name)).map(k => ({ start: Math.max(k.start, s.rise), end: Math.min(k.end, n.rise) })),
      sunSign: RASHI[Math.floor(F.sun(s.rise) / 30)], moonSign: RASHI[Math.floor(F.nak(s.rise) / 30)],
      month: mo, ...samvat(key, mo.am),
      rahu: p8([8, 2, 7, 5, 6, 4, 3][wd]), yama: p8([5, 4, 3, 2, 1, 7, 6][wd]), gulika: p8([7, 6, 5, 4, 3, 2, 1][wd]),
      brahma: { start: s.rise - 2 * pn, end: s.rise - pn },
      abhijit: wd === 3 ? null : m15(8), vijaya: m15(11),
      nishita: { start: s.set + N * 7 / 15, end: s.set + N * 8 / 15 },
      chog
    };
  }

  /* ---------- vrats ---------- */
  const at = ms => Math.floor(F.tithi(ms) / 12);
  // Ekadashi from its tithi window. Smarta: Ekadashi at sunrise. Two sunrises: the second day if Dwadashi also reaches the sunrise after it, else the first.
  // The day before, if Dwadashi would otherwise be lost.
  // Vaishnava: no Dashami at arunodaya (96 min before sunrise).
  function ekadashi(start, end, c) {
    const base = localKey(start, c.tz), idx = Math.floor(mod(F.tithi((start + end) / 2), 360) / 12);
    const hit = []; for (let i = 0; i < 4; i++) { const k = addDays(base, i), s = sun(k, c); if (!s) return null; if (s.rise >= start && s.rise < end) hit.push(k); }
    const dwEnd = reach('tithi', (idx + 2) * 12 % 360, end + D);
    let smarta, vaish;
    if (!hit.length) { smarta = start < sun(base, c).rise ? addDays(base, -1) : base; vaish = addDays(smarta, 1); }
    else {
      const last = hit[hit.length - 1];
      smarta = hit.length > 1 && dwEnd >= sun(addDays(last, 1), c).rise ? last : hit[0];
      if (hit.length === 1 && dwEnd < sun(addDays(smarta, 1), c).rise) smarta = addDays(smarta, -1);
      vaish = hit.length > 1 ? last : start <= sun(last, c).rise - 96 * 60e3 ? last : addDays(last, 1);
    }
    const sh = idx === 10;
    // Mahadvadashi: Vaishnavas fast on Dwadashi instead when Dwadashi, or the Purnima or Amavasya after it, is there at two sunrises, or in the bright half when Shravana is
    if (hit.length === 1 && vaish === hit[0]) {
      const k = addDays(vaish, 1), r = sun(k, c).rise, n = sun(addDays(k, 1), c).rise, nk = ms => Math.floor(mod(F.nak(ms), 360) * 27 / 360);
      const pe = reach('tithi', (idx + 5) * 12 % 360, end + 4 * D), ps = reach('tithi', (idx + 4) * 12 % 360, end + 3 * D), two = (() => { let q = 0; for (let i = 0; i < 4; i++) { const s = sun(addDays(localKey(ps, c.tz), i), c); if (s && s.rise >= ps && s.rise < pe) q++; } return q > 1; })();
      if (r >= end && r < dwEnd && (n < dwEnd || two || (sh && nk(r) === 21 && nk(n) === 21))) vaish = k;
    }
    const m = lunarMonth((start + end) / 2);
    const name = m.adhik ? (sh ? 'Padmini' : 'Parama') : (sh ? EK_SHUKLA : EK_KRISHNA)[m.pm];
    // Parana: after sunrise and after Hari Vasara (first quarter of Dwadashi), before Dwadashi ends.
    // General calendars: first fifth of the day; if Hari Vasara runs past that, the fourth fifth (midday is avoided). Vaishnava: first third.
    const parana = (k, general) => {
      const s = sun(addDays(k, 1), c), L = s.set - s.rise, hv = end + (dwEnd - end) / 4, a = Math.max(s.rise, hv < s.set ? hv : s.rise);
      if (dwEnd <= s.rise) return { start: s.rise, end: null };
      const m = s.rise + L * (general ? 1 / 5 : 1 / 3);
      if (a < m) return { start: a, end: Math.min(m, dwEnd) };
      const n = s.rise + L * 3 / 5;
      if (general && dwEnd > n && a < s.rise + L * 4 / 5) return { start: Math.max(a, n), end: Math.min(s.rise + L * 4 / 5, dwEnd) };
      return { start: a, end: Math.min(dwEnd, s.set) };
    };
    return { kind: 'ekadashi', name: name + ' Ekadashi', smarta, vaish, start, end, month: m, paksha: sh ? 'Shukla' : 'Krishna', pSmarta: parana(smarta, true), pVaish: parana(vaish) };
  }
  // day whose window [a,b] overlaps the tithi most
  function byWindow(start, end, c, win) {
    const base = addDays(localKey(start, c.tz), -1); let best = null, bo = 0;
    for (let i = 0; i < 4; i++) { const k = addDays(base, i), w = win(k); if (!w) continue; const o = Math.min(end, w[1]) - Math.max(start, w[0]); if (o > bo + 60e3) { bo = o; best = k; } }
    return best || localKey(start, c.tz);
  }
  const pradoshWin = c => k => { const s = sun(k, c), n = sun(addDays(k, 1), c); return s && n && [s.set, s.set + (n.rise - s.set) / 5]; };
  const nishitaWin = c => k => { const s = sun(k, c), n = sun(addDays(k, 1), c); if (!s || !n) return null; const N = n.rise - s.set; return [s.set + N * 7 / 15, s.set + N * 8 / 15]; };
  function udaya(start, end, c) { const b = localKey(start, c.tz); for (let i = 0; i < 3; i++) { const k = addDays(b, i), s = sun(k, c); if (s && s.rise >= start && s.rise < end) return k; } return b; }
  const DAYN = ['Ravi', 'Soma', 'Bhauma', 'Budha', 'Guru', 'Shukra', 'Shani'];

  // one lunation of vrats, starting from the new moon at or before ms
  function lunation(ms, c) {
    const nm = reach('tithi', 0, ms - F.tithi(ms) / RATE.tithi), out = [];
    const win = i => { const s = reach('tithi', i * 12, nm + i * 12 / RATE.tithi); return [s, reach('tithi', (i + 1) * 12 % 360, s + 12 / RATE.tithi)]; };
    const add = (kind, name, key, w) => out.push({ kind, name, date: key, start: w[0], end: w[1] });
    for (const i of [10, 25]) { const w = win(i), e = ekadashi(w[0], w[1], c); if (e) out.push(e); }
    for (const i of [12, 27]) { const w = win(i), k = byWindow(w[0], w[1], c, pradoshWin(c)); add('shiva', DAYN[new Date(k + 'T00:00:00Z').getUTCDay()] + ' Pradosh', k, w); }
    { const w = win(28), k = byWindow(w[0], w[1], c, nishitaWin(c)), m = lunarMonth(w[0] + H); add('shiva', m.am === 10 && !m.adhik ? 'Maha Shivaratri' : 'Masik Shivaratri', k, w); }
    // The fast is on the evening the full moon rises: the day before, if Purnima begins there by the end of midday
    { const w = win(14), k = udaya(w[0], w[1], c), p = addDays(k, -1), s = sun(p, c); add('moon', 'Purnima', k, w); if (s && w[0] <= s.rise + (s.set - s.rise) * .6) out[out.length - 1].vrat = p; }
    { const w = win(29); add('moon', 'Amavasya', udaya(w[0], w[1], c), w); }
    return { items: out, next: nm + 31 * D };
  }

  root.Panchang = { day, lunation, ekadashi, reach, seg, F, ayan, sun, moonEvent, midnight, localKey, addDays, parts, off, MONTH, tithiName, tithiHi };
  if (typeof module !== 'undefined') module.exports = root.Panchang;
})(typeof window !== 'undefined' ? window : globalThis);
