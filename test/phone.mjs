// Runs the installed app on an Android emulator and checks it the way a person would use it.
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
const PKG = 'com.japasadhana.mala', OUT = 'phone-test'; mkdirSync(OUT, { recursive: true }); writeFileSync(OUT + '/result.txt', '');
const sh = c => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 5e7 }); } catch (e) { return (e.stdout || '') + (e.stderr || ''); } };
const adb = c => sh('adb shell ' + JSON.stringify(c)), wait = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const log = t => { console.log(t); appendFileSync(OUT + '/result.txt', t + '\n'); };
const ok = (n, c, x = '') => { if (!c) bad++; log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' -> ' + String(x).slice(0, 400))); };
const pic = n => sh(`adb exec-out screencap -p > ${OUT}/${n}.png`);
let ws, id = 0; const pend = new Map();
async function attach() {
  for (let i = 0; i < 40; i++) {
    const pid = adb('pidof ' + PKG).trim(); if (pid) { sh(`adb forward tcp:9222 localabstract:webview_devtools_remote_${pid}`); try { const l = await (await fetch('http://127.0.0.1:9222/json')).json(), p = l.find(x => x.type === 'page' && x.url.includes('localhost')); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)?.(d.result); pend.delete(d.id); } }; for (let k = 0; k < 30; k++) { if (await js("!!document.querySelector('.n')&&document.readyState==='complete'")) return; await wait(500); } } } catch (e) {} }
    await wait(1000);
  } throw new Error('app did not open: ' + sh('adb logcat -d -t 80'));
}
const js = e => new Promise((r, j) => { const n = ++id; pend.set(n, x => r(x?.result?.value)); ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression: e, awaitPromise: true, returnByValue: true, userGesture: true } })); setTimeout(() => r(undefined), 15000); });
const click = s => js(`document.querySelector(${JSON.stringify(s)}).click()`), text = s => js(`document.querySelector(${JSON.stringify(s)}).textContent`);
const open = async () => { adb(`am start -W -n ${PKG}/.MainActivity`); await attach(); await wait(1500); };
const stop = async () => { try { ws.close(); } catch (e) {} adb('am force-stop ' + PKG); await wait(800); };

// presses a button of the phone itself (save screen, widget question), found by its text
const tapText = async (re, n = 8) => { for (let i = 0; i < n; i++) { adb('uiautomator dump /sdcard/ui.xml'); const x = adb('cat /sdcard/ui.xml'), l = [...x.matchAll(/<node [^>]*>/g)].map(m => m[0]).filter(e => re.test((/ text="([^"]*)"/.exec(e) || [])[1] || '') || re.test((/content-desc="([^"]*)"/.exec(e) || [])[1] || '')), b = l.length && /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(l.at(-1)); if (b) { adb(`input tap ${(+b[1] + +b[3]) >> 1} ${(+b[2] + +b[4]) >> 1}`); return true; } await wait(1000); } return false; };

