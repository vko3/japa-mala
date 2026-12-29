/* Festival days worked out from the panchang for the chosen place. Each rule names the lunar month (amanta), the tithi (0 to 29) and the part
   of the day the tithi has to be there, as the common Smarta calendars do. Checked against published lists, see test/festivals.js.
   Families, temples and regions can differ by a day. sug: a mantra from the list that suits the day. */
(function (root) {
  const P = root.Panchang || require('./panchang.js'), D = 864e5, H = 36e5;
  const R = [ // id, name, note, amanta month, tithi, when, days to add, suggested mantra
    ['vasant', 'Vasant Panchami', 'Saraswati puja', 10, 4, 'fore', 0, 'ॐ ऐं सरस्वत्यै नमः'],
    ['shivaratri', 'Maha Shivaratri', 'Night of Lord Shiva', 10, 28, 'midnight', 0, 'ॐ नमः शिवाय'],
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
    ['ganesh', 'Ganesh Chaturthi', 'Birth of Lord Ganesh', 5, 3, 'noon', 0, 'ॐ गं गणपतये नमः'],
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
  function list(from, c, months = 13) {
    const out = []; let nm = P.reach('tithi', 0, from - 20 * D - P.F.tithi(from - 20 * D) / 12.19 * D);
    for (let i = 0; i < months + 2; i++) {
      const nx = P.reach('tithi', 0, nm + 29.53 * D), a = Math.floor(P.F.sun(nm) / 30), b = Math.floor(P.F.sun(nx) / 30), am = (a + 1) % 12;
      if (a !== b) for (const [id, name, note, m, t, when, plus, sug] of R) if (m === am) { const s = P.reach('tithi', t * 12, nm + t * 12 / 12.19 * D), e = P.reach('tithi', (t + 1) * 12 % 360, s + 12 / 12.19 * D); out.push({ kind: 'fest', id, name, note, sug, date: P.addDays(pick(s, e, c, when), plus), start: s, end: e }); }
      nm = nx;
    }
    // Makar Sankranti: the Sun enters Makara. After sunset it is kept the next day
    for (let i = 0; i < 2; i++) { const y = P.reach('sun', 270, from + ((270 - P.F.sun(from) + 360) % 360) / .9856 * D - (i ? 0 : 365.25 * D)), k = P.localKey(y, c.tz), s = P.sun(k, c); out.push({ kind: 'fest', id: 'makar', name: 'Makar Sankranti', note: 'Also Pongal and Uttarayan', sug: 'ॐ सूर्याय नमः', date: s && y > s.set ? P.addDays(k, 1) : k }); }
    const seen = new Set(); return out.sort((a, b) => a.date < b.date ? -1 : 1).filter(x => { const q = x.id + x.date; return !seen.has(q) && seen.add(q); });
  }
  root.Festivals = { list }; if (typeof module !== 'undefined') module.exports = root.Festivals;
})(typeof window !== 'undefined' ? window : globalThis);
