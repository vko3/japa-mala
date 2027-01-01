// Chooses each of the five pictures on the virtual phone, chants a few times and takes a picture (run by look.sh)
import { execSync } from 'node:child_process';
const wait = ms => new Promise(r => setTimeout(r, ms)), t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page'), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let n = 0; const js = e => new Promise(r => { const id = ++n, f = m => { const d = JSON.parse(m.data); if (d.id === id) { ws.removeEventListener('message', f); r(d.result?.result?.value ?? JSON.stringify(d)); } }; ws.addEventListener('message', f); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: e, returnByValue: true } })); });
console.log(await js("document.querySelectorAll('#sheet:not([hidden]) .mn').length + ' mantras offered'")); await js("document.querySelectorAll('#sheet .mn')[1]?.click()"); await wait(800); await js("document.querySelector('#sk-s')?.click()"); await wait(800);
for (const w of ['shivaji', 'shivlingji', 'mahakaalji', 'bhairavji', 'vishnuji', 'adishakti', 'ganeshji', 'shivparvati', 'dashavatarji', 'dashavatarbal', 'panchmukhiji', 'ramji', 'krishnaji', 'lakshmiji', 'saraswatiji', 'radhaji', 'ardhanari', 'ashtalakshmi', 'ramdarbar', 'radhakrishna', 'lakshminarayan', 'venkateshwara', 'kalima', 'hanumanji', 'hanumanvan', 'kailash', 'kashi', 'tirupati']) {
  await js(`(()=>{document.querySelector('nav [data-v=settings]').click();const m=document.querySelector('#wmore');if(!m.hidden)m.click();document.querySelector('#walls [data-w=${w}]').click();document.querySelector('nav [data-v=japa]').click()})()`); await wait(2500);
  const [x, y] = JSON.parse(await js("(()=>{const t=document.querySelector('#mala').getScreenCTM(),d=devicePixelRatio;return JSON.stringify([(t.e+t.a*180)*d,(t.f+t.d*172)*d])})()")), a = +await js("document.querySelector('#cnt').textContent");
  for (let i = 0; i < 4; i++) { execSync(`adb shell input tap ${Math.round(x)} ${Math.round(y)}`); await wait(350); }
  const b = +await js("document.querySelector('#cnt').textContent"); console.log(b - a === 4 ? 'PASS' : 'FAIL', w, a, 'to', b, await js("document.querySelectorAll('#mbeads .bd2').length + ' beads, picture ' + (document.querySelector('[data-fit] image') ? 'there' : 'missing')")); execSync(`adb exec-out screencap -p > look-${w}.png`);
}
ws.close();
