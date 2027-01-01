// Five pictures the owner made (1 Jan 2027), in flat shapes, for the top of the gallery. The pictures are in gods/ and only the chosen one is loaded.
// The owner's layout: the whole figure on top, the mala under it, nothing in front of the figure (`full`, class darshan in index.html).
// Each picture is 1290 wide with soft sides, so its middle 1000 are 400 units. data-fit="crown seat": place() in app.js puts the crown
// under the mantra and the seat above the mala. In a wide, low window the whole picture stands beside the mala (class side): data-side is
// the part of it that fills the height, and another file if that window needs one. data-fade hides what would lie behind the mala.
(function () {
  const god = (file, h, top, low, dark, side, over = '') => () => `<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dark}" stop-opacity="0"/><stop offset=".75" stop-color="${dark}" stop-opacity=".9"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>
    <rect width="400" height="860" fill="${dark}"/><g data-fit="${top} ${low}" data-side="${side}" transform="translate(0 ${120 - top})"><image href="gods/${file}.webp" x="-58" y="-84" width="516" height="${(h + 270) * .4}"/>${over}</g>
    <rect width="400" height="110" fill="url(#t)"/><g data-fade="" transform="translate(0 430)"><rect width="400" height="90" fill="url(#b)"/><rect y="89" width="400" height="800" fill="${dark}"/></g>`;
  // the name of Shri Ram in glowing rings around Hanuman ji, from the older drawing (the owner's choice: His calm portrait with that energy). None lie over Him
  const ring = (r, z, c, o) => { const n = Math.round(2 * Math.PI * r / (z * 2.050)); return [...Array(n)].map((_, i) => { const a = i * 2 * Math.PI / n, x = r * Math.sin(a), y = -r * Math.cos(a); return y > -14 && Math.abs(x) < 104 + Math.max(0, y) * .5 ? '' : `<text transform="rotate(${(i * 360 / n).toFixed(1)} 200 300)" x="200" y="${300 - r}" font-size="${z}" font-weight="700" text-anchor="middle" fill="${c}" opacity="${o}" font-family="'Noto Sans Devanagari',sans-serif">राम</text>`; }).join(''); };
  const RAM = `<defs><radialGradient id="r" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="330" gradientTransform="translate(200 385) scale(1 1.5)"><stop offset=".19" stop-color="#3a1206" stop-opacity="0"/><stop offset=".34" stop-color="#3a1206" stop-opacity=".5"/><stop offset="1" stop-color="#240a04" stop-opacity=".66"/></radialGradient></defs><rect x="-800" y="-900" width="2000" height="2800" fill="url(#r)"/>` + [[82, 10, .8], [102, 12, .9], [126, 14, .95], [154, 17, .95], [187, 20, .9], [225, 24, .8], [269, 28, .65]].map(([r, z, o], i) => ring(r, z, i % 2 ? '#ffd27a' : '#ffb04e', o)).join('');
  const T = [
    { group: 'shiva', id: 'shivaji', name: 'Bhagwan Shiva and the Shivling', bg: '#16233b', ac: '#8fd0ff', acInk: '#04223a', disc: ['#f6f3e8', '#c8d6e4'], ink: '#14263e', bead: '#6b4a3c', lit: '#e8f5ff', full: true, svg: god('shiva', 1500, 37, 345, '#101b30', '0 600') },
    { group: 'vishnu', id: 'vishnuji', name: 'Bhagwan Vishnu', bg: '#111a42', ac: '#ffcb57', acInk: '#2d1b00', disc: ['#fff3cc', '#f7c866'], ink: '#23234f', bead: '#8a6a44', lit: '#fff0b8', full: true, svg: god('vishnu', 699, 30, 268, '#080c22', '0 600 vishnu-tall') },
    { group: 'maa', id: 'adishakti', name: 'Maa Adi Shakti', bg: '#45101a', ac: '#ffc65a', acInk: '#331400', disc: ['#fff1cf', '#ffb878'], ink: '#5a0f1c', bead: '#7a2f2c', lit: '#ffeab8', full: true, svg: god('maa', 1500, 49, 385, '#160a0c', '0 600') },
    { group: 'ganesh', id: 'ganeshji', name: 'Ganesh ji on the lotus', bg: '#3a2418', ac: '#ffcf5e', acInk: '#331a00', disc: ['#fff4cf', '#ffc46c'], ink: '#5a1c0c', bead: '#7a3f28', lit: '#fff0bd', full: true, svg: god('ganesh', 1500, 49, 480, '#1d120b', '0 600') },
    { group: 'hanuman', id: 'hanumanji', name: 'Hanuman ji in golden clouds', bg: '#3d1d14', ac: '#ffb05a', acInk: '#331a00', disc: ['#fff1d4', '#f2b878'], ink: '#4a1a0c', bead: '#6e3425', lit: '#ffe6b0', full: true, svg: god('hanuman', 1780, 234, 545, '#1a0d08', '130 650', RAM) }
  ];
  T.forEach(w => window.WRAP(w));
  window.WALLS.unshift(...T);
})();
