// Web preview only, never in the phone app: shows the phone's Settings page with its switches. Nothing rings here, and the page says so.
(() => {
  document.documentElement.classList.add('native');
  const el = i => document.getElementById(i), on = k => !!S.meta.set[k];
  const SW = [['rday', 'nday', 'nDaily', 'Daily reminder'], ['reve', 'neve', 'nEve', 'Remind me again if I haven\'t finished'], ['rek', 'nek', 'nEk', 'Ekadashi reminders'], ['rfe', 'nfe', 'nFe', 'Festival reminders']];
  const more = document.createElement('div'); more.id = 'rmore'; el('reveb').querySelector('[data-conch]').before(more);
  for (const [b, n, k, name] of SW) {
    const e = el(b), p = document.createElement('p'); p.id = n; p.className = 'nxt'; e.className = 'sw'; e.setAttribute('role', 'switch'); e.innerHTML = '<span>' + name + '</span><i></i>';
    if (b === 'rday') el('rdayb').before(e, p); else if (b === 'reve') el('again').prepend(e, p); else more.append(e, p);
    e.onclick = () => { const y = !on(k); setMeta(m => { m.set[k] = y ? 1 : 0; if (k === 'nDaily' && !y) m.set.nEve = 0; }); show(); };
  }
  const note = document.createElement('p'); note.className = 'nxt'; note.innerHTML = '<span class="warn">This is a preview. Reminders ring only in the phone app.</span>'; el('rday').before(note);
  function show() {
    const o = S.meta.set, say = (id, y, f) => { const h = y ? '<span class="on">On.</span> ' + f() : 'Off', e = el(id); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } };
    const ring = (t, eve) => () => { const n = nextRing(t, eve); return (n.why ? '<span class="warn">' + n.why + '</span> ' : '') + '<span class="to">' + n.text + '</span>'; };
    for (const [b, , k] of SW) el(b).setAttribute('aria-checked', on(k));
    say('nday', o.nDaily, ring(o.rtime || '06:00')); say('neve', o.nEve, ring(o.etime || '20:00', true)); el('again').hidden = !o.nDaily && !o.nEve; el('agt').hidden = !o.nEve;
    say('nek', o.nEk, () => 'At about 8 pm the evening before each Ekadashi.'); say('nfe', o.nFe, () => 'At about 6 pm the evening before each festival.');
  }
  for (const id of ['rtime', 'etime']) el(id).addEventListener('change', () => { show(); if (el(id).value) savedNote(id); });
  el('rdays').addEventListener('click', show); document.querySelector('nav [data-v=settings]').addEventListener('click', show);
  el('rplay').onclick = () => { const k = S.meta.set.nsound; if (k === 'conch' || k === 'bell') el('hconch').click(); el('rtm').textContent = k === 'phone' ? 'On the phone, this plays the phone\'s own sound.' : k === 'none' ? 'You chose no sound, so reminders only vibrate.' : 'On the phone it plays at the alarm volume.'; };
  el('rtest').onclick = () => { el('rtm').textContent = 'On the phone, a test reminder comes 1 minute after you press this.'; };
  el('rbat').onclick = () => { el('rtm').textContent = 'On the phone, this opens the battery page for the app.'; };
  el('rchk').innerHTML = '<p class="sm dim msg">On the phone, anything that could stop a reminder shows here, with a Fix button.</p>';
  el('wadd').onclick = () => { el('wmsg').textContent = 'On the phone, this puts the widget on your Home screen.'; };
  const t = setInterval(() => { if (S.meta) show(); }, 1000); setTimeout(() => clearInterval(t), 15000);
})();
