// Shared by phone.mjs and person.mjs: talks to the virtual phone and to the app's own page.
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
export const state = { bad: 0 };
const PKG = 'com.japasadhana.mala', OUT = process.env.OUT || 'phone-test'; mkdirSync(OUT, { recursive: true }); writeFileSync(OUT + '/result.txt', '');
const sh = c => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 5e7 }); } catch (e) { return (e.stdout || '') + (e.stderr || ''); } };
const adb = c => sh('adb shell ' + JSON.stringify(c)), wait = ms => new Promise(r => setTimeout(r, ms));
const log = t => { console.log(t); appendFileSync(OUT + '/result.txt', t + '\n'); };
const ok = (n, c, x = '') => { if (!c) state.bad++; log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' -> ' + String(x).slice(0, 400))); };
const pic = n => sh(`adb exec-out screencap -p > ${OUT}/${n}.png`);
let ws, id = 0; const pend = new Map();
let hung = 0; const hangs = () => hung;
async function attach() {
  for (let i = 0; i < 40; i++) {
    const pid = adb('pidof ' + PKG).trim(); if (pid) { sh(`adb forward tcp:9222 localabstract:webview_devtools_remote_${pid}`); try { const l = await (await fetch('http://127.0.0.1:9222/json')).json(), p = l.find(x => x.type === 'page' && x.url.includes('localhost')); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)?.(d.result); pend.delete(d.id); } }; for (let k = 0; k < 30; k++) { if (await js("!!document.querySelector('.n')&&document.readyState==='complete'")) return; await wait(500); } } } catch (e) {} }
    if (i % 8 === 7 && await tapText(/^wait$/i, 1)) { hung++; log('     the phone said the app is not responding; pressed Wait'); }
    await wait(1000);
  } throw new Error('app did not open: ' + sh('adb logcat -d -t 80'));
}
const js = e => new Promise((r, j) => { const n = ++id; pend.set(n, x => r(x?.result?.value)); ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression: e, awaitPromise: true, returnByValue: true, userGesture: true } })); setTimeout(() => r(undefined), 15000); });
const click = s => js(`document.querySelector(${JSON.stringify(s)}).click()`), text = s => js(`document.querySelector(${JSON.stringify(s)}).textContent`);
const open = async () => { const o = adb(`am start -W -n ${PKG}/.MainActivity`); try { await attach(); } catch (e) { const why = sh('adb logcat -d -b all').split('\n').filter(l => /Killing \d+:com\.japasadhana/.test(l)).at(-1) || ''; if (/in dying proc com\.google\.android\.gms/.test(why)) { log('     closed by Android because Google Play services restarted; opened again'); adb(`am start -W -n ${PKG}/.MainActivity`); await attach(); await wait(1500); return; } log('     am start said: ' + o.replace(/\s+/g, ' ')); log(sh('adb logcat -d -b all').split('\n').filter(l => /japasadhana|FATAL|am_(kill|proc_died|crash|anr)|WebViewFactory/.test(l) && !/AppsFilter/.test(l)).slice(-60).map(l => '     ' + l.slice(0, 260)).join('\n')); throw e; } await wait(1500); if (!(await front())) log('     another window stayed over the app'); };
// the app has the screen: no 'Home screen isn't responding' window over it
const front = async () => { for (let i = 0; i < 20; i++) { if (adb('dumpsys window | grep mCurrentFocus').includes(PKG)) return true; await tapText(/^wait$/i, 1); await wait(1500); } return false; };
const stop = async () => { try { ws.close(); } catch (e) {} adb('am force-stop ' + PKG); await wait(800); };

