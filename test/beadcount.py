# Chants past a whole mala with 108 beads, in the new layout and on a temple: the beads and the number always agree. After build-www.py
import os,sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
import flat
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
D=os.path.dirname(os.path.abspath(__file__));s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=D+'/../www'));threading.Thread(target=s.serve_forever,daemon=True).start()
M=open(D+'/mock.js').read();bad=0
def ok(n,c,x=''):
  global bad;bad+=not c;print('PASS' if c else 'FAIL',n,'' if c else x)
SUM="()=>{const g=[...document.querySelectorAll('#mbeads .bd2')].map(x=>+x.getAttribute('opacity'));return [+document.querySelector('#cnt').textContent,g.length?g.filter(x=>x===1).length:document.querySelectorAll('#mbeads .bd[href=\"#bd1\"]').length,document.querySelectorAll('#mbeads > g').length]}"
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
  for wall,n,look in (('vishnuji','108','mala'),('vishnuji','108','whole'),('shivling','108',''),('kedarnath','108','mala'),('black','108','')):
    g=b.new_context(viewport={'width':390,'height':844}).new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.route('**/capacitor.js',lambda r:r.fulfill(body=M,content_type='text/javascript'));g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.wait_for_timeout(500);g.click('.mn >> nth=1');g.click('#sk-s');g.wait_for_timeout(300)
    if (wall,n)==('vishnuji','108'):ok('a new person has 108 beads',g.evaluate(SUM)[2]==108)
    g.evaluate("([w,n,l])=>{document.querySelector('nav [data-v=settings]').click();const m=document.querySelector('#wmore');if(!m.hidden)m.click();document.querySelector(`#walls [data-w=${w}]`).click();if(l)document.querySelector(`#lookn [data-n=${l}]`).click()}",[wall,n,look]);ok(f'{wall} {n}: layout choice only for a full picture',g.evaluate("document.querySelector('#lookb').hidden")==(not look));g.evaluate("document.querySelector('nav [data-v=japa]').click()");g.wait_for_timeout(200);ok(f'{wall} {n} {look}: layout',g.evaluate("document.querySelector('#app').classList.contains('lap')")==(look=='mala'));g.evaluate("document.querySelector('nav [data-v=settings]').click()")
    g.evaluate("document.querySelector('nav [data-v=japa]').click()");g.wait_for_timeout(300)
    wrong=[]
    for i in range(1,112):
      g.evaluate("document.querySelector('#tap').click()");r=g.evaluate(SUM);w=(i-1)%108+1
      if r[:2]!=[w,w]:wrong.append((i,r))
    ok(f'{wall} {n}: beads and number agree for 111 chants',not wrong,wrong[:4]);ok(f'{wall} {n}: {n} beads drawn',r[2]==int(n),r[2]);g.evaluate("document.querySelector('#undo').click()");r=g.evaluate(SUM);ok(f'{wall} {n}: undo',r[:2]==[2,2],r);ok(f'{wall} {n}: no errors',not er,er)
  # the symbol in the centre, chosen in Settings, is drawn, kept after a restart and given back to the mantra
  g=b.new_context(viewport={'width':390,'height':844}).new_page();g.route('**/capacitor.js',lambda r:r.fulfill(body=M,content_type='text/javascript'));U=f'http://127.0.0.1:{s.server_port}/index.html';g.goto(U);g.wait_for_timeout(500);g.click('.mn >> nth=1');g.click('#sk-s');g.wait_for_timeout(300)
  A="()=>document.querySelector('#mala').innerHTML.includes(SYMBOLS.art('gada').slice(0,0)+'rotate(28 50 50)')";P="document.querySelector('#sympick [aria-pressed=true]').dataset.s"
  ok('centre symbol: matches the mantra at first',g.evaluate(P)=='' and not g.evaluate(A));g.click('nav [data-v=settings]');g.click('#sympick [data-s=gada]');ok('centre symbol: drawn',g.evaluate(P)=='gada' and g.evaluate(A));g.wait_for_timeout(1500);g.reload();g.wait_for_timeout(700);ok('centre symbol: kept',g.evaluate(P)=='gada' and g.evaluate(A));g.click('nav [data-v=settings]');g.click('#sympick [data-s=""]');ok('centre symbol: back',not g.evaluate(A))
  # the symbol in the centre fills with gold from below: a part for each bead, all at 108, right after undo and after a restart, for all symbols
  F="()=>{const r=document.querySelector('#symc rect'),s=document.querySelector('#sym'),q=s.getBBox(),m=s.transform.baseVal.consolidate().matrix,a=Math.max(30,m.f+q.y*m.d-3),z=Math.min(314,m.f+(q.y+q.height)*m.d+3),y=+r.getAttribute('y'),h=+r.getAttribute('height');return [+(h/(z-a)*108).toFixed(0),Math.abs(y+h-z)<.3,document.querySelector('#mala').classList.contains('lit')]}"
  g.click('nav [data-v=japa]')
  def tap(n):g.evaluate("n=>{for(let i=0;i<n;i++)document.querySelector('#tap').click()}",n);return g.evaluate(F)
  f=[g.evaluate(F),tap(1),tap(29)];g.evaluate("document.querySelector('#undo').click()");f+=[g.evaluate(F)];ok('gold symbol: 0, 1, 30 and undo',f==[[n,True,False] for n in (0,1,30,29)],f)
  g.wait_for_timeout(1500);g.reload();g.wait_for_timeout(700);f=g.evaluate(F);ok('gold symbol: right after a restart',f==[29,True,False],f)
  e=[]
  for k in g.evaluate("Object.keys(SYMBOLS.list)"):
    g.evaluate("k=>document.querySelector(`#sympick [data-s=${k}]`).click()",k);f=g.evaluate(F)
    if f!=[29,True,False]:e.append((k,f))
  ok('gold symbol: every symbol',not e,e);f=tap(79);ok('gold symbol: all lit at 108',f==[108,True,True],f);g.wait_for_timeout(1900);f=g.evaluate(F);ok('gold symbol: empty for the next round',f==[0,True,False],f)
  g.emulate_media(reduced_motion='reduce');ok('gold symbol: no movement when the phone asks for less',float(g.evaluate("getComputedStyle(document.querySelector('#symc rect')).transitionDuration.split('s')[0]"))<.02)
  # a wallpaper that was taken out: the new picture of the same deity, in the app, after a restart and after an old backup. Counts and settings stay
  g=b.new_context(viewport={'width':390,'height':844}).new_page();g.route('**/capacitor.js',lambda r:r.fulfill(body='',content_type='text/javascript'));g.route('**/native.js',lambda r:r.fulfill(body='',content_type='text/javascript'));g.goto(U);g.wait_for_timeout(300)
  e=g.evaluate("Object.entries(MOVED).filter(([a,b])=>WALLS.some(w=>w.id===a)||!WALLS.some(w=>w.id===b)).flat()");ok('taken out: each leads to a picture that is there',not e,e);e=[]
  for old,new in g.evaluate("Object.entries(MOVED)"):
    g.evaluate("o=>{localStorage.setItem('japa.v1',JSON.stringify({base:{m1:{'2026-12-30':300}},delta:{},meta:{at:1,cur:'m1',mantras:[{id:'m1',name:'ॐ नमः शिवाय',goal:3,target:125000,carry:7}],set:{wall:o,ui:'en',rtime:'05:10'}}}))}",old);g.reload();g.wait_for_timeout(250);g.evaluate("document.querySelector('nav [data-v=settings]').click()");g.wait_for_timeout(60)
    r=g.evaluate("()=>[document.querySelector('#wall').dataset.id,document.querySelector('#app').classList.contains('lap'),document.querySelectorAll('#walls [aria-pressed=true]').length,document.querySelector('#rtime').value,document.querySelector('#n-life').textContent]")
    if r!=[new,True,1,'05:10','307']:e.append((old,r))
  ok('taken out: every old wallpaper, counts and settings kept',not e,e[:3])
print('FAIL' if bad else 'ALL PASSED');sys.exit(bad>0)
