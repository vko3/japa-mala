// Dhyan by the diya (the owner's design and pictures, 2 Jan 2027): fourteen deities as outlines of gold light. Before, they stand in smoke and dim gold; when the
// diya is lit the smoke goes, the gold shines, and the flame breathes with the person. Made from dhyan-urja/index.html in the project files.
// In its own shadow tree, so its short ids and styles cannot touch the app. Minutes, reminders and settings stay in app.js (openDiya). Pictures are in dhyan/.
(function () {
let host, root, page, app;
const CSS = `
:host{--t:env(safe-area-inset-top,0px);--l:env(safe-area-inset-bottom,0px);--black:#100B08;--gold:#FFB347;--cream:#F7E8D0;--amber:#C87929;--soft:#cdb692;--key:#2a211a;--slow:2.6s cubic-bezier(.4,0,.2,1)}
*{box-sizing:border-box;margin:0;min-width:0}
:host{color-scheme:dark;background:#100B08;transition:background-color 3s;overflow-y:auto;user-select:none;-webkit-user-select:none;color:var(--cream);font:17px/1.4 Mukta,sans-serif;-webkit-tap-highlight-color:transparent}
main{position:relative;max-width:460px;height:calc(100% - var(--t) - var(--l));min-height:480px;max-height:940px;margin:var(--t) auto var(--l);overflow:hidden}
h1{font:400 38px/1.1 "Tiro Devanagari Hindi",Georgia,serif}
:host(.lit){background:#070403}
section{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px 18px 18px;transition:opacity .9s;pointer-events:none}
section>*{pointer-events:auto}
section[inert]{opacity:0}section[inert]>*{pointer-events:none}
header{text-align:center}header p{color:var(--soft);font-size:18px;font-variant-numeric:tabular-nums}
.slot{flex:1;width:100%;touch-action:pan-y}
button,select{font:500 17px Mukta,sans-serif;color:var(--cream);border:0;cursor:pointer}
button:focus-visible,select:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
.who{display:flex;align-items:center;justify-content:space-between;width:min(100%,330px)}
.who button{width:52px;height:44px;background:none;color:var(--gold);display:grid;place-items:center}
#name{font-size:21px;font-weight:600}
.who #pick{width:auto;padding:0 12px;display:flex;align-items:center;gap:10px;color:var(--cream)}#pick svg{color:var(--gold);margin-top:3px}
#all{z-index:3;background:var(--black);padding-inline:12px}
#grid{flex:1;width:100%;min-height:0;overflow-y:auto;display:flex;flex-wrap:wrap;justify-content:center;align-content:safe center;gap:3px 0;padding:2px 0 8px}
#grid button{width:33.3%;padding:6px 2px;background:none;font-size:16px;line-height:1.3;color:var(--soft);display:flex;flex-direction:column;align-items:center;gap:4px;border-radius:16px}
#grid button:focus-visible{outline-offset:-2px}
#grid i{width:96px;height:96px;background:url(dhyan/small.webp) 0 0/1344px 96px;opacity:.72}
#grid [aria-pressed=true]{color:var(--cream);font-weight:600;box-shadow:inset 0 0 0 1px #6b5439}#grid [aria-pressed=true] i{opacity:1}
#shut{height:48px;padding:0 34px;border-radius:24px;background:var(--key)}
.seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%}
.seg button{height:44px;border-radius:22px;background:var(--key)}
.seg button[aria-pressed=true]{background:var(--cream);color:#24150a;font-weight:600}
#how{color:var(--soft);font-size:16px;margin-top:-4px}
.snd{display:flex;align-items:center;justify-content:center;gap:16px;width:100%}
.snd select{appearance:none;height:44px;width:200px;padding:0 40px 0 20px;border-radius:22px;box-shadow:inset 0 0 0 1px #6b5439;background:var(--black) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='9'%3E%3Cpath d='M1 1l6 6 6-6' fill='none' stroke='%23FFB347' stroke-width='2'/%3E%3C/svg%3E") no-repeat right 18px center}
#note{color:var(--soft);font-size:14px;margin-top:-6px;text-align:center}#close{position:absolute;right:8px;top:8px;width:48px;height:48px;border-radius:24px;background:none;color:var(--soft);display:grid;place-items:center}#go{width:100%;height:54px;border-radius:27px;background:var(--gold);color:#24150a;font-size:20px;font-weight:600}
#guide{height:124px;display:flex;flex-direction:column;align-items:center;transition:opacity 1s}
#say{font:400 36px/1.2 "Tiro Devanagari Hindi",Georgia,serif}
#sec{color:var(--soft);font-size:18px}
#guide svg{width:210px;height:44px;margin-top:6px}
.off{opacity:0}
.end{display:flex;flex-direction:column;align-items:center;gap:4px}
#out{height:48px;padding:0 30px;border-radius:24px;background:var(--black);box-shadow:inset 0 0 0 1px #a97c43}
#hide{height:44px;padding:0 20px;background:none;color:var(--soft);font-size:16px}
#scene{position:absolute;inset:0;z-index:1}
#scene>*{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform,opacity}
.move{transition:transform var(--slow),opacity var(--slow)}
#fig{filter:saturate(.62) brightness(.74)}.lit #fig{filter:none}
#fig.move{transition:transform var(--slow),filter 3.4s ease-in-out .5s}
#shade{opacity:.9}.lit #shade{opacity:0}
.smoke{overflow:hidden;transition:opacity 2.6s ease-in-out;-webkit-mask:linear-gradient(transparent,rgba(0,0,0,.2) 7%,#000 26%,#000 66%,rgba(0,0,0,.25) 90%,transparent);mask:linear-gradient(transparent,rgba(0,0,0,.2) 7%,#000 26%,#000 66%,rgba(0,0,0,.25) 90%,transparent)}
.smoke canvas{position:absolute;left:-25%;top:-15%;width:150%;height:130%;animation:drift 38s ease-in-out infinite alternate;transition:scale 4.5s ease-out,translate 4.5s ease-out}
#sm1{opacity:.9}#sm2{opacity:.22}#sm2 canvas{animation-duration:27s;animation-direction:alternate-reverse}
.lit .smoke.smoke,.lit #sm1,.lit #sm2{opacity:0;transition:opacity 3.8s ease-in-out .5s}.lit .smoke canvas{scale:1.25;translate:0 -14%}
@keyframes drift{from{transform:translate(-9%,5%) rotate(-2deg)}to{transform:translate(9%,-6%) rotate(3deg)}}
#air{width:600px;height:600px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,179,71,.5),rgba(200,121,41,.27) 26%,rgba(200,121,41,.09) 55%,rgba(200,121,41,.025) 80%,transparent);opacity:0}
#diya{width:300px;height:330px;overflow:visible}
#bowl{filter:brightness(.72);transition:filter 2.5s}.lit #bowl{filter:none}
.spark{width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:radial-gradient(closest-side,#fff0c9,#ffb347 30%,rgba(200,121,41,.25) 55%,transparent);opacity:0}
@media(max-height:700px){section{gap:7px;padding-top:10px;padding-bottom:12px}h1{font-size:32px}#go{height:50px}#guide{height:112px}.end{flex-direction:row;gap:2px}#out{padding:0 20px}#hide{padding:0 10px}}@media(max-height:640px){#note{display:none}section{gap:5px;padding:6px 14px 8px}header p{font-size:16px}#guide{height:106px}.seg button,.snd select{height:44px}}@media(max-width:345px){.end button{font-size:15px;white-space:nowrap;padding:0 9px!important}}
@media(prefers-reduced-motion:reduce){.smoke canvas{animation:none}.move,section{transition-duration:.01s}}
`, HTML = `<main id="main">
<div id="scene" aria-hidden="true">
<div class="smoke" id="sm1"><canvas></canvas></div><canvas id="shade"></canvas><canvas id="fig"></canvas><div class="smoke" id="sm2"><canvas></canvas></div><div id="air"></div>
<svg id="diya" viewBox="50 80 300 330"><defs>
<linearGradient id="g1" x1="0" x2="1"><stop stop-color="#dd8343"/><stop offset=".5" stop-color="#b1532a"/><stop offset="1" stop-color="#6b2c16"/></linearGradient>
<linearGradient id="g2" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ff8f2b"/><stop offset=".55" stop-color="#ffbe45"/><stop offset="1" stop-color="#ffe9a0"/></linearGradient>
<radialGradient id="g3"><stop stop-color="#FFB347" stop-opacity=".55"/><stop offset=".5" stop-color="#C87929" stop-opacity=".22"/><stop offset="1" stop-color="#C87929" stop-opacity="0"/></radialGradient></defs>
<ellipse id="floor" cx="200" cy="396" rx="250" ry="34" fill="url(#g3)" opacity="0"/><ellipse cx="200" cy="395" rx="104" ry="8" fill="#060302" opacity=".8"/>
<g id="bowl"><path d="M70 312C78 374 134 398 200 398S322 374 330 312C300 330 250 336 200 336S100 330 70 312Z" fill="url(#g1)"/><ellipse cx="200" cy="312" rx="131" ry="24" fill="#c86f35"/><ellipse cx="200" cy="313" rx="114" ry="17" fill="#3a170b"/><ellipse cx="200" cy="316" rx="106" ry="12" fill="#8a4a16"/><path d="M98 316Q150 328 200 328T302 316" stroke="#f1b04b" stroke-width="2" fill="none" opacity=".7"/><g id="dots" fill="#f1c27a"></g></g>
<path d="M196 316C194 300 204 296 200 280" stroke="#efe3cc" stroke-width="7" stroke-linecap="round" fill="none"/><path id="wick" d="M200 286V279" stroke="#2a1208" stroke-width="7" stroke-linecap="round" opacity="0"/>
<g id="flame" opacity="0"><path d="M0 0C-34-8-40-50-20-86C-10-106-4-122 0-150C6-120 14-104 24-84C40-50 34-8 0 0Z" fill="url(#g2)"/><path d="M0-4C-18-10-20-36-9-58C-4-68-1-78 0-90C3-76 7-68 12-56C20-36 18-10 0-4Z" fill="#fff8dc"/><ellipse cy="-6" rx="9" ry="8" fill="#5b8bd0" opacity=".45"/></g></svg>
</div>

<section id="before">
<button id="close" aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg></button><header><h1>Dhyan</h1><p>A quiet moment with the diya.</p></header>
<div class="slot" id="slot1"></div>
<div class="who"><button id="prev" aria-label="Previous deity"><svg width="12" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M10 2L2 10l8 8"/></svg></button><button id="pick" aria-haspopup="dialog"><span id="name" aria-live="polite"></span><svg width="13" height="8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1.5 1.5l5 5 5-5"/></svg></button><button id="next" aria-label="Next deity"><svg width="12" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M2 2l8 8-8 8"/></svg></button></div>
<div class="seg" id="min" role="group" aria-label="How long"><button data-v="5">5 min</button><button data-v="10">10 min</button><button data-v="20">20 min</button></div>
<div class="seg" id="pat" role="group" aria-label="Breathing"><button data-v="calm">Calm</button><button data-v="even">Even</button><button data-v="box">Box</button></div>
<p id="how"></p><p id="note"></p>
<div class="snd"><label for="snd">Sound</label><select id="snd"><option value="chime">Soft chime</option><option value="soft">Soft background</option><option value="off">Silence</option></select></div>
<button id="go">Light the diya</button>
</section>

<section id="during" inert>
<header><h1>Dhyan</h1><p id="left">&nbsp;</p></header>
<div class="slot" id="slot2"></div>
<div id="guide"><div id="say"></div><div id="sec"></div>
<svg id="arc" viewBox="0 0 210 44" fill="none" stroke-width="3.5" stroke-linecap="round"><path d="M6 38Q105-22 204 38" stroke="#3b2c1e"/><path id="fill" d="M6 38Q105-22 204 38" pathLength="100" stroke="#FFB347" stroke-dasharray="0 200"/></svg></div>
<div class="end"><button id="out">Put out the diya</button><button id="hide"></button></div>
</section>
<section id="all" role="dialog" aria-label="Choose a deity" inert><header><h1>Dhyan</h1><p>Who will you sit with today?</p></header><div id="grid"></div><button id="shut">Back</button></section>
</main>`;
function build() {
 const FIG={"ganesh":{"name":"Ganesh ji","img":"dhyan/ganesh.webp","box":[60,60,881,1383],"ax":500.5,"z":0.948},"shiva":{"name":"Shiva ji","img":"dhyan/shiva-2.webp","box":[60,60,529,1037],"ax":333.5,"z":0.996},"shivling":{"name":"Shivling","img":"dhyan/shivling.webp","box":[60,60,812,1424],"ax":451.0,"z":0.972},"bhairav":{"name":"Kaal Bhairav","img":"dhyan/bhairav.webp","box":[60,60,733,1503],"ax":426.5,"z":1},"vishnu":{"name":"Vishnu ji","img":"dhyan/vishnu.webp","box":[60,60,437,1139],"ax":278.5,"z":1},"lakshmi":{"name":"Lakshmi Maa","img":"dhyan/lakshmi.webp","box":[60,60,942,1403],"ax":531.0,"z":0.937},"ram":{"name":"Shri Ram","img":"dhyan/ram-2.webp","box":[60,60,574,1484],"ax":347.0,"z":1},"hanuman":{"name":"Hanuman ji","img":"dhyan/hanuman.webp","box":[60,60,1000,1384],"ax":540.0,"z":0.922},"krishna":{"name":"Shri Krishna","img":"dhyan/krishna.webp","box":[60,60,597,1299],"ax":385.5,"z":1},"radha":{"name":"Radha Rani","img":"dhyan/radha-2.webp","box":[60,60,658,1460],"ax":389.0,"z":1},"balaji":{"name":"Tirupati Balaji","img":"dhyan/balaji.webp","box":[60,60,669,1495],"ax":394.5,"z":1},"durga":{"name":"Maa Durga","img":"dhyan/durga.webp","box":[60,60,952,1394],"ax":536.0,"z":0.934},"kali":{"name":"Maa Kali","img":"dhyan/kali.webp","box":[60,60,669,1506],"ax":394.5,"z":1},"saraswati":{"name":"Saraswati Maa","img":"dhyan/saraswati.webp","box":[60,60,994,1447],"ax":557.0,"z":0.933}};
 const $=i=>root.getElementById(i),T_=t=>window.HINDI?HINDI.T(t):t,KEYS=Object.keys(FIG),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const PAT={calm:['In for 4 · Out for 6',[['Breathe in',4],['Breathe out',6]]],even:['In for 5 · Out for 5',[['Breathe in',5],['Breathe out',5]]],box:['In 4 · Hold 4 · Out 4 · Rest 4',[['Breathe in',4],['Hold gently',4],['Breathe out',4],['Rest',4]]]};
 const SETTLE=5;
 let set={who:'ganesh',min:'10',pat:'calm',snd:'chime',guide:true};const save=()=>app.save(set);   // kept with the app's own settings

 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,w);c.height=Math.max(1,h);return c};
 function shade(){                                             // the same figure as a dark form, so that it stands out in the smoke
   const c=$('fig'),d=$('shade'),b=canvas(c.width/5,c.height/5),x=b.getContext('2d');x.imageSmoothingQuality='high';for(let i=0;i<3;i++)x.drawImage(c,0,0,b.width,b.height);
   const e=canvas(b.width/3,b.height/3),y=e.getContext('2d');y.imageSmoothingQuality='high';for(let i=0;i<3;i++)y.drawImage(b,0,0,e.width,e.height);
   for(const[k,s]of[[x,b],[y,e]]){k.globalCompositeOperation='source-in';k.fillStyle='#1a1009';k.fillRect(0,0,s.width,s.height)}
   d.width=c.width/2;d.height=c.height/2;d.style.width=c.style.width;d.style.height=c.style.height;const g=d.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(e,0,0,d.width,d.height);g.drawImage(b,0,0,d.width,d.height)}
 const half=f=>Math.max(f.ax-f.box[0],f.box[0]+f.box[2]-f.ax),fit=(f,w,h)=>Math.min(w/2/half(f),h*f.z/f.box[3]);   // size that fits, with the body on the middle line
 const PAD=36,pics={},picture=f=>{let i=pics[f.img];if(!i){i=pics[f.img]=new Image();i.src=f.img}return i};   // a deity can also be a ready picture of light
 const near=()=>{const i=KEYS.indexOf(set.who);for(const d of[0,1,-1]){const f=FIG[KEYS[(i+d+KEYS.length)%KEYS.length]];if(f.img)picture(f)}};   // fetch only the one shown and its neighbours
 function draw(name,w,h,q){                                     // w, h: the figure's room in css pixels; q: pixels for each
   const f=FIG[name],[bx,by,bw,bh]=f.box,W=Math.round((w+2*PAD)*q),H=Math.round((h+2*PAD)*q),s=fit(f,w,h)*q,ox=W/2-f.ax*s,oy=H-PAD*q-(by+bh)*s;
   if(f.img){const c=$('fig'),i=picture(f);c.width=W;c.height=H;c.style.width=w+2*PAD+'px';c.style.height=h+2*PAD+'px';
     if(i.complete&&i.naturalWidth){const k=c.getContext('2d');k.imageSmoothingQuality='high';k.drawImage(i,ox,oy,i.naturalWidth*s,i.naturalHeight*s);shade()}else i.onload=()=>{if(set.who===name)look(true)};
     }}

 /* ---------- smoke: soft clouds, made once, that only drift ---------- */
 {const R=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)},sm=t=>t*t*(3-2*t);
 const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=sm(x-i),v=sm(y-j),h=(a,b)=>R(a+b*57.3);return(h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v};
 const fog=(x,y)=>{let s=0,a=.5;for(let k=0;k<4;k++){s+=a*noise(x,y);x=x*2.03+11;y=y*2.03+7;a*=.42}return s*1.06};
 [['sm1',0],['sm2',40]].forEach(([id,o])=>{const c=$(id).firstChild,W=c.width=168,H=c.height=224,g=c.getContext('2d'),d=g.createImageData(W,H);
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=x/W*2.3+o,Y=y/H*2.5+o,q=fog(X,Y),v=fog(X+1.5*q+3,Y*.8+1.3*q),t=Math.max(0,Math.min(1,(v-.18)/.6)),i=4*(y*W+x),l=165+78*t;d.data[i]=l;d.data[i+1]=l*.975;d.data[i+2]=l*.94;d.data[i+3]=255*(.16+.8*sm(t))}
   g.putImageData(d,0,0)})}

 /* ---------- where things stand, before and during ---------- */
 $('dots').innerHTML=[...Array(9)].map((_,i)=>{const x=104+i*24,y=356+12*Math.sin(i/8*Math.PI);return`<path d="M${x-8} ${y}Q${x} ${y-16} ${x+8} ${y}Q${x} ${y+9} ${x-8} ${y}Z" opacity="${.9-i*.06}"/>`}).join('');
 let P={},tip={x:0,y:0},drawn='';
 function plan(){
   const m=$('main').getBoundingClientRect(),room=i=>{const r=$(i).getBoundingClientRect();return{x:r.left-m.left,y:r.top-m.top,w:r.width,h:r.height}},a=room('slot1'),b=room('slot2');
   // the bowl is 260 wide in its own drawing and stands between y 288 and 400 of it
   const k1=Math.min(a.w*.3,a.h*.34)/260,k2=Math.min(b.w*.37/260,b.h*.235/278);
   const h1=a.h-112*k1-12,h2=b.h-278*k2-16;                 // above the flame, when lit
   for(const i of['sm1','sm2']){const s=$(i).style;s.width=m.width+'px';s.height=a.h+34+'px';s.transform=`translate(0,${a.y-14}px)`}
   P={w:a.w,h:h1,cx:a.x+a.w/2,f1:{y:a.y+h1,k:1},f2:{y:b.y+h2,k:1},h2,full:m.width*.96,d1:{y:a.y+a.h-4,k:k1},d2:{y:b.y+b.h-6,k:k2}}}
 // when lit, the figure is as large as the room above the flame allows, whatever its shape
 function grow(){const f=FIG[set.who],s=fit(f,P.w,P.h);P.f2.k=Math.min(P.h2*f.z/(f.box[3]*s),P.full/2/half(f)/s)}
 function place(lit,slow){grow();
   const f=lit?P.f2:P.f1,d=lit?P.d2:P.d1;
   for(const i of['fig','shade','diya','air'])$(i).classList.toggle('move',!!slow);
   $('fig').style.transform=$('shade').style.transform=`translate(${P.cx-(P.w/2+PAD)*f.k}px,${f.y-(P.h+PAD)*f.k}px) scale(${f.k})`;
   $('diya').style.transform=`translate(${P.cx-150*d.k}px,${d.y-318*d.k}px) scale(${d.k})`;
   tip={x:P.cx,y:d.y-(318-130)*d.k,k:d.k};$('air').style.transform=`translate(${tip.x-345*d.k}px,${tip.y-345*d.k}px) scale(${d.k*1.15})`}
 function look(force){grow();const id=[set.who,P.w,P.h].join();if(force||id!==drawn){drawn=id;draw(set.who,P.w,P.h,Math.min(3,devicePixelRatio)*Math.max(1,P.f2.k))}}
 function size(){plan();look();place(!!run,false)}

 /* ---------- choosing ---------- */
 function show(){
   $('name').textContent=T_(FIG[set.who].name);$('how').textContent=T_(PAT[set.pat][0]);$('snd').value=set.snd;
   for(const k of['min','pat'])for(const b of $(k).children)b.setAttribute('aria-pressed',b.dataset.v===set[k]);
   $('guide').classList.toggle('off',!set.guide);$('hide').textContent=T_(set.guide?'Hide breathing guide':'Show breathing guide')}
 function step(d){if(run)return;set.who=KEYS[(KEYS.indexOf(set.who)+d+KEYS.length)%KEYS.length];save();near();show();look();if(!calm)for(const i of['fig','shade'])$(i).animate({opacity:[0,i==='fig'?1:.9]},{duration:700,easing:'ease-out'})}
 $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
 const choose=o=>{$('all').inert=!o;$('before').inert=o;if(o){const b=$('grid').children[KEYS.indexOf(set.who)];for(const c of $('grid').children)c.setAttribute('aria-pressed',c===b);b.scrollIntoView({block:'nearest'});b.focus({preventScroll:true})}else $('pick').focus({preventScroll:true})};
 $('grid').innerHTML=KEYS.map((k,i)=>`<button data-k="${k}"><i style="background-position:${-96*i}px 0"></i><span>${FIG[k].name}</span></button>`).join('');
 $('pick').onclick=()=>choose(true);$('shut').onclick=()=>choose(false);
 root.querySelectorAll('h1,header p:not(#left),.seg button,label,option,#go,#shut,#grid span').forEach(e=>e.dataset.t=e.textContent);$('note').dataset.t='If you feel dizzy, stop.';
 $('grid').onclick=e=>{const b=e.target.closest('button');if(!b)return;step(KEYS.indexOf(b.dataset.k)-KEYS.indexOf(set.who));choose(false)};
 let sx=null;$('slot1').onpointerdown=e=>{sx=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)};$('slot1').onpointerup=e=>{if(sx!==null&&Math.abs(e.clientX-sx)>40)step(e.clientX<sx?1:-1);sx=null};$('slot1').onpointercancel=()=>sx=null;
 for(const k of['min','pat'])$(k).onclick=e=>{const b=e.target.closest('button');if(b){set[k]=b.dataset.v;save();show()}};
 $('snd').onchange=()=>{set.snd=$('snd').value;save();if(set.snd==='chime')chime(440,.1)};
 $('hide').onclick=()=>{set.guide=!set.guide;save();show()};

 /* ---------- soft chime ---------- */
 let ac=null;
 function chime(f,vol){if(set.snd!=='chime')return;try{ac||=new(window.AudioContext||window.webkitAudioContext)();ac.resume();const t=ac.currentTime+.03;
   for(const[m,v,d]of[[1,1,4.2],[2.004,.34,2.8],[2.99,.13,1.7],[4.21,.05,.9]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f*m;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol*v,t+.045);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d+.1)}}catch(e){}}

 /* ---------- the sitting ---------- */
 let run=null,lock=null;
 const ease=t=>t*t*(3-2*t),put=(i,x)=>{x=T_(x);if($(i).textContent!==x)$(i).textContent=x};
 const height=(w,u)=>w==='Breathe in'?ease(u):w==='Hold gently'?1:w==='Rest'?0:1-ease(u);
 function flame(on,b,t){                                         // on: how far it is lit, b: the breath, from 0 to 1
   const w=calm?0:(Math.sin(t*5.3)+.7*Math.sin(t*8.9+1))*.008,z=Math.max(.001,on);
   $('flame').setAttribute('transform',`translate(200 284) rotate(${(w*70).toFixed(2)}) scale(${(z*(.84+.1*b+w)).toFixed(4)} ${(z*(.8+.27*b+w*1.6)).toFixed(4)})`);
   $('flame').setAttribute('opacity',Math.min(1,on*3).toFixed(3));$('wick').setAttribute('opacity',on>.1?1:0);
   $('air').style.opacity=(on*(.62+.3*b)).toFixed(3);$('floor').setAttribute('opacity',(on*(.6+.35*b)).toFixed(3))}

 // Urjaa: a few tiny golden sparks, never more than six, that leave the flame and rise slowly past the figure
 const sparks=calm?[]:[...Array(6)].map((_,i)=>{const e=document.createElement('div');e.className='spark';$('scene').append(e);return{e,i,n:0}});
 function urjaa(t,on){for(const p of sparks){const life=13+p.i*1.7,u=t/life+p.i*.377,c=Math.floor(u),q=u-c,r=(Math.sin((c+1)*91.7+p.i*37.1)+1)/2;
   const wide=(r-.5)*P.cx*1.25,x=tip.x+wide*(1-Math.pow(1-q,2))+Math.sin(t*.35+p.i*2)*7,y=tip.y-q*(tip.y-70)*(.75+.25*r);
   p.e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(.45+.4*r).toFixed(2)})`;p.e.style.opacity=(on*.6*Math.sin(Math.PI*Math.min(1,q*1.05))**1.5).toFixed(3)}}

 function screen(lit){$('before').inert=lit;$('during').inert=!lit;$('main').classList.toggle('lit',lit);host.classList.toggle('lit',lit);place(lit,true)}
 function light(){
   if(run)return;const me=run={t0:performance.now(),len:app.secs||+set.min*60,pat:PAT[set.pat][1],now:'',stop:0,from:0};
   $('main').classList.remove('done');$('out').textContent=T_('Put out the diya');$('hide').style.visibility='';put('say','Settle in');put('sec','Rest your eyes on the flame');$('arc').style.opacity=0;put('left',time(me.len));
   show();screen(true);$('out').focus({preventScroll:true});chime(330,.12);app.begin(SETTLE+me.len,set.snd==='soft');
   (async()=>{try{lock=await navigator.wakeLock?.request('screen')}catch(e){}})();
   const total=me.pat.reduce((a,p)=>a+p[1],0);
   const frame=()=>{
     if(run!==me)return;const t=(performance.now()-me.t0)/1000;let on=ease(Math.max(0,Math.min(1,(t-.5)/3.5))),b=.35*on;
     if(me.stop){const q=(performance.now()-me.stop)/1400;if(q>=1)return dark();on=me.on*(1-ease(q));b=me.b}
     else if(t>=SETTLE&&!me.done){
       const s=t-SETTLE;if(s>=me.len)finish(me);
       else{let u=s%total,i=0;while(u>=me.pat[i][1])u-=me.pat[i++][1];const[w,n]=me.pat[i],h=height(w,u/n);
         b=s<1.5&&w==='Breathe in'?Math.max(.35*(1-s/1.5),h):h;
         if(me.now!==w){me.now=w;put('say',w);put('sec',n+' seconds');$('arc').style.opacity=1;app.breath(w);if(w==='Breathe in')chime(440,.075);if(w==='Breathe out')chime(330,.075)}
         $('fill').setAttribute('stroke-dasharray',(h*100).toFixed(2)+' 200');$('fill').style.opacity=h<.004?0:1;put('left',time(Math.ceil(me.len-s)))}}
     if(me.done)b=.5+.2*Math.sin(t*.6);
     me.on=me.stop?me.on:on;me.b=me.stop?me.b:b;flame(on,b,t);urjaa(t,on);requestAnimationFrame(frame)};frame()}
 const time=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')+' left';
 function finish(me){me.done=true;$('main').classList.add('done');$('guide').classList.remove('off');put('say','ॐ शान्तिः');put('sec',Math.round(me.len/60)+' minutes of Dhyan');$('arc').style.opacity=0;put('left','Slowly open your eyes');$('hide').style.visibility='hidden';chime(330,.12);setTimeout(()=>run===me&&chime(440,.1),1800);free();app.end(true,me.len)}
 const free=()=>{try{lock?.release()}catch(e){}lock=null};
 function dark(){run=null;flame(0,0,0);urjaa(0,0);$('main').classList.remove('done');screen(false);free();$('go').focus({preventScroll:true})}
 $('go').onclick=light;$('out').onclick=()=>{if(run&&!run.stop){run.stop=performance.now();if(!run.done){free();app.end(false,(run.stop-run.t0)/1000)}}};
 document.addEventListener('visibilitychange',async()=>{if(!document.hidden&&run&&!run.done&&!run.stop)try{lock=await navigator.wakeLock?.request('screen')}catch(e){}});

 const watch=new ResizeObserver(()=>{if(!host.hidden)size()});watch.observe($('main'));watch.observe($('slot1'));
 $('close').onclick=()=>leave();
 function leave(){if(host.hidden)return;run=null;host.hidden=true;drawn='';$('fig').width=$('shade').width=1;app.closed()}
 return{
   // opens on the page before the diya is lit
   start(s){Object.assign(set,s);if(!FIG[set.who])set.who='ganesh';if(!PAT[set.pat])set.pat='calm';host.hidden=false;host.scrollTop=0;
     for(const e of root.querySelectorAll('[data-t]'))e.textContent=T_(e.dataset.t);for(const e of root.querySelectorAll('[aria-label]')){const q=e._en||=e.getAttribute('aria-label');e.setAttribute('aria-label',T_(q))}
     $('all').inert=true;$('before').inert=false;$('during').inert=true;$('main').classList.remove('lit','done');host.classList.remove('lit');near();show();size();flame(0,0,0);$('go').focus({preventScroll:true})},
   // the phone's Back button and Escape: first the choice of deities, then the diya, then the page
   back(){if(!$('all').inert)choose(false);else if(run&&!run.stop)$('out').click();else leave()},
   get lit(){return!!run}};
}
// which deity goes with the mantra: first by its name and words, then by its symbol
const NAMES = [['bhairav', /bhairav|भैरव/i], ['kali', /kali(?!y|n)|काली|कालिका/i], ['balaji', /venkat|balaji|tirupati|वेंकट|वेङ्कट|बालाजी/i], ['radha', /^(jai )?(shri |sri )?radh|^(जय )?(श्री )?राध/i]];
const SYM = { chakra: 'vishnu', shankh: 'vishnu', lotus: 'lakshmi', eyes: 'durga', face: 'durga', lion: 'durga', veena: 'saraswati', bow: 'ram', flute: 'krishna', gada: 'hanuman', ganesh: 'ganesh' };
window.DHYAN = {
  was: { shiv: 'shiva', vish: 'vishnu', maa: 'durga' }, // names of the pictures before 1.3
  of: (name, sym) => (NAMES.find(r => r[1].test(name)) || [SYM[sym] || 'shiva'])[0],
  get on() { return !!host && !host.hidden; }, get lit() { return !!page?.lit; },
  open(el, set, hooks) { host = el; app = hooks; if (!root) { root = host.attachShadow({ mode: 'open' }); root.innerHTML = '<style>' + CSS + '</style>' + HTML; page = build(); } page.start(set); },
  back() { page?.back(); }
};
})();