// presses a button of the phone itself (save screen, widget question), found by its text
const tapText = async (re, n = 8) => { for (let i = 0; i < n; i++) { adb('uiautomator dump /sdcard/ui.xml'); const x = adb('cat /sdcard/ui.xml'), l = [...x.matchAll(/<node [^>]*>/g)].map(m => m[0]).filter(e => re.test((/ text="([^"]*)"/.exec(e) || [])[1] || '') || re.test((/content-desc="([^"]*)"/.exec(e) || [])[1] || '')), b = l.length && /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(l.at(-1)); if (b) { adb(`input tap ${(+b[1] + +b[3]) >> 1} ${(+b[2] + +b[4]) >> 1}`); return true; } await wait(1000); } return false; };
// the page starts under the phone's status bar, so a place in the page is this much lower on the glass
let below = null; const top = async () => { if (below !== null) return below; for (let i = 0; i < 5; i++) { adb('uiautomator dump /sdcard/ui.xml'); const m = /<node [^>]*class="android\.webkit\.WebView"[^>]*bounds="\[\d+,(\d+)\]/.exec(adb('cat /sdcard/ui.xml')); if (m) return below = +m[1]; await wait(1500); } const f = /type=statusBars frame=\[0,0\]\[\d+,(\d+)\]/.exec(adb('dumpsys window')); if (f) return below = +f[1]; log('     could not find where the page starts'); return 0; };
// a real finger on something in the app's page: scrolls to it, then taps where it is on the glass. Finds what is really on top there
const spot = async s => { const r = await js(`(async()=>{const e=${s.startsWith('=') ? `[...document.querySelectorAll('button,summary')].filter(x=>x.offsetParent&&x.textContent.trim()===${JSON.stringify(s.slice(1))}).at(-1)` : `document.querySelector(${JSON.stringify(s)})`};if(!e)return '';let b=e.getBoundingClientRect();if(b.top<60||b.bottom>innerHeight-90){e.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,350));b=e.getBoundingClientRect()}const x=b.left+b.width/2,y=b.top+b.height/2,t=document.elementFromPoint(x,y);return JSON.stringify([x*devicePixelRatio,y*devicePixelRatio,!!t&&(e.contains(t)||t.contains(e)),(t?(t.id||t.tagName)+' in '+(t.closest('[id]')||{}).id:'nothing')+' at '+Math.round(x)+','+Math.round(y)+' of '+innerWidth+','+innerHeight+', app moved '+document.querySelector('#app').scrollTop])})()`); return r ? JSON.parse(r) : null; };
const tap = async (s, ms = 700) => { let p = await spot(s); if (!p) { ok('can find ' + s, false); return; } if (!p[2]) { log('     over ' + s + ': ' + p[3]); await wait(2000); p = await spot(s) || p; if (!p[2]) ok('nothing covers ' + s, false, p[3]); } adb(`input tap ${Math.round(p[0])} ${Math.round(p[1] + await top())}`); await wait(ms); };
const taps = async n => { const p = await spot('#cnt'), at = `input tap ${Math.round(p[0])} ${Math.round(p[1] + await top())}; sleep 0.15; `; for (let k = 0; k < n; k += 20) adb(at.repeat(Math.min(20, n - k))); await wait(1500); };
const type = async (s, t) => { await tap(s); await js(`(()=>{const e=document.querySelector(${JSON.stringify(s)});e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))})()`); adb('input text ' + t); await wait(500); for (let i = 0; i < 3 && !(await js(`document.querySelector(${JSON.stringify(s)}).value`)); i++) { log('     nothing arrived in ' + s + ', focus was on ' + await js('document.activeElement.id||document.activeElement.tagName') + '; typed again'); await tap(s, 1500); adb('input text ' + t); await wait(1000); } if (/mInputShown=true/.test(adb('dumpsys input_method'))) adb('input keyevent KEYCODE_BACK'); await wait(700); };
const unlock = async () => { adb('input keyevent KEYCODE_WAKEUP'); await wait(600); adb('wm dismiss-keyguard'); await wait(900); };
const shut = () => { try { ws.close(); } catch (e) {} };
export { hangs, PKG, OUT, sh, adb, wait, log, ok, pic, attach, js, click, text, open, stop, tapText, top, spot, tap, taps, type, unlock, shut };
