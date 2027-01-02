import threading,http.server,functools,re,json
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',8140),functools.partial(H,directory='app'));threading.Thread(target=s.serve_forever,daemon=True).start()
U='http://127.0.0.1:8140/index.html';AX=open('axe/package/axe.min.js').read()
# shared fake account so two "devices" can use the same data
STORE={'doc':None}
def ctx(b,vp=(390,800),online=True,**k):
  c=b.new_context(viewport={'width':vp[0],'height':vp[1]},timezone_id='Australia/Sydney',**k)
  c.expose_function('srvGet',lambda:STORE['doc']);c.expose_function('srvSet',lambda d:STORE.__setitem__('doc',d))
  c.add_init_script('''window.net=true;const L=[];const snap=j=>({exists:!!j,data:()=>JSON.parse(j),metadata:{fromCache:false,hasPendingWrites:false}});
  const doc={get:async()=>{if(!net)throw{code:'unavailable'};return snap(await srvGet())},set:async d=>{if(!net)throw{code:'unavailable'};await srvSet(JSON.stringify(d));L.forEach(f=>f(snap(JSON.stringify(d))))},onSnapshot:f=>{L.push(f);srvGet().then(j=>f(snap(j)))}};
  window.claude={use:async n=>({db:{doc:()=>doc},user:{id:async()=>'u'}})[n]||null}''')
  g=c.new_page();g.errs=[];g.on('pageerror',lambda e:g.errs.append(str(e)));g.goto(U,wait_until='domcontentloaded');g.wait_for_timeout(700);return g
