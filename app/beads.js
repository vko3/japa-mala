// Mala beads, drawn for this app: rudraksha, tulsi wood, sphatik, red sandalwood and lotus seed. Which bead goes with which deity follows common custom.
(function () {
  // main colour, light side, dark side, lines; then the same when not chanted yet; then thread and tassel
  const M = {
    rudraksha: ['Rudraksha', '#b8622f', '#efab6c', '#64300f', '#3f1a0a', '#6a3a20', '#905a38', '#381b0d', '#210f07', '#c2261d'],
    tulsi: ['Tulsi', '#e6c084', '#fff0cd', '#a57c46', '#8a6134', '#937a52', '#b59b70', '#5b482b', '#463518', '#e8a01c'],
    sphatik: ['Sphatik (crystal)', '#dcecf5', '#ffffff', '#8fb3c9', '#ffffff', '#758d9c', '#9db3c0', '#465965', '#b4c7d2', '#f4f1ea'],
    chandan: ['Red sandalwood', '#d23c2f', '#ff9377', '#7c1711', '#7d1b15', '#812720', '#a84539', '#47110d', '#360d0a', '#d9a21b'],
    kamal: ['Lotus seed', '#9a9270', '#e2dab8', '#4b4630', '#24210f', '#403e33', '#686453', '#1d1c15', '#0e0d09', '#e06a8a'] };
  const BY = { trishul: 'rudraksha', chakra: 'tulsi', flute: 'tulsi', bow: 'tulsi', shankh: 'tulsi', lotus: 'kamal', veena: 'sphatik', eyes: 'chandan', hand: 'chandan', face: 'chandan', lion: 'chandan', ganesh: 'chandan', gada: 'chandan' };
  const bumpy = (n, r, d) => { let o = ''; for (let i = 0; i <= n * 2; i++) { const a = i * Math.PI / n, q = i % 2 ? r : r - d; o += (i ? 'L' : 'M') + (q * Math.cos(a)).toFixed(2) + ' ' + (q * Math.sin(a)).toFixed(2); } return o + 'Z'; };
  // one bead of radius 10 round 0,0. s: 1 chanted, 0 not yet
  function bead(k, s, id) {
    const c = M[k].slice(s ? 1 : 5, s ? 5 : 9), g = `<radialGradient id="${id}" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="${c[1]}"/><stop offset=".42" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`, f = `fill="url(#${id})"`, l = (d, w, o = 1) => `<path d="${d}" fill="none" stroke="${c[3]}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
    const art = {
      // knobbly seed with its mukhi lines running from pole to pole
      rudraksha: `<path d="${bumpy(15, 10.2, 1.5)}" ${f}/>${l('M0-9.400L-1-5L.8-1L-.8 4L0 9.400M-5.400-7.600L-6.600-3L-5.200 1L-6.400 4.500L-5 8M5.400-7.600L6.600-3L5.200 1L6.400 4.500L5 8', 1.5)}<g fill="${c[1]}" opacity=".55"><circle cx="-3.100" cy="-4.600" r="1.150"/><circle cx="2.900" cy="-4.800" r="1"/><circle cx="-3" cy="1" r="1.100"/><circle cx="2.900" cy="1.200" r="1"/><circle cx="-2.700" cy="5.600" r=".9"/></g>`,
      // turned wood, a little barrel with its rings
      tulsi: `<rect x="-9.400" y="-8.800" width="18.800" height="17.600" rx="5.500" ${f}/>${l('M-4.500-8.300Q-6 0-4.500 8.300M4.500-8.300Q6 0 4.500 8.300', 1.500, .75)}<ellipse cx="-.6" cy="-4.800" rx="2.800" ry="1.500" fill="${c[1]}" opacity=".8"/>`,
      sphatik: `<circle r="9.700" ${f} opacity=".93"/><path d="M-6.800 3.800A8 8 0 0 0 5.200 6.200" fill="none" stroke="${c[3]}" stroke-width="1.800" stroke-linecap="round" opacity=".8"/><circle cx="-3.400" cy="-4" r="2.700" fill="${c[1]}" opacity=".95"/>`,
      chandan: `<circle r="9.700" ${f}/>${l('M-8-5Q-2-3 0-7.500M-9.200 1Q-1-1 8.800-2.400M-7.400 5.800Q1 3 8.200 4.400', .9, .55)}<circle cx="-3.200" cy="-4.200" r="2.100" fill="${c[1]}" opacity=".6"/>`,
      // a long smooth seed, threaded end to end, with its dark tip
      kamal: `<ellipse rx="10.200" ry="7.600" ${f}/>${l('M9.600 0H6.800', 3)}${l('M-7 3.600Q0 6.200 6 4', .9, .5)}<ellipse cx="-2.800" cy="-3" rx="3" ry="1.400" fill="${c[1]}" opacity=".75"/>` }[k];
    return g + art;
  }
  window.BEADS = { list: Object.fromEntries(Object.entries(M).map(([k, m]) => [k, m[0]])), of: s => BY[s] || 'rudraksha', thread: k => M[k][9],
    defs: k => [0, 1].map(s => `<symbol id="bd${s}" viewBox="-11 -11 22 22" overflow="visible">${bead(k, s, 'bg' + s)}</symbol>`).join(''),
    svg: k => `<svg viewBox="-34 -13 68 26" aria-hidden="true"><path d="M-34 0H34" stroke="${M[k][9]}" stroke-width="2"/>${[-22, 0, 22].map((x, i) => `<g transform="translate(${x} 0)">${bead(k, 1, 'pv' + k + i)}</g>`).join('')}</svg>` };
})();
