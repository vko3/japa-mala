/* Festival days worked out from the panchang for the chosen place. Each rule names the lunar month (amanta), the tithi (0 to 29) and the part
   of the day the tithi has to be there, as the common Smarta calendars do. Checked against published lists, see test/festivals.js.
   Families, temples and regions can differ by a day. sug: a mantra from the list that suits the day. */
(function (root) {
  const P = root.Panchang || require('./panchang.js'), D = 864e5, H = 36e5;
  const R = [ // id, name, note, amanta month, tithi, when, days to add, suggested mantra
    ['vasant', 'Vasant Panchami', 'Saraswati puja', 10, 4, 'fore', 0, 'ॐ ऐं सरस्वत्यै नमः'],
    ['shivaratri', 'Maha Shivaratri', 'Night of Bhagwan Shiva', 10, 28, 'midnight', 0, 'ॐ नमः शिवाय'],
    ['holika', 'Holika Dahan', 'The evening before Holi', 11, 14, 'holika', 0, 'ॐ नमो भगवते वासुदेवाय'],
    ['holi', 'Holi', 'Festival of colours', 11, 14, 'holika', 1, 'राधे राधे'],
    ['chaitra', 'Chaitra Navratri begins', 'Also Gudi Padwa and Ugadi', 0, 0, 'sunrise', 0, 'ॐ दुं दुर्गायै नमः'],
    ['ram', 'Ram Navami', 'Some temples keep the next day', 0, 8, 'noon2', 0, 'श्री राम जय राम जय जय राम'],
    ['hanuman', 'Hanuman Jayanti', 'Some regions keep another day', 0, 14, 'sunrise', 0, 'ॐ श्री हनुमते नमः'],
    ['akshaya', 'Akshaya Tritiya', 'Good for new beginnings', 1, 2, 'fore', 0, 'ॐ श्रीं महालक्ष्म्यै नमः'],
    ['rath', 'Jagannath Rath Yatra', 'Chariot festival of Puri', 3, 1, 'sunrise', 0, 'जय जय राम कृष्ण हरि'],
    ['guru', 'Guru Purnima', 'A day to honour your guru', 3, 14, 'sunrise', 0, 'गुरुर्ब्रह्मा गुरुर्विष्णुः'],
    ['nag', 'Nag Panchami', 'Gujarat keeps another day', 4, 4, 'sunrise', 0, 'ॐ नमः शिवाय'],
    ['rakhi', 'Raksha Bandhan', 'Rakhi', 4, 14, 'sunrise', 0, null],
    ['janma', 'Krishna Janmashtami', 'Some temples keep the next day', 4, 22, 'midnight2', 0, 'हरे कृष्ण महामंत्र'],
    ['ganesh', 'Ganesh Chaturthi', 'Birth of Ganesh ji', 5, 3, 'noon', 0, 'ॐ गं गणपतये नमः'],
    ['radha', 'Radha Ashtami', 'Birth of Shri Radha', 5, 7, 'noon2', 0, 'राधे राधे'],
    ['navratri', 'Sharad Navratri begins', 'Nine nights of Maa Durga', 6, 0, 'sunrise', 0, 'ॐ दुं दुर्गायै नमः'],
    ['ashtami', 'Durga Ashtami', 'Eighth day of Navratri', 6, 7, 'sunrise', 0, 'या देवी सर्वभूतेषु'],
    ['dussehra', 'Dussehra', 'Vijayadashami. Some keep another day', 6, 9, 'after', 0, 'जय श्री राम'],
    ['karwa', 'Karwa Chauth', 'Fast until the moon rises', 6, 18, 'dusk', 0, 'ॐ नमः पार्वती पतये हर हर महादेव'],
    ['dhanteras', 'Dhanteras', 'First day of Diwali', 6, 27, 'dusk', 0, 'ॐ श्रीं महालक्ष्म्यै नमः'],
    ['diwali', 'Diwali', 'Lakshmi puja', 6, 29, 'dusk', 0, 'ॐ श्रीं महालक्ष्म्यै नमः'],
    ['govardhan', 'Govardhan Puja', 'Annakut', 7, 0, 'sunrise', 0, 'ॐ क्लीं कृष्णाय नमः'],
    ['bhai', 'Bhai Dooj', 'Brothers and sisters', 7, 1, 'after', 0, null],
    ['chhath', 'Chhath Puja', 'Evening offering to the Sun', 7, 5, 'sunrise', 0, 'ॐ सूर्याय नमः'],
    ['kartik', 'Kartik Purnima', 'Dev Deepawali in Kashi', 7, 14, 'sunrise', 0, 'ॐ नमः शिवाय'],
    ['bhairav', 'Kaal Bhairav Jayanti', 'Bhairav Ashtami', 7, 22, 'night', 0, 'ॐ नमः शिवाय']
  ];
  const day = (k, c) => { const s = P.sun(k, c), n = P.sun(P.addDays(k, 1), c); return s && n ? { r: s.rise, s: s.set, L: s.set - s.rise, N: n.rise - s.set } : null; };
  // the part of the day that decides, as [from, to]
  const WIN = {
    sunrise: d => [d.r, d.r + 1], fore: d => [d.r, d.r + d.L / 2], noon: d => [d.r + d.L * 2 / 5, d.r + d.L * 3 / 5], after: d => [d.r + d.L * 3 / 5, d.r + d.L * 4 / 5],
    dusk: d => [d.s, d.s + d.N / 5], midnight: d => [d.s + d.N * 7 / 15, d.s + d.N * 8 / 15], night: d => [d.s, d.s + d.N * 8 / 15] };
  // the first day whose part of the day touches the tithi. When two days do: the one with more of it, or the second day where the rule ends in 2
  function pick(a, b, c, when, or) {
    const late = /2$/.test(when), w0 = when.replace('2', ''); if (when === 'holika') return holika(a, b, c); const base = P.addDays(P.localKey(a, c.tz), -1); let best = null, most = 0;
    for (let i = 0; i < 4; i++) { const k = P.addDays(base, i), d = day(k, c); if (!d) continue; const w = WIN[w0](d), o = (Math.min(b, w[1]) - Math.max(a, w[0])) / (w[1] - w[0]); if (late ? o > .02 : o > most + .02) { most = o; best = k; } }
    return best || or || (when === 'sunrise' ? P.localKey(a, c.tz) : pick(a, b, c, 'sunrise'));
  }
  // Purnima at dusk, or the evening it begins. If Bhadra (its first half) fills that evening and Purnima still lasts three and a half quarters of the next day, with the next tithi longer, the next evening
  function holika(a, b, c) {
    const k = P.localKey(a, c.tz), d = day(k, c), n = day(P.addDays(k, 1), c), bh = (a + b) / 2, next = P.reach('tithi', 192, b + D) - b;
    return d && n && a < d.s + d.N / 5 && bh > d.s + d.N / 2 && b < n.s && b - n.r >= n.L * .875 && next > b - a ? P.addDays(k, 1) : pick(a, b, c, 'dusk', k);
  }
  /* Regional calendars. When a solar month begins follows the Government of India's Positional Astronomy Centre (packolkata.gov.in): Tamil Nadu the same
     day if the Sun enters the sign before sunset, Kerala before 3/5 of the day, Odisha the same day, Bengal the day after. Dates checked in test/regions.js.
     Left out because published calendars disagree: day numbers for Kerala and Bengal, Panguni Uthiram, Thiruvathira. */
  const AMANTA = ['guj', 'mah', 'south', 'tamil', 'kerala'];
  const RENAME = { mah: { chaitra: ['Gudi Padwa', 'Marathi new year. Chaitra Navratri begins'] }, south: { chaitra: ['Ugadi', 'New year. Chaitra Navratri begins'], makar: ['Makar Sankranti', 'Sankranti'] }, tamil: { makar: ['Pongal', 'Thai Pongal, first day of Thai'] }, guj: { makar: ['Uttarayan', 'Makar Sankranti'] }, bengal: { diwali: ['Diwali', 'Festival of lights'] } };
  const TAMIL = ['Chithirai', 'Vaikasi', 'Aani', 'Aadi', 'Aavani', 'Purattasi', 'Aippasi', 'Karthigai', 'Margazhi', 'Thai', 'Maasi', 'Panguni'], MALAYALAM = ['Medam', 'Edavam', 'Midhunam', 'Karkidakam', 'Chingam', 'Kanni', 'Thulam', 'Vrischikam', 'Dhanu', 'Makaram', 'Kumbham', 'Meenam'];
  const YEARS = 'Prabhava Vibhava Shukla Pramoda Prajapati Angirasa Shrimukha Bhava Yuva Dhatri Ishvara Bahudhanya Pramathi Vikrama Vrisha Chitrabhanu Svabhanu Tarana Parthiva Vyaya Sarvajit Sarvadhari Virodhi Vikriti Khara Nandana Vijaya Jaya Manmatha Durmukhi Hevilambi Vilambi Vikari Sharvari Plava Shubhakrit Shobhakrit Krodhi Vishvavasu Parabhava Plavanga Kilaka Saumya Sadharana Virodhikrit Paridhavi Pramadi Ananda Rakshasa Nala Pingala Kalayukti Siddharthi Raudra Durmati Dundubhi Rudhirodgari Raktakshi Krodhana Akshaya'.split(' ');
  const yearName = shaka => YEARS[(shaka + 11) % 60], kartikadi = d => d.month.am < 7 ? d.vikram - 1 : d.vikram, mod = (a, b) => ((a % b) + b) % b;
  const enter = (sign, near) => P.reach('sun', sign * 30, near + (mod(sign * 30 - P.F.sun(near) + 180, 360) - 180) / .9856 * D); // the Sun enters the sign nearest to that time
  const RULE = { tamil: (t, s) => t < s.set, kerala: (t, s) => t < s.rise + (s.set - s.rise) * .6, odisha: () => true, bengal: () => false, vishu: (t, s) => t <= s.rise };
  const first = (t, c, rule) => { const k = P.localKey(t, c.tz), s = P.sun(k, c); return !s || RULE[rule](t, s) ? k : P.addDays(k, 1); }; // first day of the solar month
  function solar(k, c, rule) { // the solar month and its day number on a date
    let sign = Math.floor(P.F.sun(Date.parse(k + 'T12:00:00Z')) / 30); for (const g of [(sign + 1) % 12, sign, (sign + 11) % 12]) { const f = first(enter(g, Date.parse(k + 'T12:00:00Z')), c, rule); if (f <= k) return { sign: g, day: Math.round((Date.parse(k) - Date.parse(f)) / D) + 1 }; }
  }
  // a star's day within a solar month: the last one there, which is the one near the full moon. The star is there from sunrise to midday, else the day before
  function star(n, sign, near, c, when) {
    const t0 = enter(sign, near), t1 = enter((sign + 1) % 12, t0 + 30 * D); let hit = null, t = t0 - D;
    for (let i = 0; i < 3; i++) { const a = P.reach('nak', n * 40 / 3, t + mod(n * 40 / 3 - P.F.nak(t), 360) / 13.18 * D), b = P.reach('nak', (n + 1) * 40 / 3 % 360, a + D); if (a >= t0 - D / 2 && a < t1 - D / 2) hit = [a, b]; t = b + D; }
    if (!hit) return null; let k; if (when) k = pick(hit[0], hit[1], c, when); else { k = P.localKey(hit[1], c.tz); const s = P.sun(k, c); if (s && hit[1] < s.rise + (s.set - s.rise) / 2) k = P.addDays(k, -1); }
    return { date: k, start: hit[0], end: hit[1] };
  }
  function extra(region, from, c, lunar) {
    const out = [], add = (id, name, note, x, sug = null) => x && out.push({ kind: 'fest', reg: 1, id, name, note, sug, ...x }), LAX = 'ॐ श्रीं महालक्ष्म्यै नमः', MAA = 'ॐ दुं दुर्गायै नमः', VIS = 'ॐ नमो भगवते वासुदेवाय';
    for (const near of [from, from + 365.25 * D, from - 365.25 * D]) {
      const day = (sign, rule, plus = 0) => ({ date: P.addDays(first(enter(sign, near), c, rule), plus) });
      const vaik = () => { for (let i = 0, t = enter(8, near), e = enter(9, t + 30 * D); i < 2; i++) { const s = P.reach('tithi', 120, t - D + mod(120 - P.F.tithi(t - D), 360) / 12.19 * D), n = P.reach('tithi', 132, s + D); if (s < e && n > t) { const v = P.ekadashi(s, n, c); return v && { date: v.smarta, start: s, end: n }; } return null; } };
      if (region === 'tamil') { add('puthandu', 'Puthandu', 'Tamil new year', day(0, 'tamil')); add('aadi18', 'Aadi Perukku', 'Aadi 18, thanks to the rivers', day(3, 'tamil', 17)); add('thaipusam', 'Thaipusam', 'Day of Bhagwan Murugan', star(7, 9, near, c)); add('visakam', 'Vaikasi Visakam', 'Birth of Bhagwan Murugan', star(15, 1, near, c)); add('deepam', 'Karthigai Deepam', 'Lamps at dusk', star(2, 7, near, c, 'dusk'), 'ॐ नमः शिवाय'); }
      if (region === 'kerala') { add('vishu', 'Vishu', 'Vishu Kani at sunrise', day(0, 'vishu'), 'ॐ क्लीं कृष्णाय नमः'); add('onam', 'Thiruvonam', 'Main day of Onam', star(21, 4, near, c), VIS); }
      if (region === 'tamil' || region === 'kerala' || region === 'south') add('vaikuntha', 'Vaikuntha Ekadashi', 'Vaishnava temples can differ', vaik(), VIS);
      if (region === 'bengal') add('poila', 'Poila Boishakh', 'Bengali new year', day(0, 'bengal'));
      if (region === 'odisha') { add('pana', 'Pana Sankranti', 'Odia new year', day(0, 'odisha')); add('raja', 'Raja Sankranti', 'Middle day of Raja', day(2, 'odisha')); }
    }
    for (const [m, t] of lunar) {
      if (region === 'guj' && m === 7) add('bestu', 'Gujarati New Year', 'Bestu Varas', { date: pick(...t(0), c, 'sunrise'), start: t(0)[0], end: t(0)[1] }, LAX);
      if (region === 'bengal' && m === 5) add('mahalaya', 'Mahalaya', 'Devi Paksha begins after it', { date: pick(...t(29), c, 'after'), start: t(29)[0], end: t(29)[1] }, MAA);
      if (region === 'bengal' && m === 6) { add('kojagari', 'Kojagari Lakshmi Puja', 'Full moon after Durga Puja', { date: pick(...t(14), c, 'dusk', pick(...t(14), c, 'midnight')), start: t(14)[0], end: t(14)[1] }, LAX); add('kali', 'Kali Puja', 'Midnight puja of Maa Kali', { date: pick(...t(29), c, 'midnight'), start: t(29)[0], end: t(29)[1] }, 'ॐ क्रीं कालिकायै नमः'); }
    }
    return out;
  }
  // one line for the panchang page
  function regional(k, c, region, d) {
    const y = +k.slice(0, 4);
    if (region === 'mah' || region === 'south') return `Shaka ${d.shaka}, ${yearName(d.shaka)} samvatsara`;
    if (region === 'guj') return `Gujarati year ${kartikadi(d)}`;
    if (region === 'tamil') { const m = solar(k, c, 'tamil'); return `${TAMIL[m.sign]} ${m.day}, ${yearName(y - (k.slice(5) >= '03-20' && m.sign < 11 ? 78 : 79))} year`; }
    if (region === 'kerala') { const m = solar(k, c, 'kerala'); return `${MALAYALAM[m.sign]}, Kollam year ${y - (+k.slice(5, 7) >= 8 && m.sign >= 4 ? 824 : 825)}`; }
    if (region === 'bengal') return `Bengali year ${y - (k >= first(enter(0, Date.UTC(y, 3, 14)), c, 'bengal') ? 593 : 594)}`;
    return '';
  }
  function list(from, c, months = 13, region = '') {
    const out = [], lunar = []; let nm = P.reach('tithi', 0, from - 20 * D - P.F.tithi(from - 20 * D) / 12.19 * D);
    for (let i = 0; i < months + 2; i++) {
      const nx = P.reach('tithi', 0, nm + 29.53 * D), a = Math.floor(P.F.sun(nm) / 30), b = Math.floor(P.F.sun(nx) / 30), am = (a + 1) % 12;
      if (a !== b) for (const [id, name, note, m, t, when, plus, sug] of R) if (m === am) { const s = P.reach('tithi', t * 12, nm + t * 12 / 12.19 * D), e = P.reach('tithi', (t + 1) * 12 % 360, s + 12 / 12.19 * D); out.push({ kind: 'fest', id, name, note, sug, date: P.addDays(pick(s, e, c, when), plus), start: s, end: e }); }
      if (a !== b) { const n0 = nm; lunar.push([am, t => { const s = P.reach('tithi', t * 12, n0 + t * 12 / 12.19 * D); return [s, P.reach('tithi', (t + 1) * 12 % 360, s + 12 / 12.19 * D)]; }]); }
      nm = nx;
    }
    // Makar Sankranti: the Sun enters Makara. After sunset it is kept the next day
    for (let i = 0; i < 2; i++) { const y = P.reach('sun', 270, from + ((270 - P.F.sun(from) + 360) % 360) / .9856 * D - (i ? 0 : 365.25 * D)), k = P.localKey(y, c.tz), s = P.sun(k, c); out.push({ kind: 'fest', id: 'makar', name: 'Makar Sankranti', note: 'Also Pongal and Uttarayan', sug: 'ॐ सूर्याय नमः', date: s && y > s.set ? P.addDays(k, 1) : k }); }
    if (region) { out.push(...extra(region, from, c, lunar)); for (const x of out) { const r = RENAME[region]?.[x.id]; if (r) { [x.name, x.note] = r; x.reg = 1; } } }
    const seen = new Set(); return out.sort((a, b) => a.date < b.date ? -1 : 1).filter(x => { const q = x.id + x.date; return !seen.has(q) && seen.add(q); });
  }
  root.Festivals = { list, regional, kartikadi, solar, yearName, AMANTA }; if (typeof module !== 'undefined') module.exports = root.Festivals;
})(typeof window !== 'undefined' ? window : globalThis);