try {
  adb('settings put global hide_error_dialogs 1'); adb('am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS'); await wait(20000); sh('adb logcat -c'); await open(); pic('01-first-open');
  ok('first open asks for a mantra', await js("!document.querySelector('#sheet').hidden"));
  log('     WebView ' + await js('navigator.userAgent.match(/Chrome.[0-9]+/)[0]') + ', screen ' + await js('innerWidth+"x"+innerHeight'));
  await click('.mn'); await wait(300); pic('02-sankalp'); await click('#sk-s'); await js("for(let i=0;i<112;i++)document.querySelector('#tap').click()"); await wait(3500); pic('03-japa');
  ok('112 counted', await text('#n-today') === '112', await text('#n-today'));
  const r = JSON.parse(await js("(()=>{const q=s=>document.querySelector(s).getBoundingClientRect();return JSON.stringify([q('#mname').top,innerHeight-q('nav button').bottom,getComputedStyle(document.querySelector('nav')).paddingBottom,getComputedStyle(document.querySelector('#v-japa')).paddingTop])})()")); log('     edges ' + r);
  ok('fonts are bundled', await js("[...document.fonts].filter(f=>f.status==='loaded').length>2"));
  // a real finger tap at the middle of the mala
  const p = JSON.parse(await js("(()=>{const b=document.querySelector('#cnt').getBoundingClientRect();return JSON.stringify([(b.left+b.width/2)*devicePixelRatio,(b.top+b.height/2)*devicePixelRatio])})()")); adb(`input tap ${Math.round(p[0])} ${Math.round(p[1])}`); await wait(2500); ok('a real tap counts once', await text('#n-today') === '113', await text('#n-today'));
  // taps beside the mala, in the corner of its area, and a swipe across it must not count
  const side = JSON.parse(await js("(()=>{const t=document.querySelector('#tap').getBoundingClientRect(),d=devicePixelRatio;return JSON.stringify([(t.left+8)*d,(t.top+12)*d,(t.right-8)*d,(t.top+t.height/2)*d])})()")).map(Math.round); adb(`input tap ${side[0]} ${side[1]}`); await wait(600); adb(`input tap ${side[2]} ${side[1]}`); await wait(600); adb(`input swipe ${side[0] + 200} ${side[3]} ${side[2] - 200} ${side[3]} 250`); await wait(1200); ok('taps beside the mala and swipes do not count', await text('#n-today') === '113', await text('#n-today'));
  await stop(); await open(); ok('count is there after closing the app', await text('#n-today') === '113', await text('#n-today'));
  for (const v of ['panchang', 'vrat', 'history', 'settings']) { await click(`nav [data-v=${v}]`); await wait(900); pic('04-' + v); }
  // reminders. Today's is skipped once the sankalp is done, so check that first, then leave the mala unfinished
  const MSG = /Ready to connect to the divine|Time for your japa|Your mala is waiting|A quiet moment for you|Begin with the divine name|Come, sit for a while|Pause and remember/;
  await js("for(let i=0;i<10;i++)document.querySelector('#undo').click()");
  adb(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`); adb(`appops set ${PKG} SCHEDULE_EXACT_ALARM allow`);
  const [h, m] = adb('date +%H:%M').trim().split(':').map(Number), q = h * 60 + m + 2, at = String(Math.floor(q / 60) % 24).padStart(2, '0') + ':' + String(q % 60).padStart(2, '0');
  await js(`(()=>{const e=document.querySelector('#rtime');e.value='${at}';e.dispatchEvent(new Event('change'))})()`); await click('#rday'); await wait(2500); ok('daily reminder accepted', /reminded every day/.test(await text('#rmsg')), await text('#rmsg'));
  await click('#reve'); await wait(3000); ok('evening check accepted', /check every day/.test(await text('#rmsg')), await text('#rmsg')); await click('#rek'); await wait(4000); ok('Ekadashi reminders accepted', /next 1[0-2] Ekadashis/.test(await text('#rmsg')), await text('#rmsg'));
  const al = adb('dumpsys alarm').split('\n').filter(l => /RTC|ELAPSED/.test(l) && l.includes(PKG)).length; ok('phone holds the alarms', al >= 100, al);
  adb('input keyevent KEYCODE_HOME'); let n = ''; for (let i = 0; i < 40; i++) { await wait(5000); n = adb('dumpsys notification --noredact'); if (MSG.test(n)) break; } ok('reminder arrives while the app is in the background', MSG.test(n)); ok('reminder comes on the conch channel, with its sound', /channel=japa-conch/.test(n) && /mId='japa-conch'[\s\S]{0,700}raw\/conch/.test(n), n.split('\n').filter(l => /japa-conch/.test(l)).join(' ')); adb('cmd statusbar expand-notifications'); await wait(1500); pic('05-reminder'); adb('cmd statusbar collapse');
  await stop(); await open(); await js("for(let i=0;i<10;i++)document.querySelector('#tap').click()"); await wait(2500);
  // diya, back button
  await click('#dopen'); await wait(400); pic('06-diya-choose'); await click('#dgo'); await wait(7500); pic('07-diya-lit'); ok('screen stays on for the diya', /KEEP_SCREEN_ON/.test(adb('dumpsys window windows | grep -A25 ' + PKG)), 'no flag');
  const back = async () => { adb('input keyevent KEYCODE_BACK'); await wait(1200); }; await back(); await back(); ok('back button closes the diya', await js("document.querySelector('#diya').hidden")); await click('nav [data-v=vrat]'); await back(); ok('back button returns to Japa', await js("!document.querySelector('#v-japa').hidden"));
  // location
  adb(`pm grant ${PKG} android.permission.ACCESS_COARSE_LOCATION`); adb('settings put secure location_mode 3'); adb('appops set com.android.shell android:mock_location allow'); for (const v of ['network', 'gps', 'fused']) { adb('cmd location providers add-test-provider ' + v); adb(`cmd location providers set-test-provider-enabled ${v} true`); adb(`cmd location providers set-test-provider-location ${v} --location 28.6139,77.2090`); } for (let i = 0; i < 3; i++) { sh('adb emu geo fix 77.2090 28.6139'); await wait(700); } await click('#splace'); await click('#pl-g'); for (let i = 0; i < 25; i++) { sh('adb emu geo fix 77.2090 28.6139'); for (const v of ['network', 'gps', 'fused']) adb(`cmd location providers set-test-provider-location ${v} --location 28.6139,77.2090`); await wait(1000); if (await js("document.querySelector('#sheet').hidden")) break; } log('     location reason: ' + await js('window.LOCERR||""')); log('     location result: ' + await text('#splace') + ' / ' + await js("document.querySelector('#pl-gm')?.textContent||''")); ok('location finds Delhi', /Delhi/.test(await text('#splace')), await text('#splace')); await js("document.querySelector('#sx')?.click()");
  // a total from another app, then Android backup and restore
  await click('nav [data-v=history]'); await click('#htot'); await js("document.querySelector('#ot-n').value='60480';document.querySelector('#ot-s').click()"); await click('nav [data-v=japa]'); ok('total from another app is added', await text('#n-life') === '60,593', await text('#n-life'));
  await wait(2500); adb('input keyevent KEYCODE_HOME'); await wait(4000); try { ws.close(); } catch (e) {} adb('bmgr enable true'); adb('settings put secure backup_enable_android_studio_mode 1'); const tr = adb('bmgr transport com.android.localtransport/.LocalTransport'); const bk = adb('bmgr backupnow ' + PKG); log('     ' + bk.trim().split('\n').slice(-2).join(' ')); sh('adb uninstall ' + PKG); sh('adb install -r -g ' + process.argv[2]); await open(); await wait(1500); ok('counts come back from Android backup after reinstalling', await text('#n-today') === '113', await text('#n-today') + ' ' + bk + tr); ok('and so does the total from another app', await text('#n-life') === '60,593', await text('#n-life')); pic('08-restored');
  // sharing a copy
  await click('nav [data-v=settings]'); await click('#fback'); await wait(3500); ok('share sheet opens with the copy', /Chooser|Resolver/i.test(adb('dumpsys activity activities | grep -iE "topResumed|ResumedActivity"')), adb('dumpsys activity activities | grep -iE "topResumed|ResumedActivity"')); pic('09-share'); adb('input keyevent KEYCODE_BACK'); await stop();
  // automatic backup: pick a place once, then leaving the app keeps that file up to date
  await open(); await click('nav [data-v=settings]'); await click('#bksw'); await wait(3500); pic('10-backup-place'); ok('save screen opens and is accepted', await tapText(/^save$/i)); await wait(3500); ok('backup is on', await js("document.querySelector('#bksw').getAttribute('aria-checked')") === 'true' && /today/.test(await text('#lastb')), await text('#lastb') + ' ' + await text('#bmsg')); pic('11-backup-on');
  const saved = () => adb('cat "$(find /sdcard/Download /sdcard/Documents -name \'Japa*Mala*backup*\' | head -1)"'), total = () => { try { return JSON.stringify(JSON.parse(saved()).days); } catch (e) { return 'unreadable ' + saved().slice(0, 200); } }, was = total();
  await click('nav [data-v=japa]'); await js("for(let i=0;i<3;i++)document.querySelector('#tap').click()"); await wait(1500); adb('input keyevent KEYCODE_HOME'); await wait(4000); ok('leaving the app saves the new count by itself', /1[0-9]{2}/.test(total()) && total() !== was, was + ' then ' + total());
  // widget
  adb(`am start -W -n ${PKG}/.MainActivity`); await wait(1500); await click('nav [data-v=settings]'); await click('#wadd'); await wait(2500); pic('12-widget-ask'); const put = await tapText(/add to home|add automatically|^add$/i); await wait(2500); adb('input keyevent KEYCODE_HOME'); await wait(3500); pic('13-widget'); const aw = adb('dumpsys appwidget'); ok('widget is on the Home screen', put && /Widgets:[\s\S]*MalaWidget/.test(aw), put + ' ' + aw.slice(0, 300)); adb('uiautomator dump /sdcard/ui.xml'); ok('and shows today\'s count', adb('cat /sdcard/ui.xml').includes('text="116"'), [...adb('cat /sdcard/ui.xml').matchAll(/ text="([^"]+)"/g)].map(m => m[1]).join(' | '));
  // counting by voice: the microphone opens inside the app
  adb(`pm grant ${PKG} android.permission.RECORD_AUDIO`); await open(); await click('#voice'); await wait(500); await click('#vt-b'); await wait(3500); pic('14-voice'); ok('microphone opens', /[0-9]/.test(await text('#vt-b')) || !/No microphone|blocked|allow/i.test(await text('#vt-m')), await text('#vt-b') + ' / ' + await text('#vt-m')); await js("document.querySelector('#sx')?.click()");
  // Hindi
  await js("(()=>{const e=document.querySelector('#ui');e.value='hi';e.dispatchEvent(new Event('change'))})()"); await wait(1000); await click('nav [data-v=japa]'); ok('Hindi menus', /जप/.test(await text('nav button')), await text('nav button')); pic('15-hindi'); adb('input keyevent KEYCODE_HOME'); await wait(3500); pic('16-widget-hindi'); await stop();
  // installing over version 1.1.1 keeps everything
  if (process.argv[4]) { sh('adb uninstall ' + PKG); ok('1.1.1 installs', /Success/.test(sh('adb install -r -g ' + process.argv[4]))); await open(); await click('.mn'); await wait(300); await click('#sk-s'); await js("for(let i=0;i<9;i++)document.querySelector('#tap').click()"); await click('nav [data-v=history]'); await click('#htot'); await js("document.querySelector('#ot-n').value='60480';document.querySelector('#ot-s').click()"); await wait(2500); await stop(); const up = sh('adb install -r -g ' + process.argv[2]); await open(); ok('new version installs over 1.1.1 and keeps the counts', /Success/.test(up) && await text('#n-today') === '9' && await text('#n-life') === '60,489', up + await text('#n-today') + ' ' + await text('#n-life')); pic('17-after-update'); await stop(); }
  // the shrunk release build must open too
  sh('adb uninstall ' + PKG); ok('release build installs', /Success/.test(sh('adb install -r ' + process.argv[3]))); adb(`am start -W -n ${PKG}/.MainActivity`); await wait(9000); pic('18-release');  ok('release build still running', adb('pidof ' + PKG).trim());
  const fatal = sh('adb logcat -d').split('\n').filter(l => /FATAL EXCEPTION|Process: com\.japasadhana/.test(l)); ok('no crashes', !fatal.some(l => l.includes(PKG)), fatal.join(' '));
} catch (e) { bad++; log('FAIL stopped: ' + e.message.slice(0, 3000)); pic('error'); }
writeFileSync(OUT + '/logcat.txt', sh('adb logcat -d -t 1500')); log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
