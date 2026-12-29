# Opens every screen in Hindi and lists text that is still in English. CHROME=/path/to/chrome python3 test/hindi.py  (after build-www.py)
import re,threading,http.server,functools,os,sys,json
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='www'));threading.Thread(target=s.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{s.server_port}/index.html'
M=open('test/mock.js').read();miss=set();er=[];seen=[]
def ok(n,c,x=''):print(('PASS ' if c else 'FAIL ')+n,x if not c else '')
LEFT="""()=>{const o=[...HINDI.miss],w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode()){const p=n.parentElement;if(!/[A-Za-z]{2}/.test(n.nodeValue)||p.closest('script,style,template,textarea,#pl-z,[data-notr],.hi:not(section)'))continue;o.push(n.nodeValue.trim())}return o}"""
BACK="""(()=>{const o=[],w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode()){const p=n.parentElement;if(/[\u0900-\u097f]/.test(n.nodeValue)&&p.checkVisibility()&&!p.closest('script,style,template,textarea,[data-notr],.hi:not(section),#toast'))o.push(n.nodeValue.trim())}return [...new Set(o)]})()"""
WIDE="()=>[...document.querySelectorAll('button,.dim,p,h1,h2,h3,b,dt,dd')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+3&&getComputedStyle(e).display!='inline'&&getComputedStyle(e).overflow=='visible').map(e=>e.textContent.trim().slice(0,40))"
# messages that only come up when something goes wrong are read from the code itself
src=''.join(re.sub(r'(?m)^\s*//.*|/\*[\s\S]*?\*/','',open(f).read()) for f in('app/app.js','native.js'))
lit=sorted({re.sub(r"\\(.)",r"\1",x) for x in re.findall(r"'([A-Z](?:[^'\\\n<>{}$]|\\.)* (?:[^'\\\n<>{}$]|\\.)+[.\w])'",src)})
PART={'Google Calendar','Google Drive','Japa Mala backup.json','Japa Mala feedback','Japa mala backup','Most households keep','Vaishnava temples keep','The dates most households in India keep.','Vaishnava temple dates.','This sankalp has finished'} # names, and pieces of longer lines that are translated whole
lit=[x for x in lit if x not in PART]
def static(g):return g.evaluate("l=>{HINDI.set(true);return l.filter(t=>/[A-Za-z]{2}/.test(HINDI.T(t))&&(HINDI.T(t)===t||/[a-z]{2,} [a-z]{2,}/.test(HINDI.T(t))))}",lit)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  for native in (True,False):
    c=b.new_context(viewport={'width':360,'height':740},timezone_id='Asia/Kolkata',locale='hi-IN')
    if native:c.route('**/capacitor.js',lambda r:r.fulfill(body=M,content_type='text/javascript'))
    else:c.route('**/native.js',lambda r:r.fulfill(body='',content_type='text/javascript'));c.route('**/capacitor.js',lambda r:r.fulfill(body='',content_type='text/javascript'))
    g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.goto(U);g.wait_for_timeout(500);n=[0]
    def look(name):
      g.wait_for_timeout(60);miss.update((x,name) for x in g.evaluate(LEFT));w=g.evaluate(WIDE)
      if w:seen.append((name,w[:4]))
      if os.environ.get('PICS'):g.screenshot(path=f"{os.environ['PICS']}/{'a' if native else 'w'}{n[0]:02d}-{name}.png");n[0]+=1
    js=lambda e:g.evaluate(e);T="n=>{for(let i=0;i<n;i++)document.querySelector('#tap').click()}"
    ok('Hindi by itself on a Hindi phone',js("HINDI.on"));look('welcome')
    for k in js("[...document.querySelectorAll('#mg button')].map(b=>b.dataset.n)"):g.click(f'#mg [data-n={k}]');look('mantras')
    g.click('#mk-set');look('set');[(g.click('#es-a'),look('pick'),g.click('.mn >> nth=%d'%i)) for i in (0,1)];g.fill('#es-c','60480');look('set2');g.click('#es-s');g.wait_for_timeout(100);look('japa')
    g.evaluate(T,108);look('mala done');g.wait_for_timeout(1700);look('next');g.click('#mset');look('showset');g.click('#sx');g.click('#more');look('more');g.click('#reset');look('reset')
    g.click('#r3');look('r3');g.click('#r0');look('undo');g.evaluate(T,120);look('sankalp done')
    for k in ('daily','hk','anu','own'):g.click('#sank');g.click(f'#sk-p [data-n={k}]');look('sankalp '+k);g.click('#sx')
    g.click('#sank');g.click('#sk-d [data-n="40"]');look('sankalp 40');g.click('#sk-s');look('japa 40')
    g.click('#mset');g.click('#ss-o');look('lists');g.click('[data-e]');look('edit set');g.click('#sx');g.click('#mname:visible,#mtext:visible');look('about mantra');g.click('#am-c');g.click('#ss-o');g.click('.mn >> nth=2');look('one');g.click('#sk-s');g.click('#mset');g.click('#sbox [data-e] >> nth=1');look('edit mantra');g.click('#em-d');look('remove');g.click('#sx')
    g.click('#more');g.click('#dopen');look('diya')
    for k in ('calm','even','box'):g.click(f'#dpat [data-n={k}]');look('diya '+k)
    g.click('#ddr [data-n="0"]');look('diya quiet');g.click('#dgo');g.wait_for_timeout(200);look('diya lit');g.wait_for_timeout(3300);look('breathe');g.wait_for_timeout(4300);look('breathe2');g.click('#dx');look('out');g.click('#dx')
    for v in ('panchang','vrat','history','settings'):g.click(f'nav [data-v={v}]');g.wait_for_timeout(200);js("document.querySelectorAll('details').forEach(d=>d.open=true)");look(v)
    g.click('nav [data-v=panchang]')
    for i in range(int(os.environ.get('DAYS','40'))):
      g.click('#pnext');js(f"document.querySelector('[data-ch=\"{i%2}\"]').click()");look('panchang')
    g.click('nav [data-v=vrat]')
    for f in ('fest','shiva','moon','ekadashi'):g.click(f'[data-f={f}]');look('vrat '+f)
    g.click('nav [data-v=settings]');g.select_option('#trad','vaish');g.select_option('#mstyle','am');g.click('nav [data-v=vrat]');look('vaishnava')
    g.click('nav [data-v=history]');g.click('#hreal');look('real');g.click('#rm-s');look('added');g.click('#htot');look('total');g.fill('#ot-n','500');g.click('#ot-s');look('saved');g.click('#hadd');look('day');g.click('#ed-s');look('hist')
    g.click('nav [data-v=settings]');g.click('#splace');js("document.querySelector('#sbox details').open=true");look('place');g.fill('#pl-a','80');g.click('#pl-s');look('bad place')
    for q in 'abcdefghijklmnoprstuvw':g.fill('#pl-q',q);look('cities')
    if native:g.click('#pl-g');g.wait_for_timeout(200);look('located')
    else:g.click('#sx')
    for i in ('privacy','about'):g.click('#'+i);look(i);g.click('#sx')
    for i in ('hconch','rek','bksw','bkres'):
      if g.is_visible('#'+i) and g.is_enabled('#'+i):g.click('#'+i);g.wait_for_timeout(250);look(i)
    if native:
      for i in ('rday','reve','rplay','rtest','rfe','reve','reve','rday','rek','rfe','wadd'):g.click('#'+i);g.wait_for_timeout(300);look(i)
      miss.update((x,'notification') for x in js("Object.values(N.sched).flatMap(x=>[x.title,x.body]).filter(x=>/[A-Za-z]{2}/.test(x))"));miss.update((x,'widget') for x in js("(()=>{const w=JSON.parse(N.widget);return [w.name,w.goal,w.goal0,...Object.values(w.tithi),...w.days.flatMap(d=>[d.text,d.today])].filter(x=>/[A-Za-z]{2}/.test(x))})()"))
    else:
      for i in ('rday','rics'):g.click('#'+i);g.wait_for_timeout(300);look(i)
    g.click('nav [data-v=japa]');g.wait_for_timeout(50);g.click('#mset');g.click('#sbox [data-m] >> nth=0');g.click('#mset');look('other lists');g.click('#sx');g.click('#voice');look('voice');g.query_selector('#sbox [data-i="0"]') and g.click('#sbox [data-i="0"]');look('teach');g.click('#vt-b');g.wait_for_timeout(300);look('no mic');g.click('#sx')
    # walls in every group, then back to English
    g.click('nav [data-v=settings]');g.select_option('#ui','en');g.wait_for_timeout(150);d=js("[...document.querySelectorAll('nav button')].map(b=>b.textContent.trim()).join()");ok('back to English',d=='Japa,Panchang,Vrat,History,Settings',d);x=[]
    for v in ('japa','panchang','vrat','history','settings'):g.click(f'nav [data-v={v}]');g.wait_for_timeout(150);x+=[v+': '+t for t in js(BACK)]
    ok('no Hindi left behind',not [t for t in x if not re.search('ॐ|भाषा',t) and not (t.startswith('panchang: ') and ' ' not in t[10:])],x)
    miss.update((x,'in the code') for x in static(g))
NAMES=re.compile(r'Google (Drive|Calendar)?|Chrome|Claude|connectors?|Widgets|Allow|Language|JPG|PNG|Astronomy Engine|Don Cross|MIT License|Mukta|Ek Type|Tiro (Devanagari Hindi|Typeworks)|SIL Open Font License|Capacitor|Ionic|Soundwave Production Kota')
m={}
miss={(t,w) for t,w in miss if not (re.search('[\u0900-\u097f]',t) and not re.search('[A-Za-z]',NAMES.sub('',t))) and not t.startswith('Om Asato')} # names stay in English, and so does a mantra in English letters
for t,w in miss:m.setdefault(t,w)
ok('every piece of text has Hindi',not m,len(m));print('\n'.join(f'  {k}   [{v}]' for k,v in sorted(m.items())))
ok('nothing cut off on a 360 wide phone',not seen,seen);ok('no errors',not er,er[:3])
