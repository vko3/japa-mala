// Abhishek and puja: a page of its own (owner, 2 Jan 2027), opened from its button on the Japa page. Jal, leaves, flowers, garland, incense, diya and bhog
// are offered by hand or by Auto, to Shiva ji, Vishnu ji, Maa, Ganesh ji and Hanuman ji. It lives in its own shadow tree, so its styles and ids cannot
// touch the mala, and it never counts or saves anything. Built on the first opening. Pictures are in puja/, the bell is bell.js
(function () {
let host, root, page, open = false, over;
const CSS = `
*{box-sizing:border-box;min-width:0}
:host{--t:env(safe-area-inset-top,0px);--l:env(safe-area-inset-bottom,0px);display:block;color-scheme:dark;background:#081420;color:#fdf6e6;font:17px/1.4 Mukta,system-ui,sans-serif;overflow:hidden;user-select:none;-webkit-user-select:none}
#stage{position:absolute;inset:var(--t) 0 var(--l);touch-action:none;cursor:pointer;-webkit-touch-callout:none;outline-offset:-4px}
#stage{--b:0px}@media(min-aspect-ratio:3/5){#stage{--b:74px}}
#off,#offs,#gmala,#hmala,#mmala{filter:drop-shadow(0 2px 2px #0007)}#stage svg,canvas{position:absolute;inset:0;width:100%;height:calc(100% - var(--b));display:block;overflow:visible}#stage{overflow:clip}#stage #lotaw{position:absolute;left:0;top:0;pointer-events:none}#stage #lotaw svg{position:static;width:100%;height:100%}#lotaw,header,footer{will-change:transform}
canvas{pointer-events:none}
.wall,#shiva,#lotaw,#dhoop,#deep{opacity:0;transition:opacity .9s}.show{opacity:1!important}.wall:not(.show){display:none}.wall.show{animation:dab .9s both}
.drop{animation:fall .75s cubic-bezier(.3,.1,.5,1) both}.dab{animation:dab .9s both}@keyframes dab{from{opacity:0}}@keyframes fall{from{transform:translateY(-150px) rotate(-40deg);opacity:0}}
.fl{transform-origin:0 -8px;animation:fl 1.1s ease-in-out infinite alternate}@keyframes fl{from{transform:scale(.94,.93)}to{transform:scale(1.03,1.08) rotate(2deg)}}
header,footer{position:absolute;left:0;right:0;text-align:center;padding:0 14px;pointer-events:none;z-index:2}
header{top:0;padding-top:calc(var(--t) + max(12px,1.6vh));padding-bottom:26px;background:linear-gradient(#050810d9,#05081099 65%,#05081000)}
@media(max-width:460px){h1{padding:0 46px;white-space:nowrap}h1.long{font-size:min(23px,5.5vw)!important;line-height:1.85!important}}h1{font:400 clamp(24px,3.5vh,33px)/1.3 'Tiro Devanagari Hindi',serif;margin:0}
p{margin:2px 0 0}
footer{bottom:0;padding-top:34px;padding-bottom:calc(var(--l) + max(12px,1.6vh));background:linear-gradient(#05081000,#050810cc 34%,#050810ee)}
button{pointer-events:auto;min-height:46px;padding:0 18px;border:0;border-radius:23px;background:#ffffff1f;color:inherit;font:500 16px Mukta,system-ui,sans-serif;cursor:pointer}
button:hover{background:#ffffff33}button:focus-visible,#stage:focus-visible{outline:3px solid #ffe3a0;outline-offset:2px}#stage:focus-visible{outline-offset:-4px}
.row{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:10px}
.main{background:#ffd27a;color:#331a04;font-weight:600;padding:0 26px}.main:hover{background:#ffe0a0}
#gods{display:flex;justify-content:safe center;gap:6px;margin-top:6px;overflow-x:auto;scrollbar-width:none;pointer-events:auto}#gods button{flex:none;font-size:15px;min-height:44px;padding:0 12px}@media(max-width:430px){#gods{gap:3px;margin-inline:-8px}#gods button{font-size:14px;padding:0 8px}}@media(max-width:460px){#msg{padding:0 46px;font-size:15.5px;line-height:1.3;text-wrap:balance}}
@media(min-aspect-ratio:3/5){#gods{position:absolute;left:12px;top:calc(var(--t) + 6px);flex-direction:column;align-items:stretch}}
#snd,#shut{position:absolute;right:8px;top:calc(var(--t) + 8px);width:46px;min-height:46px;padding:0;display:grid;place-items:center}#snd{top:calc(100% - 20px)}@media(min-aspect-ratio:3/5){#snd{top:calc(var(--t) + 120px)}h1,#msg{padding:0 96px!important;text-wrap:balance}h1{font-size:22px}h1.long{font-size:20px!important;line-height:1.5!important}}#snd[aria-pressed=true] .x,#snd[aria-pressed=false] .w{display:none}
#auto{position:absolute;left:8px;top:calc(var(--t) + 8px);width:50px;min-height:50px;padding:0;border-radius:16px;background:#ffd27a;color:#331a04;font-size:13px;font-weight:600;line-height:1;display:grid;place-content:center;justify-items:center;gap:3px}#auto:hover{background:#ffe0a0}#auto .o,#auto.on .f{display:none}#auto.on .o{display:block}@media(min-aspect-ratio:3/5){#auto{left:auto;right:6px;top:calc(var(--t) + 62px)}}
#tray.many{gap:3px}#tray.many button{font-size:13px;padding-inline:0}#gods button{min-width:44px}@media(max-width:340px){#tray button{font-size:11.5px!important;padding-inline:0!important;letter-spacing:-.2px}#tray.many button{font-size:10.5px!important}}@media(max-width:420px){#tray.many{margin:0 -8px}#tray.many button{font-size:12px;border-radius:13px}}
#gods button,#snd,#shut{background:#1b1420b8}#gods button[aria-pressed=true]{background:#fdf6e6;color:#2a1408}
#tray{display:flex;justify-content:center;gap:6px;max-width:520px;margin:0 auto}
#tray button{--p:0%;flex:1 1 0;max-width:96px;min-height:78px;padding:7px 2px 5px;border-radius:16px;font-size:14px;line-height:1.15;background:linear-gradient(#ffd27a,#ffd27a) 0 100%/var(--p) 5px no-repeat,#ffffff1a;overflow:hidden}
#tray button[aria-pressed=true]{background-color:#ffffff3d;box-shadow:inset 0 0 0 2px #ffe3a0}
#tray svg{display:block;width:40px;height:40px;margin:0 auto 3px;overflow:visible}
[hidden]{display:none!important}
@media(prefers-reduced-motion:reduce){.drop,.fl{animation:none}}
`, HTML = `<div id="stage" tabindex="0" role="application" aria-label="The puja. Touch to offer what is chosen below. For jal, hold to pour; on a keyboard hold space and move with the arrows.">
<svg id="back" viewBox="0 0 400 800" aria-hidden="true"></svg><canvas id="cv"></canvas><svg id="front" viewBox="0 0 400 800" aria-hidden="true"></svg><div id="lotaw"></div>
</div>
<header><h1 id="h">ॐ नमः शिवाय</h1><p id="msg" aria-live="polite"></p><div id="gods"></div><button id="auto"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path class="f" d="M7 4L20 12L7 20Z"/><path class="o" d="M6 5H10V19H6ZM14 5H18V19H14Z"/></svg><span id="autot">Auto</span></button><button id="shut" aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg></button><button id="snd" aria-pressed="true" aria-label="Sound"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9H8L13 5V19L8 15H4Z" fill="currentColor"/><path class="w" d="M16.500 9Q19 12 16.500 15M19 6.500Q23 12 19 17.500"/><path class="x" d="M17 9.500L22 14.500M22 9.500L17 14.500"/></svg></button></header>
<footer><div id="tray" hidden></div><div class="row"><button id="again" class="main" hidden>Offer again</button></div></footer>`;
function build() {
 const $=i=>root.getElementById(i), T_=t=>window.HINDI?HINDI.T(t):t, R=92, TOP=306, DOME=84, cl=(v,a,b)=>Math.max(a,Math.min(b,v));
 let sd=7; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const at=(x,y,k,s,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${s}</g>`;
 const lin=(id,st,v=1)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${v?0:1}" y2="${v?1:0}">${st.map(([o,c])=>`<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
 const glow=(id,c,o)=>`<radialGradient id="${id}"><stop stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
 // bilva, dhatura and naga as drawn in the app's Shivling wallpaper
 const bilva=[-52,52,0].map(t=>`<g transform="rotate(${t})"><path d="M0 0C-15-12-13-34 0-48C13-34 15-12 0 0Z" fill="${t?'#3f8a4a':'#57a85c'}" stroke="#1c4a2a" stroke-width="1.2"/><path d="M0-3V-42M0-14L-7-21M0-14L7-21M0-25L-6-31M0-25L6-31" stroke="#a8d890" fill="none"/></g>`).join('')+'<path d="M0 0V16" stroke="#2c6a3a" stroke-width="2.6"/>';
 const flower=[0,72,144,216,288].map(a=>`<path transform="rotate(${a})" d="M0 0C-10-6-11-18 0-27C11-18 10-6 0 0Z" fill="#f4f0fb" stroke="#9a8cc0"/>`).join('')+'<circle r="5" fill="#ffd257"/>';
 const hood=(a,h)=>`<g transform="rotate(${a})"><path d="M-9 0C-9 ${-h*.3}-10 ${-h*.42}-20 ${-h*.56}C-30 ${-h*.72}-22 ${-h*.94} 0 ${-h}C22 ${-h*.94} 30 ${-h*.72} 20 ${-h*.56}C10 ${-h*.42} 9 ${-h*.3} 9 0Z" fill="url(#na)" stroke="#5a3410" stroke-width="1.5"/><path d="M-6 0C-6 ${-h*.3}-6 ${-h*.42}-11 ${-h*.56}C-14 ${-h*.7}-10 ${-h*.8} 0 ${-h*.82}C10 ${-h*.8} 14 ${-h*.7} 11 ${-h*.56}C6 ${-h*.42} 6 ${-h*.3} 6 0Z" fill="#fbe3a0"/><path d="M-10 ${-h*.6}H10M-8 ${-h*.5}H8M-6 ${-h*.4}H6M-10 ${-h*.7}H10" stroke="#a87a34" stroke-width="1.3"/><path d="M-9 ${-h*.8}C-9 ${-h*.96} 9 ${-h*.96} 9 ${-h*.8}C7 ${-h*.72}-7 ${-h*.72}-9 ${-h*.8}Z" fill="#d99a3a" stroke="#5a3410" stroke-width="1.2"/><circle cx="-4.5" cy="${-h*.83}" r="1.9" fill="#ffe27a"/><circle cx="4.5" cy="${-h*.83}" r="1.9" fill="#ffe27a"/><path d="M0 ${-h*.99}L4 ${-h*.94}L0 ${-h*.89}L-4 ${-h*.94}Z" fill="#ff5a4a" stroke="#ffe9b0" stroke-width=".8"/></g>`;
 const L=200-R,Q=200+R;
 const petal=(a,l,w,f,s)=>`<path transform="rotate(${a})" d="M0 0C${-w} ${-l*.3} ${-w} ${-l*.7} 0 ${-l}C${w} ${-l*.7} ${w} ${-l*.3} 0 0Z" fill="${f}" stroke="${s}"/>`;
 const kamal=[-74,74,-50,50,-26,26,0].map((a,i)=>petal(a,30-Math.abs(a)*.08,9,i%2?'#f08fb0':'#ffb9cf','#a83a62')).join('');
 const tulsi=`<path d="M0 16V-34" stroke="#5a3a5a" stroke-width="2.2"/>`+[[-62,-2],[62,-2],[-54,-14],[54,-14],[-40,-24],[40,-24]].map(([a,y])=>`<g transform="translate(0 ${y})">${petal(a,20,7,'#3f9448','#1c4a2a')}</g>`).join('')+`<path d="M-3-32Q0-52 3-32Z" fill="#8a5a9a" stroke="#4a2a5a"/>`;
 const gudhal=[0,72,144,216,288].map(a=>`<path transform="rotate(${a})" d="M0 0C-17-7-16-25-4-28Q0-25 4-28C16-25 17-7 0 0Z" fill="#e0202e" stroke="#7a0c18"/><path transform="rotate(${a})" d="M0-5V-20" stroke="#8a0c1a" stroke-width="1.3"/>`).join('')+`<path d="M0 0Q10-10 17-24" stroke="#ffcf4a" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="17" cy="-25" r="3" fill="#ffe27a"/><circle r="4" fill="#6a0814"/>`;
 const durva=[-34,-20,-8,6,18,32].map((a,i)=>`<path transform="rotate(${a})" d="M-2.2 14C-4-8-3-26 ${i%2?3:-3}-${38+i%3*5}C4-26 3-8 2.2 14Z" fill="${i%2?'#4fa04a':'#7cc25a'}" stroke="#1f5a2a" stroke-width=".9"/>`).join('')+'<path d="M-6 6Q0 10 6 6" stroke="#c8242c" stroke-width="4" fill="none" stroke-linecap="round"/>';
 const modak='<path d="M0-32C4-22 17-16 17-2C17 8 9 12 0 12S-17 8-17-2C-17-16-4-22 0-32Z" fill="#fff3d8" stroke="#b98a4a" stroke-width="1.3"/><path d="M0-30C-3-18-11-10-10 9M0-30C3-18 11-10 10 9M0-30V11" stroke="#d9b47a" stroke-width="1.2" fill="none"/>';
 const laddu='<circle cy="-4" r="16" fill="#f0a024" stroke="#a85a0c" stroke-width="1.3"/>'+Array.from({length:24},(_,i)=>{const a=i*2.4,q=3*Math.sqrt(i);return`<circle cx="${(q*Math.cos(a)).toFixed(1)}" cy="${(q*Math.sin(a)-4).toFixed(1)}" r="2.1" fill="${i%3?'#ffc24a':'#e07a12'}"/>`}).join('');
 const katori=(f,t)=>`<path d="M-17-3C-16 9-8 13 0 13S16 9 17-3Z" fill="url(#br)" stroke="#5a3410" stroke-width="1.2"/><ellipse cy="-3" rx="17" ry="5.500" fill="url(#br)" stroke="#5a3410"/><path d="M-14.500-4C-10-12 10-12 14.500-4C10 0-10 0-14.500-4Z" fill="${f}"/>${t}`;
 const kheer=katori('#fff8e6','<g fill="#fffdf6" stroke="#dcc9a0" stroke-width=".8"><circle cx="-6" cy="-7" r="3"/><circle cx="5" cy="-8" r="3.200"/><circle cx="0" cy="-4.500" r="2.800"/></g><path d="M-10-5L-7-3.500M8-4L11-5.500M-1-9L2-10.500" stroke="#d8501a" stroke-width="1.300" stroke-linecap="round"/><path d="M3-4L7-3.400M-5-9.500L-2-10" stroke="#5a9a3c" stroke-width="1.700" stroke-linecap="round"/>');
 const halwa=katori('#d98a2a','<path d="M-11-6Q-5-12 1-9T11-6" stroke="#f4b85a" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M-6-6C-8-10-3-11-2-8C-3-9-5-8-6-6ZM4-7C2-11 7-12 8-9C7-10 5-9 4-7Z" fill="#fff0cc" stroke="#b98a4a" stroke-width=".8"/><path d="M-1-5L3-4" stroke="#7a2a10" stroke-width="2.200" stroke-linecap="round"/>');
 const peda='<ellipse cy="4" rx="16" ry="7" fill="#c8861a" stroke="#8a5410" stroke-width="1.100"/><path d="M-16-2V4M16-2V4" stroke="#8a5410" stroke-width="1.100"/><rect x="-15.500" y="-2" width="31" height="6" fill="#e0a02c"/><ellipse cy="-2" rx="16" ry="7" fill="#ffd05a" stroke="#8a5410" stroke-width="1.100"/><ellipse cy="-2" rx="10" ry="4" fill="none" stroke="#d8982a" stroke-width="1.100"/><path d="M-5-2C-2-5 2-5 5-2C2 1-2 1-5-2Z" fill="#3f8a4a"/><path d="M-9-3.500L-7-5M8-4.500L10-3" stroke="#d8501a" stroke-width="1.400" stroke-linecap="round"/>';
 const genda='<circle r="15" fill="#d8650e" stroke="#9a3e06"/>'+[[11,12,'#f58a22'],[6.5,10,'#ffb02e'],[2.5,6,'#ffd257']].map(([q,n,f])=>Array.from({length:n},(_,i)=>{const a=i*6.283/n;return`<circle cx="${(q*Math.cos(a)).toFixed(1)}" cy="${(q*Math.sin(a)).toFixed(1)}" r="${q>10?4:3.2}" fill="${f}" stroke="#b34e06" stroke-width=".6"/>`}).join('')).join('');
 const sindoor='<path d="M-15-6Q0-30 15-6Z" fill="#f0501a"/><path d="M-20-6H20C18 10 9 14 0 14S-18 10-20-6Z" fill="url(#br)" stroke="#5a3410"/><ellipse cy="-6" rx="20" ry="4.5" fill="#f0501a" stroke="#5a3410"/><path d="M-9-10Q0-24 7-12" stroke="#ff8a4a" stroke-width="2" fill="none"/>';
 const flame=`<path d="M0-40C10-26 9-12 0-9C-9-12-10-26 0-40Z" fill="#ffae2a"/><path d="M0-28C5-19 5-12 0-10.500C-5-12-5-19 0-28Z" fill="#fff6d0"/>`;
 const lamp=`<path d="M-22-9C-19 8 19 8 22-9Q0-3-22-9Z" fill="url(#br)" stroke="#5a3410"/><ellipse cy="-9" rx="22" ry="4" fill="#6b3a10"/><path d="M-5 4H5L8 16H-8Z" fill="url(#br)" stroke="#5a3410"/><ellipse cy="17" rx="15" ry="4" fill="url(#br)" stroke="#5a3410"/>`;
 const sticks=`<path d="M-3 4L-11-52M0 4V-58M3 4L11-52" stroke="#7a4a2c" stroke-width="2.4" stroke-linecap="round"/><path d="M-10.500-48L-11-52M0-54V-58M10.500-48L11-52" stroke="#ff7a2a" stroke-width="3.4" stroke-linecap="round"/><path d="M-15 2H15L10 15H-10Z" fill="url(#br)" stroke="#5a3410"/><ellipse cy="2" rx="15" ry="3.500" fill="#6b3a10"/>`;
 $('back').innerHTML=`<defs>${lin('sky',[[0,'#060d1c'],[.35,'#12304e'],[.6,'#2f6484'],[.8,'#173a54'],[1,'#081420']])}${lin('li',[[0,'#10141d'],[.16,'#4a5568'],[.3,'#2b3343'],[.72,'#1b212e'],[1,'#0a0d14']],0)}${lin('na',[[0,'#7a4a14'],[.5,'#e9b858'],[1,'#7a4a14']],0)}${lin('ba',[[0,'#5d687c'],[.25,'#39435a'],[1,'#141a28']])}${lin('cu',[[0,'#8a4320'],[.3,'#f0a468'],[.6,'#c26a34'],[1,'#6b2f14']],0)}${lin('ks',[[0,'#f4faff'],[.35,'#c3d9ea'],[.7,'#7fa5c2'],[1,'#3d6b8c']])}${glow('g','#bfe4ff',.75)}${glow('gd','#ffb347',.65)}</defs>
 <g id="far"><rect x="-1600" y="-600" width="3600" height="2200" fill="#081420"/><image href="puja/shiva-glow.webp" x="-1100" y="-247" width="2600" height="1500" preserveAspectRatio="none"/><image href="puja/shiva-picture.webp" x="-99.7" y="-50.5" width="595.8" height="862.2"/></g><g id="shiva"><g transform="translate(79.2 281.3) scale(.604)"><path id="pool" fill-rule="evenodd" d="M14 528A186 27 0 0 1 386 528A186 27 0 0 1 14 528ZM82 507A186 27 0 0 1 318 507V520A118 15 0 0 1 82 520Z" fill="#9fdcff" opacity="0"/></g></g><g id="vishnu" class="wall" transform="translate(28 14) scale(.86)"></g><g id="maa" class="wall" transform="translate(28 14) scale(.86)"></g><g id="ganesh" class="wall" transform="translate(28 14) scale(.86)"></g><g id="hanuman" class="wall" transform="translate(28 14) scale(.86)"></g>`;
 $('back').querySelector('defs').insertAdjacentHTML('beforeend','<radialGradient id="sd"><stop stop-color="#ff4a10" stop-opacity=".85"/><stop offset=".55" stop-color="#ff5a1c" stop-opacity=".55"/><stop offset="1" stop-color="#ff5a1c" stop-opacity="0"/></radialGradient>'+lin('br',[[0,'#8a5a1a'],[.35,'#ffe29a'],[.6,'#d99a3a'],[1,'#7a4a14']],0)+lin('sk',[[0,'#e9b487'],[1,'#c98a5c']]));
 $('front').innerHTML=`<g id="offs" transform="translate(79.2 281.3) scale(.604)"></g><g id="dhoop">${at(346,706,1,sticks)}</g><g id="deep"><circle cx="54" cy="684" r="92" fill="url(#gd)"/>${at(54,704,1.1,lamp+`<g class="fl">${flame}</g>`)}</g><g id="off"></g>`;
 $('lotaw').innerHTML=`<svg viewBox="-50 -30 180 150" aria-hidden="true"><path d="M4 1C6 14 12 16 12 24C-10 34-14 84 22 98H58C94 84 90 34 68 24C68 16 74 14 76 1Z" fill="url(#cu)" stroke="#5a2a12" stroke-width="1.8"/><path d="M-5 48Q40 60 85 48M-5 56Q40 68 85 56" stroke="#6b2f14" stroke-width="1.6" fill="none"/><path d="M12 24Q40 32 68 24" stroke="#ffd9a8" stroke-width="2.4" fill="none"/><path d="M8 42C2 56 4 74 16 86" stroke="#ffe3c0" stroke-width="5" fill="none" opacity=".6" stroke-linecap="round"/><path d="M26 72Q40 77 54 72M27 79Q40 84 53 79" stroke="#fff3dc" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="40" cy="78" r="3.6" fill="#d8352a"/><ellipse cx="40" cy="1" rx="38" ry="7" fill="#f0b070" stroke="#5a2a12" stroke-width="1.6"/><ellipse cx="40" cy="2" rx="31" ry="4.6" fill="#3f88ac"/></svg>`;

 // what each one is offered, in the order of the five-step puja: leaves and flowers, incense, lamp. Jal is for Shiva alone
 const LOTA=`<g transform="translate(-20 -22) scale(.5)"><path d="M4 1C6 14 12 16 12 24C-10 34-14 84 22 98H58C94 84 90 34 68 24C68 16 74 14 76 1Z" fill="url(#cu)" stroke="#5a2a12" stroke-width="2"/><ellipse cx="40" cy="1" rx="38" ry="7" fill="#3f88ac" stroke="#5a2a12" stroke-width="2"/></g>`;
 const pile=(n,s,of,z,say)=>({k:'pile',n,s,of,z,say});
 const J={k:'jal',n:'Jal',s:LOTA,say:'Hold and move to pour the jal'},DH={k:'dhoop',n:'Dhoop',s:`<g transform="translate(0 16) scale(.62)">${sticks}</g>`,say:'Touch to light the incense'},DE={k:'deep',n:'Diya',s:`<g transform="translate(0 12) scale(.8)">${lamp+flame}</g>`,say:'Touch to light the diya'};
 const give=(n,s,of,z,say)=>({k:'give',n,s,of,z,say});
 // a garland for each: the flowers that are dear to them, strung petal by petal
 const bead=(f,c,d)=>[0,60,120,180,240,300].map(a=>`<path transform="rotate(${a})" d="M0 0C-9-4-10-14 0-16C10-14 9-4 0 0Z" fill="${f}" stroke="${d}" stroke-width=".9"/>`).join('')+[30,90,150,210,270,330].map(a=>`<path transform="rotate(${a})" d="M0 0C-5-3-6-8 0-10C6-8 5-3 0 0Z" fill="${c}" stroke="${d}" stroke-width=".7"/>`).join('');
 const aak=[0,72,144,216,288].map(a=>`<path transform="rotate(${a})" d="M0 0C-8-3-9-12 0-18C9-12 8-3 0 0Z" fill="#fbf8ff" stroke="#9484bb" stroke-width="1"/><path transform="rotate(${a})" d="M0-9L0-16" stroke="#b79ad8" stroke-width="2.400" stroke-linecap="round"/>`).join('')+'<circle r="5.500" fill="#e9dcff" stroke="#8d78b8"/><circle r="2.200" fill="#f4c95a"/>';
 const mogra=bead('#ffffff','#fff6e0','#b5a98e'),lal=bead('#e0202e','#ff5a4a','#7a0c18'),tul=[-120,120,-60,60,0,180].map((a,i)=>petal(a,21,7.5,i%2?'#3f9448':'#63b454','#1c4a2a')).join('');
 const MALA={shiva:[200,396,77,98,-118,29,(i,m)=>i==m?[bilva,.55]:i%4==2?[bilva,.3]:[aak,.56]],
  vishnu:[200,386,68,158,-125,47,(i,m)=>i==m?[kamal,1]:(i-m)%7==0?[mogra,.6]:[tul,.56]],
  maa:[200,374,41,99,-141,29,(i,m)=>i==m?[gudhal,.66]:(i-m)%4==0?[lal,.5]:[genda,.36]],
  ganesh:[200.7,344,58,106,-114,35,(i,m)=>i==m?[gudhal,.66]:(i-m)%4==0?[lal,.5]:[genda,.36]],
  hanuman:[200,398,72,112,-136,31,(i,m)=>[genda,i==m?.74:.5]]};
 const GA=(s,say)=>({k:'mala',n:'Garland',s,say});
 const GODS={
  shiva:{n:'Shiva ji',h:'ॐ नमः शिवाय',end:'Har Har Mahadev',items:[J,give('Bel patra',bilva,3,.8,'Touch the Shivling to offer bel patra'),give('Dhatura',flower,5,.72,'Touch to offer white dhatura'),GA(aak,'Touch to offer a garland of white aak and bel'),DH,DE,pile('Kheer',kheer,3,1,'Touch to offer makhana kheer')]},
  vishnu:{n:'Vishnu ji',h:'ॐ नमो भगवते वासुदेवाय',end:'Jai Shri Hari',items:[give('Tulsi',tulsi,3,.85,'Touch to offer tulsi at His feet'),give('Kamal',kamal,5,.95,'Touch to offer lotus flowers'),GA(tul,'Touch to offer a tulsi garland'),DH,DE,pile('Kesar peda',peda,5,.85,'Touch to offer kesar peda')]},
  maa:{n:'Maa',h:'ॐ ऐं ह्रीं क्लीं चामुण्डायै विच्चे',sub:'Maa Adi Shakti, Jagat Janani, the Supreme Divine Mother',end:'Jai Maa Adi Shakti',items:[give('Gudhal',gudhal,5,.8,'Touch to offer red gudhal to Maa'),give('Kamal',kamal,3,.95,'Touch to offer lotus flowers'),GA(lal,'Touch to offer a garland of gudhal and genda'),DH,DE,pile('Halwa',halwa,3,1,'Touch to offer suji halwa to Maa')]},
  ganesh:{n:'Ganesh ji',h:'ॐ गं गणपतये नमः',end:'Ganpati Bappa Morya',items:[give('Durva',durva,7,.72,'Touch 7 times to offer 21 durva'),give('Gudhal',gudhal,3,.8,'Touch to offer red gudhal'),GA(genda,'Touch to offer a garland of genda and gudhal'),DH,DE,pile('Modak',modak,5,.82,'Touch to offer modak, His favourite')]},
  hanuman:{n:'Hanuman ji',h:'ॐ हं हनुमते नमः',end:'Jai Bajrangbali',items:[{k:'sind',n:'Sindoor',s:sindoor,of:5,say:'Touch Hanuman ji to offer sindoor'},GA(genda,'Touch to offer a genda garland'),DH,DE,pile('Laddu',laddu,5,.85,'Touch to offer boondi laddu')]}};
 // where the sindoor goes on him: shoulders, arms and waist
 const SPOT=[[56,352],[386,376],[40,490],[376,490],[170,686]];let spots=[],powder=[];
 // the pictures of the others, loaded when they are first chosen
 const PIC={vishnu:`<g transform="scale(1.16279) translate(-28 -14)"><rect x="-1600" y="-600" width="3600" height="2200" fill="#0a0f2a"/><image href="puja/vishnu-glow.webp" x="-1100" y="-247" width="2600" height="1500" preserveAspectRatio="none"/><image href="puja/vishnu-picture.webp" x="-84.5" y="2.8" width="569.32" height="819.58"/></g>`,
  maa:`<g transform="scale(1.16279) translate(-28 -14)"><rect x="-1600" y="-600" width="3600" height="2200" fill="#0e0c18"/><image href="puja/maa-glow.webp" x="-1100" y="-247" width="2600" height="1500" preserveAspectRatio="none"/><image href="puja/maa-picture.webp" x="-102.5" y="-26.5" width="595.8" height="844.2"/><g id="mmala"></g><image href="puja/maa-hand.webp" x="119.5" y="293.0" width="48.0" height="94.5"/></g>`,
  ganesh:`<g transform="scale(1.16279) translate(-28 -14)"><rect x="-1600" y="-600" width="3600" height="2200" fill="#0a1a1c"/><image href="puja/ganesh-glow.webp" x="-1100" y="-247" width="2600" height="1500" preserveAspectRatio="none"/><image href="puja/ganesh-picture.webp" x="-98.5" y="-52.0" width="595.8" height="857.7"/><g id="gmala"></g><image href="puja/ganesh-front.webp" x="124.25" y="260.75" width="180.0" height="144.0"/></g>`,
  hanuman:`<g transform="scale(1.16279) translate(-28 -14)"><rect x="-1600" y="-600" width="3600" height="2200" fill="#1c0f08"/><image href="puja/hanuman-glow.webp" x="-1100" y="-247" width="2600" height="1500" preserveAspectRatio="none"/><image href="puja/hanuman-picture.webp" x="-134.4" y="-247" width="664" height="1182.4"/><g font-family="'Tiro Devanagari Hindi',serif" font-weight="700" font-size="21" text-anchor="middle" fill="#fff4cc" stroke="#8a4a10" stroke-width="2.4" paint-order="stroke" stroke-linejoin="round" opacity="0.95"><text transform="rotate(0.00 200 257)" x="200" y="95.3">राम</text><text transform="rotate(16.36 200 257)" x="200" y="95.3">राम</text><text transform="rotate(32.73 200 257)" x="200" y="95.3">राम</text><text transform="rotate(49.09 200 257)" x="200" y="95.3">राम</text><text transform="rotate(65.45 200 257)" x="200" y="95.3">राम</text><text transform="rotate(81.82 200 257)" x="200" y="95.3">राम</text><text transform="rotate(98.18 200 257)" x="200" y="95.3">राम</text><text transform="rotate(261.82 200 257)" x="200" y="95.3">राम</text><text transform="rotate(278.18 200 257)" x="200" y="95.3">राम</text><text transform="rotate(294.55 200 257)" x="200" y="95.3">राम</text><text transform="rotate(310.91 200 257)" x="200" y="95.3">राम</text><text transform="rotate(327.27 200 257)" x="200" y="95.3">राम</text><text transform="rotate(343.64 200 257)" x="200" y="95.3">राम</text></g><g id="hmala"></g><image href="puja/hanuman-hands.webp" x="89.6" y="321.0" width="240" height="184"/><mask id="h_hk" maskUnits="userSpaceOnUse" x="-134.4" y="-247" width="664" height="1182.4"><image href="puja/hanuman-skin.webp" x="-134.4" y="-247" width="664" height="1182.4"/></mask><g mask="url(#h_hk)" opacity=".85"><g id="hsin" transform="translate(45.2 77.6) scale(.774)" style="mix-blend-mode:multiply"></g></g></g>`};

 // sound: the app's temple bell, and soft running water made from noise
 let ac,bell,wg,on=true; const raw=async()=>Uint8Array.from(atob(window.BELL),c=>c.charCodeAt(0)).buffer;
 const wake=async()=>{try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();const n=ac.sampleRate*2,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let p=0;for(let i=0;i<n;i++){p=p*.6+(Math.random()*2-1)*.4;d[i]=p*(.7+.3*Math.sin(i/n*Math.PI*46))}const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=b;s.loop=true;f.type='bandpass';f.frequency.value=1100;f.Q.value=.6;wg=ac.createGain();wg.gain.value=0;s.connect(f).connect(wg).connect(ac.destination);s.start();const a=await raw();if(a)bell=await ac.decodeAudioData(a)}if(open&&ac.state!='running')await ac.resume()}catch(e){}};
 const ring=async()=>{await wake();if(!on||!bell)return;const s=ac.createBufferSource();s.buffer=bell;s.connect(ac.destination);s.start()};
 $('snd').onclick=e=>{on=!on;e.currentTarget.setAttribute('aria-pressed',on)};

 // water: every thread of it runs down its own line of the stone, from the crown to the basin
 const N=36,K=26,lines=Array.from({length:N},(_,i)=>{const a=(-82+164*i/(N-1))*Math.PI/180,u=Math.sin(a),p=[];for(let k=0;k<K;k++){const phi=Math.min(1,k/14)*Math.PI/2,end=514+10*Math.cos(a);let y=TOP+2+DOME*(1-Math.cos(phi));if(k>14)y+=(end-y)*(k-14)/(K-1-14);p.push([200+(R-2)*u*Math.sin(phi)+Math.sin(k*.8+i*2.1)*1.3*Math.cos(a),y])}return{u,c:Math.cos(a),p,w:new Float32Array(K)}});
 const M=18,S={w:new Float32Array(M),x:new Float32Array(M).fill(200)},F=new Float32Array(20);
 const flow=(w,d)=>{for(let k=w.length-1;k>=0;k--){const s=k-d,j=Math.floor(s);w[k]=s<0?(k?w[0]:w[0]):w[j]+((w[j+1]??w[j])-w[j])*(s-j)}};
 const puff=document.createElement("canvas");puff.width=puff.height=64;{const g=puff.getContext("2d"),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,"rgba(240,236,244,1)");q.addColorStop(.5,"rgba(240,236,244,.4)");q.addColorStop(1,"rgba(240,236,244,0)");g.fillStyle=q;g.fillRect(0,0,64,64)}
 let god='shiva',auto=false,phase='setup',cur=0,done=[],down=false,px=212,py=190,lx=212,ly=190,tilt=0,given=0,pool=0,drops=[],rings=[],smoke=[],last=0,T=0,timers=[];
 const later=(f,ms)=>timers.push(setTimeout(f,ms)),say=t=>$('msg').textContent=T_(t),show=(i,v)=>$(i).classList.toggle('show',v),G=()=>GODS[god],item=()=>phase=='puja'?G().items[cur]:null;
 $('gods').innerHTML=Object.entries(GODS).map(([k,g])=>`<button data-g="${k}">${T_(g.n)}</button>`).join('');
 $('gods').onclick=e=>{const b=e.target.closest('button');if(b){setAuto(false);setup(b.dataset.g)}};
 function scene(){if(PIC[god]){$(god).innerHTML=PIC[god];delete PIC[god]}for(const g in GODS)show(g,g==god);$('far').style.display=god=='shiva'?'':'none';$('h').textContent=G().h;$('h').classList.toggle('long',G().h.length>20);host.style.background={shiva:'#081420',vishnu:'#0a0f2a',maa:'#0e0c18',ganesh:'#0a1a1c',hanuman:'#1c0f08'}[god]}
 function setup(g){timers.forEach(clearTimeout);timers=[];god=g;phase='puja';given=0;down=false;done=G().items.map(()=>0);scene();$('off').innerHTML=$('offs').innerHTML='';for(const i of['gmala','hmala','mmala'])if($(i))$(i).innerHTML='';if($('hsin'))$('hsin').innerHTML='';spots=[...SPOT];for(const i of['dhoop','deep','lotaw'])show(i,false);$('tray').hidden=false;$('again').hidden=true;px=212;py=190;
  $('gods').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g==g));
  $('tray').innerHTML=G().items.map((t,i)=>`<button data-i="${i}"><svg viewBox="-28 -32 56 56" aria-hidden="true"><g transform="scale(${['give','pile','mala','sind'].includes(t.k)?.78:1})${t.k=='give'&&t.s!=bilva?' translate(0 2)':''}${t.s==bilva?' translate(0 12)':''}">${t.s}</g></svg>${T_(t.n)}</button>`).join('');$('tray').classList.toggle('many',G().items.length>6);pick(0);if(G().sub){say(G().sub);later(()=>{if(cur==0&&item())line(item())},3600)}}
 const line=t=>say(auto?'Offering '+t.n:t.say);
 function pick(i){cur=i;down=false;const t=item();line(t);show('lotaw',t.k=='jal');tray()}
 const tray=()=>$('tray').querySelectorAll('button').forEach((b,i)=>{b.setAttribute('aria-pressed',i==cur);b.style.setProperty('--p',done[i]*100+'%')});
 $('tray').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(auto)setAuto(false);if(phase!='puja')return;wake();const i=+b.dataset.i,same=i==cur;if(done[i]>=1)return;if(!same)pick(i);if(item().k!='jal'&&(same||item().k!='give'&&item().k!='sind'))offer(200+(Math.random()-.5)*190,god=='shiva'&&item().s==bilva?340:640)};
 function next(){down=false;tray();const i=done.findIndex(d=>d<1);if(i<0)return finish();const was=cur;phase='wait';later(()=>{phase='puja';cur=was;pick(i)},900)}
 function offer(x,y){const t=item();if(!t||t.k=='jal'||done[cur]>=1)return;
  if(t.k=='dhoop'||t.k=='deep'){show(t.k,true);done[cur]=1;return next()}
  const put=(x,y,s,z,d=0,a=0,to='off')=>$(to).insertAdjacentHTML('beforeend',`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="drop" style="animation-delay:${d}ms"><g transform="rotate(${a.toFixed(0)}) scale(${z})">${s}</g></g></g>`);
  if(t.k=='mala'){const[X,Y,rx,ry,w,n,f]=MALA[god],m=(n-1)/2;for(let j=0;j<n;j++){const i=j%2?m+(j+1)/2:m-j/2,a=w*(1-2*i/(n-1))*-Math.PI/180,[s,z]=f(i,m),l=s==bilva||s==tul;put(X+rx*Math.sin(a),Y+ry*Math.cos(a),s,z,(m-Math.abs(i-m))*22,l?(i==m?180:s==bilva?(a>0?-100:100):i*40):0,god=='ganesh'&&$('gmala')?'gmala':god=='hanuman'&&$('hmala')?'hmala':god=='maa'&&$('mmala')?'mmala':god=='shiva'?'offs':'off')}done[cur]=1;return next()}
  if(t.k=='sind'){const hx=(x-45.2)/.774,hy=(y-77.6)/.774;spots.sort((p,q)=>Math.hypot(p[0]-hx,p[1]-hy)-Math.hypot(q[0]-hx,q[1]-hy));const[ax,ay]=spots.shift(),sx=45.2+ax*.774,sy=77.6+ay*.774;$('hsin')?.insertAdjacentHTML('beforeend',`<ellipse class="dab" cx="${ax}" cy="${ay}" rx="${ay>600?150:84}" ry="${ay>600?70:84}" fill="url(#sd)"/>`);for(let i=0;i<26;i++)powder.push({x:sx+(Math.random()-.5)*40,y:sy-20+Math.random()*30,vx:(Math.random()-.5)*40,vy:-20-Math.random()*30,l:.9+Math.random()*.5})}
  else if(t.k=='pile'){const X0=god=='shiva'?284:200,i=Math.round(done[cur]*t.of),[dx,dy]=t.of==3?[[-36,0],[36,0],[0,-2]][i]:t.s==peda?[[-28,0],[0,0],[28,0],[-14,-12],[14,-12]][i]:[[-27,0],[0,0],[27,0],[-14,-19],[14,-19]][i];if(!i)$('off').insertAdjacentHTML('beforeend','<g class="drop"><ellipse cx="'+X0+'" cy="712" rx="58" ry="10" fill="url(#br)" stroke="#5a3410"/></g>');put(X0+dx,702+dy,t.s,t.z)}
  else{let a=(Math.random()-.5)*50,z=t.z;
  if(god=='shiva'){if(y<470&&Math.abs(x-200)<R+20){x=cl(x,136,264);y=hit(x)+26+(t.s==bilva?10:4)}else{x=cl(x,36,364);y=531+Math.sqrt(1-((x-200)/190)**2)*16}}
  else{x=cl(x,104,296);y=(662)+Math.random()*26-Math.abs(x-200)*.05}
  $(god=='shiva'?'offs':'off').insertAdjacentHTML('beforeend',`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="drop"><g transform="rotate(${a.toFixed(0)}) scale(${z})">${t.s}</g></g></g>`)}
  done[cur]=Math.min(1,done[cur]+1/t.of+1e-6);done[cur]>=1?next():tray()}
 function finish(){setAuto(false);phase='done';cur=-1;tray();show('lotaw',false);later(()=>{ring();say((god=='shiva'?'Abhishek':'Puja')+' complete. '+G().end);$('tray').hidden=true;$('again').hidden=false},1100)}
 $('again').onclick=()=>setup(god);
 // auto: every step is offered by itself, in order. A touch hands it back to the person
 let at1=-1,wait1=0;
 const setAuto=v=>{auto=v;at1=-1;if(!v)down=false;$('auto').classList.toggle('on',v);if(item())line(item());$('autot').textContent=T_(v?'Pause':'Auto');$('auto').setAttribute('aria-label',T_(v?'Pause the automatic puja':'Do the whole puja automatically, step by step'))};
 $('auto').onclick=()=>{wake();if(auto)return setAuto(false);if(phase=='done')setup(god);setAuto(true)};
 function autoStep(dt){const t=item();if(!t)return;if(t.k=='jal'){down=true;px=200+40*Math.sin(T*1.1);py=190;return}
  if(at1!=cur){at1=cur;wait1=1.2}if((wait1-=dt)>0)return;wait1=.75;
  const leaf=god=='shiva'&&t.s==bilva,n=Math.round(done[cur]*(t.of||1));offer(200+[-1,1,0,-.55,.55,-.28,.28][n%7]*(leaf?46:god=='shiva'?128:84),leaf?340:640)}
 setAuto(false);

 const st=$('stage'),cv=$('cv'),c=cv.getContext('2d');let sc=1,ox=0,oy=0,dpr=1;
 const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;dpr=Math.min(1.5,devicePixelRatio||1);cv.width=w*dpr;cv.height=h*dpr;sc=Math.min(w/400,h/800);ox=(w-400*sc)/2;oy=(h-800*sc)/2;const k=sc*.604,s=$('lotaw').style;s.width=180*k+'px';s.height=150*k+'px';s.transformOrigin=50*k+'px '+30*k+'px'};
 const ro=new ResizeObserver(size);ro.observe(st);size();
 const pos=e=>{const b=st.getBoundingClientRect();const x=(e.clientX-b.left-ox)/sc,y=(e.clientY-b.top-oy)/sc;return god=='shiva'?[(x-79.2)/.604,(y-281.3)/.604]:[x,y]},aim=e=>{const[x,y]=pos(e);px=cl(x,70,330);py=cl(y,150,232)};
 st.onpointerdown=e=>{wake();if(auto)setAuto(false);const t=item();if(!t)return;if(t.k=='jal'){aim(e);down=true;st.setPointerCapture(e.pointerId)}else offer(...pos(e))};
 st.onpointermove=e=>{if(item()?.k=='jal'&&(down||e.pointerType=='mouse'))aim(e)};
 st.onpointerup=st.onpointercancel=()=>{if(phase=='puja')down=false};st.oncontextmenu=e=>e.preventDefault();
 st.onkeydown=e=>{const t=item();if(!t)return;if(auto&&e.key!='Tab')setAuto(false);if(e.key==' '||e.key=='Enter'){e.preventDefault();wake();if(t.k=='jal')down=true;else if(!e.repeat)offer(px,god=='shiva'&&t.s==bilva?340:640)}if(e.key=='ArrowLeft')px=cl(px-12,70,330);if(e.key=='ArrowRight')px=cl(px+12,70,330)};
 st.onkeyup=e=>{if((e.key==' '||e.key=='Enter')&&phase=='puja')down=false};addEventListener('blur',()=>{if(phase=='puja')down=false});

 function step(dt){T+=dt;if(auto)autoStep(dt);const e=1-Math.exp(-dt*11),jal=item()?.k=='jal';lx+=(px-lx)*e;ly+=(py-ly)*e;
  tilt+=((down&&jal?-(74+given*26):0)-tilt)*(1-Math.exp(-dt*6.5));
  let out=jal||phase=='wait'?cl((-tilt-46)/22,0,1):0;
  flow(S.w,dt*46);flow(S.x,dt*46);S.w[0]=out;S.x[0]=lx-1;
  const q=S.w[M-1],x=S.x[M-1],d=(x-200)/R,stone=god=='shiva'&&(phase=='puja'||phase=='wait'||phase=='done');
  if(jal&&q>.3&&Math.abs(d)<1.02){given=Math.min(1,given+dt/8);done[cur]=given;$('tray').children[cur].style.setProperty('--p',given*100+'%');if(given>=1)next()}
  for(const l of lines){flow(l.w,dt*(15+4*l.c));let add=0,at0=0;
   if(stone&&q>.02&&Math.abs(d)<1){if(l.u*d>0&&Math.abs(l.u)>=Math.abs(d)){at0=Math.round(Math.asin(d/l.u)/(Math.PI/2)*14);add=1-.55*(Math.abs(l.u)-Math.abs(d))}else add=cl(1-Math.abs(d)/.34,0,1)*.8}
   l.w[0]*=Math.exp(-dt*9);if(add)l.w[at0]=Math.max(l.w[at0],q*add);for(let k=0;k<K;k++)l.w[k]*=stone?1-dt*.25:0}
  let arrive=0;for(const l of lines)arrive+=l.w[K-1];arrive/=N;if(stone&&q>.1&&Math.abs(d)>=1)arrive+=q*.6;
  pool+=(Math.min(1,arrive*2)-pool)*dt*1.6;if(!stone)pool=0;$('pool').setAttribute('opacity',(pool*.55).toFixed(2));
  flow(F,dt*26);F[0]=cl(pool*1.5-.12,0,1);if(!stone)F.fill(0);
  if(q>.3&&Math.random()<dt*70)drops.push({x:x+Math.random()*8-4,y:hit(x),vx:(Math.random()-.5)*(stone?130:80)+(stone?d*50:0),vy:-40-Math.random()*(stone?95:50),l:stone?.5:.3});
  if(F[19]>.2&&Math.random()<dt*40)drops.push({x:200+(Math.random()-.5)*16,y:694,vx:(Math.random()-.5)*90,vy:-30-Math.random()*55,l:.35});
  if(F[19]>.2&&Math.random()<dt*3.5)rings.push({x:200,y:706,r:6,l:1,m:80});if(pool>.3&&Math.random()<dt*3){const s=Math.random()<.5?-1:1;rings.push({x:200+s*(132+Math.random()*30),y:530,r:2,l:.8,m:22})}
  for(const p of drops){p.vy+=520*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.l-=dt}drops=drops.filter(p=>p.l>0);for(const r of rings){r.r+=r.m*.6*dt;r.l-=dt*.8}rings=rings.filter(r=>r.l>0);
  for(const p of powder){p.vy+=110*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.l-=dt}powder=powder.filter(p=>p.l>0);
  if($('dhoop').classList.contains('show')&&Math.random()<dt*34)smoke.push({x:346+[-11,0,11][Math.floor(Math.random()*3)],y:650,a:0,s:Math.random()*6});
  for(const p of smoke){p.a+=dt;p.y-=dt*46;p.x+=Math.sin(T*.9+p.s*.35+p.y*.022)*dt*13}smoke=smoke.filter(p=>p.a<5);
  if(wg)wg.gain.setTargetAtTime(on?Math.min(.3,q*.2+pool*.12):0,ac.currentTime,.12)}
 const hit=x=>{const d=Math.abs(x-200)/R;return d<1?TOP+4+DOME*(1-Math.sqrt(1-d*d)):Math.abs(x-200)<186?528:700};
 function draw(){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);const Z=god=='shiva'?.604:1,z1=Z<1;c.setTransform(sc*dpr*Z,0,0,sc*dpr*Z,(ox+(z1?79.2:0)*sc)*dpr,(oy+(z1?281.3:0)*sc)*dpr);c.lineCap='round';
  for(const r of rings){c.strokeStyle=`rgba(216,242,255,${(r.l*.5).toFixed(2)})`;c.lineWidth=1.3;c.beginPath();c.ellipse(r.x,r.y,r.r,r.r*.17,0,0,7);c.stroke()}
  c.lineCap='butt';for(const l of lines){if(Math.max(...l.w)<.03)continue;const y0=l.p[0][1],y1=l.p[K-1][1],g=c.createLinearGradient(0,y0,0,y1);for(let k=0;k<K;k++)g.addColorStop(cl((l.p[k][1]-y0)/(y1-y0),0,1),`rgba(126,196,232,${(l.w[k]*.36).toFixed(3)})`);
   c.strokeStyle=g;c.lineWidth=3+6*l.c;c.beginPath();for(const q of l.p)c.lineTo(q[0],q[1]);c.stroke()}
  c.lineCap='round';for(let i=0;i<N;i++){const l=lines[i];for(let k=1;k<K;k++){const w=l.w[k];if(w<.03)continue;const a=l.p[k-1],b=l.p[k];
   const s=Math.sin(k*.9-T*13+i*5.3)*.5+.5;if(i%2==0&&s>.25){c.strokeStyle=`rgba(244,252,255,${(w*s*.75).toFixed(3)})`;c.lineWidth=.9+1.1*l.c*s;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}}}
  for(let k=1;k<20;k++){const w=F[k];if(w<.03)continue;const y0=552+(k-1)*7.4,y1=y0+8,h=(21-(k<4?0:Math.min(15,(k-4)*1.05)))*(.45+.55*w);c.fillStyle=`rgba(140,206,238,${(w*.62).toFixed(3)})`;c.fillRect(200-h,y0,h*2,7.5);
   for(let j=-2;j<3;j++){const s=Math.sin(k*.8-T*16+j*2.7)*.5+.5;c.strokeStyle=`rgba(255,255,255,${(w*s*.8).toFixed(3)})`;c.lineWidth=1.5;c.beginPath();c.moveTo(200+j*h*.38,y0);c.lineTo(200+j*h*.38,y1);c.stroke()}}
  for(let k=1;k<M;k++){const w=(S.w[k]+S.w[k-1])/2;if(w<.04)continue;const Y=hit(S.x[M-1]),f=j=>ly-4+(Y-ly+4)*Math.pow(j/(M-1),1.25),r=(7-3.2*k/M)*(.4+.6*w)+Math.sin(k*1.1-T*20)*.5;
   c.strokeStyle=`rgba(150,212,242,${(w*.85).toFixed(3)})`;c.lineWidth=r*1.7;c.lineCap='butt';c.beginPath();c.moveTo(S.x[k-1],f(k-1)-.4);c.lineTo(S.x[k],f(k)+.4);c.stroke();c.strokeStyle=`rgba(255,255,255,${(w*.85).toFixed(3)})`;c.lineWidth=r*.45;c.beginPath();c.moveTo(S.x[k-1]-r*.25,f(k-1));c.lineTo(S.x[k]-r*.25,f(k));c.stroke()}
  for(const p of drops){c.fillStyle=`rgba(232,248,255,${Math.min(1,p.l*2.6).toFixed(2)})`;c.beginPath();c.arc(p.x,p.y,1.7,0,7);c.fill()}
  c.setTransform(sc*dpr,0,0,sc*dpr,ox*dpr,oy*dpr);for(const p of powder){c.fillStyle=`rgba(255,106,36,${Math.min(.85,p.l).toFixed(2)})`;c.beginPath();c.arc(p.x,p.y,1.5,0,7);c.fill()}
  for(const p of smoke){const k=p.a/5;const r=4+k*20;c.globalAlpha=.2*Math.min(1,p.a*3)*(1-k);c.drawImage(puff,p.x-r,p.y-r,r*2,r*2)}c.globalAlpha=1;
  const k=sc*.604;$('lotaw').style.transform=`translate(${(ox+79.2*sc+(lx-50)*k).toFixed(1)}px,${(oy+281.3*sc+(ly-30)*k).toFixed(1)}px) rotate(${tilt.toFixed(1)}deg)`}
 const loop=t=>{if(!open)return;let dt=Math.min(.24,(t-last)/1000||0);last=t;for(;dt>0;dt-=.04)step(Math.min(.04,dt));draw();requestAnimationFrame(loop)}; // a slow phone pours just as fast
 // opened and closed by the app. It counts nothing and saves nothing
 let lock=null;const hold=async()=>{try{lock=await navigator.wakeLock?.request('screen')}catch(e){}};
 document.addEventListener('visibilitychange',()=>{if(!open)return;if(document.hidden){down=false;ac?.suspend()}else{wake();hold()}});
 $('shut').onclick=()=>shut();
 function start(sound){open=true;host.hidden=false;host.parentNode.classList.add('inpuja');on=sound;$('snd').setAttribute('aria-pressed',on);for(const e of root.querySelectorAll('[aria-label]')){const q=e._en||=e.getAttribute('aria-label');e.setAttribute('aria-label',T_(q))}$('again').textContent=T_('Offer again');$('gods').querySelectorAll('button').forEach(b=>b.textContent=T_(GODS[b.dataset.g].n));setAuto(false);setup('shiva');size();last=performance.now();requestAnimationFrame(loop);hold();$('shut').focus({preventScroll:true})}
 function shut(){if(!open)return;open=false;host.hidden=true;host.parentNode.classList.remove('inpuja');timers.forEach(clearTimeout);timers=[];drops=[];rings=[];smoke=[];powder=[];if(wg)wg.gain.value=0;ac?.suspend();try{lock?.release()}catch(e){}lock=null;over?.()}
 return{start,shut};
}
window.PUJA = {
  get on() { return open; },
  open(el, sound, closed) { host = el; over = closed; if (!root) { root = host.attachShadow({ mode: 'open' }); root.innerHTML = '<style>' + CSS + '</style>' + HTML; page = build(); } page.start(sound); },
  close() { page?.shut(); }
};
})();