tap=lambda g,n:g.evaluate("n=>{for(let i=0;i<n;i++)document.querySelector('#tap').click()}",n)
today=lambda g:g.evaluate("document.querySelector('#n-today').textContent")
def ok(n,c,x=''):print(('PASS ' if c else 'FAIL ')+n,x)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  g=ctx(b);ok('new person is asked for a mantra',g.is_visible('#sheet'));g.click('.mn');g.click('#sk-s')
  tap(g,500);ok('500 fast taps',today(g)=='500',today(g));g.wait_for_timeout(1600);ok('saved to account','500' in STORE['doc'])
  g.reload(wait_until='domcontentloaded');g.wait_for_timeout(700);ok('kept after reload',today(g)=='500',today(g))
  # two devices
  h=ctx(b);ok('second device sees it',today(h)=='500',today(h))
  h.evaluate('net=false');tap(h,30);h.wait_for_timeout(1500);tap(g,20);g.wait_for_timeout(1600);h.evaluate('net=true');h.evaluate("document.dispatchEvent(new Event('visibilitychange'))");tap(h,1);h.wait_for_timeout(1700)
  if '551' not in STORE['doc']:h.wait_for_timeout(16000)
  d=json.loads(STORE['doc'])['days'];v=[x for m in d.values() for x in m.values()];ok('two devices, one offline: nothing lost',v==[551],v)
  # midnight
  g.evaluate("()=>{const o=Date.now,R=Date;const sh=24*3600e3;window.Date=class extends R{constructor(...a){a.length?super(...a):super(o()+sh)}static now(){return o()+sh}}}");tap(g,2);ok('after midnight a new day starts',today(g)=='2',today(g));g.close();h.close()
  # damaged storage and no storage
  c=b.new_context(viewport={'width':390,'height':800});c.add_init_script("try{localStorage.setItem('japa.v1','{broken')}catch(e){}");q=c.new_page();er=[];q.on('pageerror',lambda e:er.append(str(e)));q.goto(U,wait_until='domcontentloaded');q.wait_for_timeout(500);ok('damaged saved data still opens',not er and q.is_visible('#sheet'),er);c.close()
  c=b.new_context(viewport={'width':390,'height':800});c.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('no')}})");q=c.new_page();er=[];q.on('pageerror',lambda e:er.append(str(e)));q.goto(U,wait_until='domcontentloaded');q.wait_for_timeout(500);ok('works with storage blocked',not er,er);c.close()
  # script injection through a mantra name
  STORE['doc']=None;g=ctx(b);g.click('#sbox summary');g.fill('#own-n','<img src=x onerror=window.HACK=1>');g.click('#own-s');g.click('#sk-s');g.click('nav [data-v=history]');g.click('nav [data-v=japa]');g.click('#mname:visible,#mtext:visible');g.wait_for_timeout(200);ok('mantra text cannot run code',not g.evaluate('window.HACK'));g.click('#sx')
  # screens, sizes, overflow, accessibility
  g.evaluate(AX)
  for vp in[(320,568),(360,640),(390,800),(430,932),(820,1100),(1280,720),(740,360)]:
    g.set_viewport_size({'width':vp[0],'height':vp[1]})
    for t in['japa','panchang','vrat','history','settings']:
      g.click(f'nav [data-v={t}]');g.wait_for_timeout(60)
      o=g.evaluate("(()=>{const v=document.querySelector('.view:not([hidden])');const w=v.clientWidth;const bad=[...v.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&!e.closest('#malas')&&!e.closest('svg')&&(r.right>v.getBoundingClientRect().right+1||r.left<v.getBoundingClientRect().left-1)});return [v.scrollWidth>w,bad.length,bad[0]&&bad[0].outerHTML.slice(0,80)]})()")
      if o[0] or o[1]:ok(f'layout {vp} {t}',False,o)
    g.click('nav [data-v=japa]');r=g.evaluate("(()=>{const m=document.querySelector('#mala').getBoundingClientRect(),n=document.querySelector('#nums').getBoundingClientRect(),v=document.querySelector('#v-japa');return [Math.round(m.height),Math.round(n.top-m.bottom),v.scrollHeight-v.clientHeight]})()");print('  mala',vp,r)
    g.click('#dhome');g.wait_for_timeout(60);r=g.evaluate("(()=>{const e=document.querySelector('#diya'),b=document.querySelector('#diya').shadowRoot.getElementById('go').getBoundingClientRect();return [e.scrollHeight-e.clientHeight,Math.round(b.bottom),innerHeight,e.scrollWidth>e.clientWidth]})()");print('  diya',vp,r);g.click('#diya #close')
  g.set_viewport_size({'width':390,'height':800})
  seen={}
  def ax(n):
    for v in g.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa']}).then(r=>r.violations.map(v=>[v.id,v.impact,v.nodes.length,v.nodes[0].target.join(' '),v.nodes[0].failureSummary.slice(0,220)]))"):print('  A11Y',n,v)
  for t in['japa','panchang','vrat','history','settings']:g.click(f'nav [data-v={t}]');g.wait_for_timeout(80);ax(t)
  g.click('nav [data-v=japa]');g.click('#mname:visible,#mtext:visible');ax('mantra');g.click('#sx');g.click('#mset');ax('picker');g.click('#sx');g.click('#sank');ax('sankalp');g.click('#sx');g.click('#more');ax('more');g.click('#reset');ax('reset');g.click('#sx');g.click('#dhome');ax('diya');g.click('#diya #close')
  # speed on a slow phone
  cd=g.context.new_cdp_session(g);cd.send('Emulation.setCPUThrottlingRate',{'rate':6});
  for t in['panchang','vrat','history','settings']:print('  slow phone',t,g.evaluate(f"(()=>{{const a=performance.now();document.querySelector('nav [data-v={t}]').click();document.body.offsetHeight;return Math.round(performance.now()-a)}})()"),'ms')
  g.click('nav [data-v=japa]');print('  slow phone tap',g.evaluate("(()=>{const a=performance.now();for(let i=0;i<50;i++)document.querySelector('#tap').click();document.body.offsetHeight;return ((performance.now()-a)/50).toFixed(1)})()"),'ms')
  ok('no script errors',not g.errs,g.errs)
