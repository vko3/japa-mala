// Pradosh, Shivaratri, Purnima, Amavasya and Ekadashi for 2027 against published lists (sources read 29 Dec 2026):
// hindutone.com for New Delhi and Sydney, panchangbodh.com (Pradosh, New Delhi), nandgramdham.org (Vaishnava, Vrindavan), drikpanchang.com (Vaishnava and Purnima fasts, Lancaster)
const P = require('../app/panchang.js');
const I = { lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata' }, S = { lat: -33.8688, lon: 151.2093, tz: 'Australia/Sydney' }, V = { lat: 27.58, lon: 77.7, tz: 'Asia/Kolkata' }, L = { lat: 34.6868, lon: -118.1542, tz: 'America/Los_Angeles' };
const get = (c, y, f) => { let t = Date.UTC(y - 1, 11, 1), s = new Set(); while (t < Date.UTC(y + 1, 0, 5)) { const l = P.lunation(t, c); for (const x of l.items) { const d = f(x); if (d && d.startsWith(y)) s.add(d.slice(5)); } t = l.next; } return [...s].sort(); };
const ek = k => x => x.kind === 'ekadashi' && x[k], nm = r => x => r.test(x.name) && x.kind !== 'ekadashi' && x.date, pv = x => x.name === 'Purnima' && (x.vrat || x.date);
const T = [
  ['Ekadashi Delhi', I, 2027, ek('smarta'), '01-03 01-18 02-02 02-17 03-04 03-18 04-02 04-17 05-02 05-16 06-01 06-14 06-30 07-14 07-29 08-12 08-28 09-11 09-26 10-11 10-25 11-10 11-24 12-09 12-23'],
  ['Ekadashi Sydney', S, 2027, ek('smarta'), '01-03 01-19 02-02 02-17 03-04 03-18 04-03 04-17 05-02 05-16 06-01 06-14 06-30 07-14 07-29 08-13 08-28 09-11 09-26 10-11 10-26 11-10 11-24 12-10 12-23'],
  ['Vaishnava Vrindavan', V, 2027, ek('vaish'), '01-03 01-19 02-02 02-17 03-04 03-18 04-02 04-17 05-02 05-16 06-01 06-15 06-30 07-14 07-30 08-12 08-28 09-12 09-26 10-11 10-26 11-10 11-24 12-09 12-23'],
  ['Vaishnava Lancaster', L, 2027, ek('vaish'), '01-02 01-18 02-02 02-17 03-03 03-18 04-02 04-16 05-02 05-16 05-31 06-14 06-30 07-13 07-29 08-12 08-27 09-11 09-26 10-10 10-25 11-09 11-23 12-09 12-23'],
  ['Pradosh Delhi', I, 2027, nm(/Pradosh/), '01-05 01-20 02-03 02-18 03-05 03-20 04-04 04-18 05-03 05-17 06-02 06-16 07-01 07-15 07-31 08-14 08-29 09-13 09-27 10-12 10-27 11-11 11-25 12-11 12-25'],
  ['Shivaratri Delhi', I, 2027, nm(/Shivaratri/), '01-05 02-04 03-06 04-05 05-04 06-03 07-02 07-31 08-30 09-28 10-27 11-26 12-25'],
  ['Shivaratri Sydney', S, 2027, nm(/Shivaratri/), '01-06 02-04 03-06 04-05 05-04 06-03 07-02 08-01 08-30 09-28 10-28 11-26 12-26'],
  ['Purnima fast Delhi', I, 2027, pv, '01-22 02-20 03-22 04-20 05-20 06-18 07-18 08-16 09-15 10-15 11-13 12-13'],
  ['Purnima fast Sydney', S, 2027, pv, '01-22 02-20 03-22 04-20 05-20 06-18 07-18 08-17 09-15 10-15 11-14 12-13'],
  ['Amavasya Delhi', I, 2027, nm(/Amavasya/), '01-07 02-06 03-08 04-06 05-06 06-04 07-04 08-02 08-31 09-30 10-29 11-28 12-27'],
  ['Amavasya Sydney', S, 2027, nm(/Amavasya/), '01-07 02-06 03-08 04-07 05-06 06-04 07-04 08-02 08-31 09-30 10-29 11-28 12-28']
];
let bad = 0, n = 0;
for (const [name, c, y, f, w] of T) { const a = get(c, y, f), b = w.split(' '), miss = b.filter(x => !a.includes(x)), extra = a.filter(x => !b.includes(x)); n += b.length; if (miss.length || extra.length) { bad += Math.max(miss.length, extra.length); console.log('FAIL', name, 'published', miss.join(' ') || '-', 'ours', extra.join(' ') || '-'); } else console.log('PASS', name, b.length); }
console.log(bad ? bad + ' FAILED' : 'ALL PASSED', n, 'dates'); process.exit(bad ? 1 : 0);
