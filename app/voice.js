/* Counting by voice, worked out on the phone. The person chants the mantra a few times to teach it, and the app then listens for that same
   shape of sound. It keeps numbers that describe the sound, never a recording, and sends nothing anywhere.
   Method: 12 mel-cepstral numbers for every 16 ms of voice (quiet moments are skipped), matched with subsequence dynamic time warping. */
(function (root) {
  const RATE = 16000, WIN = 512, HOP = 256, NF = 26, NC = 12, DEEP = 1e-4, RISE = 6, CUT = 1, LO = +(root.LO || 2.1), HI = +(root.HI || 2.2), MINL = .55, GAP = .6, ODD = 1.8, VO = .4, SUNG = +(root.SUNG ?? .15), MANY = +(root.MANY || 2.05), LOUDROOM = +(root.LR ?? .005), LEAN = +(root.LEAN ?? .3), TAIL = +(root.TAIL ?? .8), LONG = +(root.LONG ?? 1.25), MOVE = +(root.MOVE ?? 5), FIX = +(root.FIX ?? .1);
  const mel = f => 2595 * Math.log10(1 + f / 700), hz = m => 700 * (10 ** (m / 2595) - 1);
  const ham = Float32Array.from({ length: WIN }, (_, i) => .54 - .46 * Math.cos(2 * Math.PI * i / (WIN - 1)));
  const bank = (() => { const lo = mel(120), hi = mel(6000), p = Array.from({ length: NF + 2 }, (_, i) => hz(lo + (hi - lo) * i / (NF + 1)) * WIN / RATE); return Array.from({ length: NF }, (_, i) => { const o = []; for (let k = Math.ceil(p[i]); k < p[i + 2]; k++) o.push([k, k < p[i + 1] ? (k - p[i]) / (p[i + 1] - p[i]) : (p[i + 2] - k) / (p[i + 2] - p[i + 1])]); return o; }); })();
  const dct = Array.from({ length: NC }, (_, c) => Float32Array.from({ length: NF }, (_, i) => Math.cos(Math.PI * (c + 1) * (i + .5) / NF) * (1 + 6 * Math.sin(Math.PI * (c + 1) / 14)) / NF));
  const loud = Float32Array.from({ length: WIN / 2 }, (_, k) => 1 / (1.9025 - 1.9 * Math.cos(2 * Math.PI * k / WIN))); // undoes the treble lift, for judging loudness
  const re = new Float32Array(WIN), im = new Float32Array(WIN), cs = Float32Array.from({ length: WIN / 2 }, (_, i) => Math.cos(2 * Math.PI * i / WIN)), sn = Float32Array.from({ length: WIN / 2 }, (_, i) => -Math.sin(2 * Math.PI * i / WIN));
  function fft() {
    for (let i = 1, j = 0; i < WIN; i++) { let b = WIN >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
    im.fill(0);
    for (let n = 2; n <= WIN; n <<= 1) for (let i = 0, h = n >> 1, s = WIN / n; i < WIN; i += n) for (let k = 0; k < h; k++) { const c = cs[k * s], q = sn[k * s], a = i + k, b = a + h, x = re[b] * c - im[b] * q, y = re[b] * q + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; }
  }
  /* how much a frame sounds like a voice holding a note, 0 to 1: the sound of 200 to 2000 Hz compared with itself 3 to 13 ms later. Road, wind and
     engine noise stay low, so they can't count by themselves. Uses the power left in re and im after fft(), and overwrites them */
  const hwin = (() => { const a = new Float32Array(WIN / 2); for (let l = 0; l < WIN / 2; l++) { let s = 0, z = 0; for (let i = 0; i < WIN; i++) { z += ham[i] * ham[i]; if (i + l < WIN) s += ham[i] * ham[i + l]; } a[l] = s / z; } return a; })();
  function voicing() { for (let k = 0; k <= WIN / 2; k++) { const x = k > 6 && k < 80 ? Math.sqrt(re[k] * re[k] + im[k] * im[k]) : 0; re[k] = x; im[k] = 0; if (k && k < WIN / 2) { re[WIN - k] = x; im[WIN - k] = 0; } } fft(); let b = 0; for (let l = 46; l < 214; l++) b = Math.max(b, re[l] / hwin[l]); return b / (re[0] + 1e-12); }
  // voice or quiet: the floor follows the quietest recent sound, the ceiling the loudest
  function gate() { let lo = null, hi = -60; return e => { lo = lo === null ? e : e < lo ? lo + (e - lo) * .3 : lo + Math.min(.02, e - lo); hi = Math.max(e, hi - .03); return e > Math.max(lo + RISE, hi - 25, -62); }; }
  // sound in, loudness in 26 bands out, one set for each 16 ms. noise is what the bands hold in quiet moments, top is how loud the voice is
  function bands(onFrame) {
    const buf = new Float32Array(WIN), g = gate(), noise = new Float64Array(NF); let n = 0, last = 0, top = 1e-7, seen = 0;
    return x => { for (let i = 0; i < x.length; i++) { buf[n++] = x[i] - .95 * last; last = x[i]; if (n < WIN) continue;
      for (let k = 0; k < WIN; k++) re[k] = buf[k] * ham[k]; fft(); buf.copyWithin(0, HOP); n = WIN - HOP;
      let e = 1e-9; for (let k = 6; k < 110; k++) e += (re[k] * re[k] + im[k] * im[k]) * loud[k];
      const p = new Float64Array(NF); for (let j = 0; j < NF; j++) { let s = 0; for (const [k, w] of bank[j]) s += w * (re[k] * re[k] + im[k] * im[k]); p[j] = s; }
      const db = 10 * Math.log10(e / WIN / WIN), on = g(db);
      if (on) { let mx = 0; for (let j = 0; j < NF; j++) mx = Math.max(mx, p[j] - noise[j]); top = Math.max(mx, top * .997); } else { const r = 1 / Math.min(40, ++seen); for (let j = 0; j < NF; j++) noise[j] += (p[j] - noise[j]) * r; }
      onFrame({ on, p, db, noise, top, vo: on ? voicing() : 0 }); } };
  }
  const ceps = (p, add) => { for (let j = 0; j < NF; j++) lg[j] = Math.log(p[j] + add(j)); return dct.map(d => { let s = 0; for (let j = 0; j < NF; j++) s += d[j] * lg[j]; return s; }); }, lg = new Float64Array(NF);
  const dist = (a, b) => { let s = 0; for (let i = 0; i < NC; i++) { const d = a[i] - b[i]; s += d * d; } return Math.sqrt(s); };
  const sub = (l, m) => l.map(v => v.map((x, i) => x - m[i])), mean = l => l[0].map((_, i) => l.reduce((a, v) => a + v[i], 0) / l.length);

  // one taught chant, matched against the running sound. D cost so far, L steps, S frame it began
  function matcher(T) {
    const M = T.length, U = [0]; let D = new Float64Array(M + 1).fill(1e9), L = new Float64Array(M + 1).fill(1), S = new Int32Array(M + 1), D2 = D.slice(), L2 = L.slice(), S2 = S.slice();
    return {
      M, step(v, t) {
        let u = 1e9; D[0] = D2[0] = 0; L[0] = L2[0] = 0; S[0] = t; S2[0] = t;
        for (let j = 1; j <= M; j++) {
          const d = dist(v, T[j - 1]); if (d < u) u = d; let b = D[j - 1], l = L[j - 1], s = j === 1 ? t : S[j - 1], q = (b + d) / (l + 1), w = d;
          if (j > 0) { const e = d * 1.15 + .02, x = (D[j] + e) / (L[j] + 1); if (x < q) { q = x; b = D[j]; l = L[j]; s = S[j]; w = e; } if (j > 1) { const y = (D2[j - 1] + e) / (L2[j - 1] + 1); if (y < q) { q = y; b = D2[j - 1]; l = L2[j - 1]; s = S2[j - 1]; w = e; } } }
          D2[j] = b + w; L2[j] = l + 1; S2[j] = s;
        }
        [D, D2] = [D2, D]; [L, L2] = [L2, L]; [S, S2] = [S2, S];
        U.push(U[U.length - 1] + u); if (U.length > 4000) U.splice(0, 1000); const n = t - S[M] + 1; if (!(n > M * MINL && n < M * 2)) return null; const e = U.length - 1, q = (U[e] - U[Math.max(0, e - n)]) / n, c = D[M] / L[M]; return { c: c - .5 * q, s: S[M], t };
      },
      clear(t, keep = -1) { for (let j = 1; j <= M; j++) if (S[j] <= t && S[j] > keep) { D[j] = 1e9; L[j] = 1; } }
    };
  }
  const best = (T, X) => { const m = matcher(T); let b = 1e9; X.forEach((v, t) => { const r = m.step(v, t); if (r && r.c < b) b = r.c; }); return b; };

  /* chants: for each one, its voiced frames { p, noise, top }. The voice print keeps each frame's bands with the room noise taken off, as
     whole numbers from 0 to 120 (half decibels under the loudest band). Sound can't be played back from it. */
  function learn(chants) {
    if (chants.length < 2 || chants.some(c => c.length < 14)) return { bad: 'short' };
    const len = chants.map(c => c.length), mid = [...len].sort((a, b) => a - b)[len.length >> 1]; if (Math.max(...len) > mid * 1.7 || Math.min(...len) < mid * .55) return { bad: 'uneven' };
    const top = chants.map(c => Math.max(...c.map(f => Math.max(...f.p)))), q = x => Math.min(140, Math.round(-20 * Math.log10(Math.max(1e-7, x))));
    const sung = chants.flat().filter(f => f.vo > VO).length / chants.flat().length, print = { v: 2, mid, sung: +sung.toFixed(2), l: chants.map((c, i) => c.map(f => Array.from(f.p, x => q(x / top[i])))), noise: Array.from({ length: NF }, (_, j) => q(chants.reduce((a, c, i) => a + c[c.length >> 1].noise[j] / top[i], 0) / chants.length)) };
    const k = fit(print, null); return k.own > ODD ? { bad: 'different' } : print;
  }
  // the same, but one odd chant (a cough, a late tap) doesn't spoil the rest: the 3 that agree best are enough
  function gather(chants) {
    const all = learn(chants); if (!all.bad || chants.length < 4) return all;
    let top = null, best = ODD; const n = chants.length; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) { if (n > 4 && k < n - 1) continue; const p = learn([chants[i], chants[j], chants[k]]); if (p.bad) continue; const o = fit(p, null).own; if (o < best) { best = o; top = p; } }
    return top || all;
  }
  /* The taught chants as they would sound in this room: the same voice with today's noise added. noise is relative to the voice. */
  function fit(print, noise, quick) {
    const un = x => 10 ** (-x / 20), had = print.noise.map(un), add = had.map((x, j) => noise ? Math.max(0, noise[j] - x) : 0), sum = add.reduce((a, b) => a + b, 0) + had.reduce((a, b) => a + b, 0);
    const lin = print.l.map(c => c.map(f => f.map((x, j) => un(x) + add[j]))); let T = lin.map(c => (noise ? c.filter(f => f.reduce((a, b) => a + b, 0) > sum * CUT) : c).map(f => ceps(f, () => DEEP))); if (T.some(c => c.length < 10)) T = lin.map(c => c.map(f => ceps(f, () => DEEP)));
    const mu = mean(T.flat()); T = T.map(c => sub(c, mu)); const p = []; if (!quick) T.forEach((a, i) => T.forEach((b, j) => { if (i !== j) p.push(best(a, b)); })); p.sort((a, b) => a - b);
    return { T, mu, lift: had.map((x, j) => noise ? Math.max(0, x - noise[j]) : 0), own: p[p.length >> 1], worst: p[p.length - 1], mid: T.map(c => c.length).sort((a, b) => a - b)[T.length >> 1] };
  }
  /* Two ears on the same sound: one keeps the taught chants as they were, one has today's room noise added. Either may count a chant.
     The second alone was not enough: a click or a chant straight after Start gave it a wrong idea of the room, and it then heard nothing.
     prints may be several mantras that count together. They are all heard at once and compared, so that one chant counts once:
     the closest mantra wins, and when a short one was counted inside a longer one that goes on, the longer one adds nothing more. */
  function listener(prints, onHit, onLevel, k = 1) {
    const me = { want: -1, feed: null, flush() { if (first()) done(0); } }, many = prints.length > 1, top = many ? MANY : HI, P = [].concat(prints).map(print => { const c = ear(print, null), f = c.f; return { print, clean: c, noisy: null, mid: f.mid, eps: Math.min(top, Math.max(LO, Math.min(f.own * 1.94, f.worst * 1.69))) * k, hit: null }; });
    let t = 0, was = null, quiet = 0, voiced = 0, last = { s: -1e9, t: -1e9, c: 9, w: -1 }; const V = new Float32Array(1024);
    function ear(print, rel) { const f = fit(print, rel, !!rel); return { f, ms: f.T.map(matcher), mu: f.mu.slice() }; }
    const room = fr => Array.from(fr.noise, x => x / fr.top), sum = r => r.reduce((a, b) => a + b, 0) + DEEP * NF;
    const tune = fr => { const r = room(fr); if (!was || Math.abs(10 * Math.log10(sum(r) / sum(was))) > 1.5) { for (const q of P) q.next = r; was = r; } const q = P.find(q => q.next); if (q) { q.noisy = ear(q.print, q.next); q.next = null; } };
    // a chant taught aloud must sound like a voice. One taught in a whisper needn't, and a lesson from before this was kept needs it only where there is noise
    const sung = (q, s, e) => { const k = q.print.sung; if (k < SUNG * 1.5 || k === undefined && was && sum(was) < LOUDROOM) return 1; let n = 0, y = 0; for (let i = Math.max(s, e - 1000); i <= e; i++) { n++; if (V[i & 1023] > VO) y++; } return y / n; };
    const hear = (q, e, fr) => {
      const raw = ceps(fr.p, j => fr.top * (e.f.lift[j] + DEEP)), v = raw.map((x, i) => x - e.mu[i]); for (let i = 0; i < NC; i++) e.mu[i] += (raw[i] - e.mu[i]) * .0008;
      for (const m of e.ms) { const r = m.step(v, t); if (r && r.c < q.eps && (t - last.t > q.mid * GAP || many && r.s <= last.s + (last.t - last.s) * .3) && (!q.hit || r.c < q.hit.c) && sung(q, r.s, t) >= SUNG) q.hit = r; }
    };
    const ears = (q, f) => { for (const e of [q.clean, q.noisy]) e?.ms.forEach(f); };
    const done = back => {
      const own = P[me.want], cost = q => q.hit.c - (q === own ? LEAN : 0), L = P.filter(q => q.hit).sort((a, b) => cost(a) - cost(b)), w = L[0], h = w.hit, over = L.find(q => q.hit.s <= last.s + (last.t - last.s) * .3 && q.hit.c < last.c + .25), oc = over?.hit.c;
      for (const q of P) { const long = q !== w && q.mid > (h.t - h.s) * 1.2; ears(q, m => m.clear(h.t - back, long ? h.s + (h.t - h.s) * .3 : -1)); q.hit = null; }
      if (over) { // already counted once. If the longer one fits clearly better, it was that one all along
        const u = P.indexOf(over), fix = many && u !== last.w && oc < last.c - FIX; last = { s: last.s, t: h.t, c: Math.min(oc, last.c), w: fix ? u : last.w, own: fix ? over === own : last.own };
        if (fix) onHit({ ...h, w: u, fix: true }); return;
      }
      if (h.s < last.t - 4 && many) return;
      // the end of the chant they are on, such as "har har mahadev", can itself be another of their chants
      if (own && w !== own && last.own && h.s < last.s + own.mid * TAIL) return;
      last = { s: h.s, t: h.t, c: h.c, own: w === own, w: P.indexOf(w) }; onHit({ ...h, w: P.indexOf(w) });
    };
    // the beginning of the chant they are on can be another of their chants too, so that one waits until theirs could be over
    const wait = f => { const o = P[me.want]; return o && f !== o && !o.hit && o.mid > f.mid * 1.2 && t - f.hit.s < o.mid * LONG; };
    const first = () => P.reduce((a, q) => q.hit && (!a || q.hit.t < a.hit.t) ? q : a, null);
    me.feed = bands(fr => {
      onLevel?.(fr.db, fr.on); if (!fr.on) { if (++quiet === 20 && first()) { done(0); tune(fr); } else if (quiet === 25 && fr.top > 1e-6) tune(fr); return; } quiet = 0;
      if (++voiced === 12 || voiced % 250 === 0 && !first()) tune(fr);
      const w = P.find(q => q.next && !q.hit); if (w) { w.noisy = ear(w.print, w.next); w.next = null; }
      V[++t & 1023] = fr.vo; for (const q of P) { hear(q, q.clean, fr); if (q.noisy) hear(q, q.noisy, fr); }
      const f = first(); if (f && t - f.hit.t >= Math.max(5, f.mid * .12) && !wait(f)) { done(2); tune(fr); }
    });
    return me;
  }

  /* Which of several chants the person is on. They go in their own order, one mala each, and nobody touches the phone. A single chant that sounds like
     another one still belongs to the one they are on. Only when another keeps coming has the person moved on, and then it gets its chants back.
     hit(w) gives how many of the chants before this one belong to w, or 0 while nothing changed. fix(w) says the chant just counted was w after all. */
  function follow(at) {
    let sc = {}, n = {}, sure = false, was = null; const me = { at, go(i) { me.at = i; sc = {}; n = {}; sure = false; was = null; }, fix(w) {
      if (!was || was.at !== me.at) return 0; ({ sc, n, sure } = was); const k = me.hit(w); return me.at !== was.at ? k + 1 : 0;
    }, hit(w) {
      was = { at: me.at, sc: { ...sc }, n: { ...n }, sure };
      if (w === me.at) { sure = true; for (const j in sc) if (--sc[j] <= 0) { delete sc[j]; delete n[j]; } return 0; }
      sc[w] = (sc[w] || 0) + 1; for (const j in sc) n[j] = (n[j] || 0) + 1;
      if (sc[w] < (sure ? MOVE : 3)) return 0; const k = n[w] - 1; me.at = w; sc = {}; n = {}; sure = true; return k;
    } }; return me;
  }
  root.Voice = { RATE, bands, learn, gather, listener, follow, fit };
})(typeof window !== 'undefined' ? window : globalThis);
