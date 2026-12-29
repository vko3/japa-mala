/* Hindi menus. The app is written in English and this file puts Hindi on screen in its place, so there is one set of code for both.
   One line for each piece of text: English = Hindi. {} stands for any text (put into Hindi too when it can be), # for a number, and $1 $2 say where they go.
   Mantras, names people type and anything marked data-notr are left alone. test/hindi.py opens every screen and lists text that has no Hindi yet. */
(function () {
  const TEXT = `
Settings = सेटिंग
`;
  const exact = new Map(), pats = [], num = '([\\d.,]+)';
  for (const line of TEXT.trim().split('\n')) {
    const i = line.indexOf(' = '); if (i < 0) continue; const en = line.slice(0, i), hi = line.slice(i + 3); if (!/[{#]/.test(en)) { exact.set(en, hi); continue; }
    pats.push([new RegExp('^' + en.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\}/g, '(.+?)').replace(/#/g, num) + '$'), hi, en.replace(/\{\}/g, '').length]);
  }
  pats.sort((a, b) => b[2] - a[2]); const miss = new Set(), memo = new Map();
  function look(t) {
    if (!/[A-Za-z]/.test(t)) return t; const k = t.replace(/\u00a0/g, ' '); if (exact.has(k)) return exact.get(k); if (memo.has(k)) return memo.get(k);
    let out = null; for (const [re, hi] of pats) { const m = re.exec(k); if (m) { out = hi.replace(/\$(\d)/g, (_, n) => look(m[n])); break; } }
    if (out === null) { miss.add(k); out = t; } if (memo.size > 3000) memo.clear(); memo.set(k, out); return out;
  }
  let on = false; const T = t => { if (!on || typeof t !== 'string') return t; const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(t); return m[2] ? m[1] + look(m[2]) + m[3] : t; };
  // screen text: remembers the English of each piece, so switching back is instant
  const was = new WeakMap(), put = new WeakMap(), ATTR = ['aria-label', 'placeholder', 'title'], SKIP = 'script,style,textarea,[data-notr],.hi:not(section)';
  const node = n => { if (put.get(n) === n.nodeValue) return; const p = n.parentElement; if (!p || p.closest(SKIP)) return; const h = T(n.nodeValue); if (h !== n.nodeValue) { was.set(n, n.nodeValue); put.set(n, h); n.nodeValue = h; } };
  const attrs = e => { if (e.closest('[data-notr]')) return; for (const a of ATTR) { const v = e.getAttribute(a); if (!v) continue; const q = e['_' + a]; if (q && q[1] === v) continue; const h = T(v); if (h !== v) { e['_' + a] = [v, h]; e.setAttribute(a, h); } } };
  function walk(r) { if (r.nodeType === 3) return node(r); if (r.nodeType !== 1) return; attrs(r); r.querySelectorAll('[aria-label],[placeholder],[title]').forEach(attrs); const w = document.createTreeWalker(r, 4); let n; while ((n = w.nextNode())) node(n); }
  function back(r) { const w = document.createTreeWalker(r, 5); let n; while ((n = w.nextNode())) { if (n.nodeType === 3) { if (put.get(n) === n.nodeValue) { n.nodeValue = was.get(n); put.delete(n); } } else for (const a of ATTR) { const q = n['_' + a]; if (q) { if (n.getAttribute(a) === q[1]) n.setAttribute(a, q[0]); delete n['_' + a]; } } } }
  const eye = new MutationObserver(l => { for (const m of l) m.type === 'childList' ? m.addedNodes.forEach(walk) : m.type === 'attributes' ? attrs(m.target) : node(m.target); });
  window.HINDI = { get on() { return on; }, T, miss, set(v) { if (v === on) return; on = v; document.documentElement.lang = v ? 'hi' : 'en'; eye.disconnect(); if (v) { walk(document.body); eye.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR }); } else back(document.body); } };
})();
