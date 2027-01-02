# The owner's checklist of 2 Jan 2027: one mala is 108, fast taps, undo, closing in the middle, switching, midnight, totals, three phone sizes, and a count that can be read on the gold symbol. After build-www.py
import os,sys,time,threading,http.server,functools
from playwright.sync_api import sync_playwright
import flat
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
D=os.path.dirname(os.path.abspath(__file__));s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=D+'/../www'));threading.Thread(target=s.serve_forever,daemon=True).start()
bad=0
def ok(n,c,x=''):
  global bad;bad+=not c;print('PASS' if c else 'FAIL',n,'' if c else x)
I='''if(!localStorage.getItem('japa.v1'))localStorage.setItem('japa.v1',JSON.stringify({base:{},delta:{},meta:{at:1,cur:'m1',mantras:[{id:'m1',name:'ॐ नमः शिवाय',goal:3,target:125000,carry:0},{id:'m2',name:'श्री राम जय राम जय जय राम',goal:3,target:125000,carry:0}],set:{wall:'shivaji',ui:'en',calmed:'1'}}}))'''
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
  def new(w=390,h=844,at='2027-01-10T10:00:00+05:30'):
    c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,timezone_id='Asia/Kolkata');g=c.new_page();g.er=[];g.on('pageerror',lambda e:g.er.append(str(e)));g.clock.install(time=at);g.add_init_script(I)
    for f in('capacitor','native'):g.route(f'**/{f}.js',lambda r:r.fulfill(body='',content_type='text/javascript'))
    g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.clock.run_for(600);return g
  def look(g):return g.evaluate("()=>{const t=s=>document.querySelector(s).textContent.trim();return [t('#cnt'),t('#n-today'),t('#n-life'),[...document.querySelectorAll('#nums b')].map(x=>x.textContent).join('|')]}")
  def tap(g,n,ms=0): # ms: real fingers on the glass, one every ms. Without it the same count through the button, for getting somewhere
    if not ms:g.evaluate("n=>{for(let i=0;i<n;i++)document.querySelector('#tap').click()}",n);g.clock.run_for(300);return
    q=g.locator('#disc').bounding_box();x,y=q['x']+q['width']/2,q['y']+q['height']/2
    for _ in range(n):t=time.time();g.touchscreen.tap(x,y);g.clock.run_for(ms);time.sleep(max(0,t+ms/1000-time.time()))
  def back(g):g.evaluate("document.querySelector('#app').classList.remove('calm')");g.evaluate("document.querySelector('#undo').click()")
  num=lambda t:int(''.join(c for c in t if c.isdigit()) or 0)
  g=new();N=lambda:num(g.evaluate("document.querySelector('#n-life').textContent"));C=lambda:num(g.evaluate("document.querySelector('#cnt').textContent"))
  for _ in range(3):back(g)
  ok('undo at zero stays at zero',(C(),N())==(0,0),look(g))
  tap(g,57,150);ok('57 finger taps count 57',(C(),N())==(57,57),look(g));g.reload();g.clock.run_for(600);ok('closing at 57 comes back at 57',(C(),N())==(57,57),look(g))
  tap(g,10);g.reload();g.clock.run_for(600);ok('67 too',(C(),N())==(67,67),look(g))
  tap(g,40);tap(g,1);r=look(g);ok('108 taps: full mala',C()==108 and N()==108 and g.evaluate("document.querySelector('#mala').classList.contains('lit')"),r);back(g);ok('undo right at 108 goes back to 107',(C(),N())==(107,107),look(g));ok('and the glow and full gold go',not g.evaluate("document.querySelector('#mala').matches('.lit,.done')"))
  M=lambda:g.evaluate("document.querySelector('#nums').innerText.replace(/\\s+/g,' ')");tap(g,1);g.clock.run_for(4000);ok('exactly one mala',C()==0 and N()==108 and M().startswith('1 of 3'),M());back(g);ok('undo after the mala has ended: 107, no mala',(C(),N())==(107,107) and M().startswith('0 of 3'),M());tap(g,1);g.clock.run_for(4000)
  for ms in(105,130):
    a=N();tap(g,60,ms);ok(f'60 fast taps, one every {ms} ms: none lost, none twice',N()==a+60,N()-a)
  a=N();c=C();g.evaluate("document.querySelector('#walls [data-w=ramji]')?.click()||0");ok('another picture keeps the count',(C(),N())==(c,a),look(g))
  sw=lambda i:g.evaluate("i=>{document.querySelector('#app').classList.remove('calm');(document.querySelector('#mname').offsetHeight?document.querySelector('#mset'):document.querySelector('#mset')).click()}",i)
  def choose(name):
    g.evaluate("document.querySelector('#app').classList.remove('calm')");g.evaluate("document.querySelector('#mset').click()");g.clock.run_for(300)
    if not g.evaluate("n=>{const e=[...document.querySelectorAll('#sbox .mn,#sbox button')].find(b=>b.textContent.includes(n));if(!e)return false;e.click();return true}",name):return False
    g.clock.run_for(300);g.evaluate("document.querySelector('#sk-s')?.click()");g.evaluate("document.querySelector('#sheet').hidden||document.querySelector('#sx').click()");g.clock.run_for(300);return True
  okc=choose('श्री राम');ok('another mantra has its own count',okc and C()==0,(okc,look(g)));tap(g,7);choose('ॐ नमः शिवाय');ok('and the first one is where it was',(C(),N())==(c,a),look(g));choose('श्री राम');ok('and the second one too',C()==7,look(g))
  for v in('panchang','vrat','history','settings','japa'):g.evaluate("v=>document.querySelector(`nav [data-v=${v}]`).click()",v);g.clock.run_for(200)
  ok('looking at the other pages keeps the count',C()==7,look(g))
  g.evaluate("document.querySelector('#dhome').click()");g.clock.run_for(400);g.evaluate("document.querySelector('#diya').shadowRoot.getElementById('go').click()");g.clock.run_for(20000);g.evaluate("document.querySelector('#diya').shadowRoot.getElementById('out').click()");g.clock.run_for(3000);g.evaluate("document.querySelector('#diya').hidden||document.querySelector('#diya').shadowRoot.getElementById('out').click()");ok('Dhyan counts nothing',C()==7,look(g));ok('no errors',not g.er,g.er)
  # midnight with the app open
  g=new(at='2027-01-10T23:58:00+05:30');tap(g,30);a=look(g);g.clock.run_for(5*60e3);r=look(g);ok('after midnight today starts at 0 and the total stays',a[1]=='30' and num(r[1])==0 and num(r[2])==30,(a,r));tap(g,5);r=look(g);ok('new chants belong to the new day',num(r[1])==5 and num(r[2])==35,r)
  # three phones: everything can be reached, nothing overlaps, the mala is large
  for w,h in((375,667),(390,844),(412,915),(360,640),(320,568)):
    for wall in('shivaji','ramdarbar','ashtalakshmi','kedarnath'):
      g=new(w,h);g.evaluate("w=>document.querySelector(`#walls [data-w=${w}]`)?.click()",wall) if g.evaluate("w=>{document.querySelector('nav [data-v=settings]').click();const m=document.querySelector('#wmore');if(!m.hidden)m.click();return !!document.querySelector(`#walls [data-w=${w}]`)}",wall) else 0
      g.evaluate("document.querySelector('nav [data-v=japa]').click()");g.clock.run_for(400)
      r=g.evaluate("""()=>{const q=s=>[...document.querySelectorAll(s)].filter(e=>e.offsetParent).map(e=>[s,e.getBoundingClientRect()]);const L=[...q('#undo'),...q('#voice'),...q('#dhome'),...q('#more'),...q('nav button'),...q('#nums button')],o=[];for(const [s,r] of L){if(r.left<-1||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1)o.push(s+' outside');if(r.height<43)o.push(s+' low '+r.height);if(s!=='#nums button'){const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!e||!e.closest('button'))o.push(s+' covered')}}for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i][1],b=L[j][1];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)o.push(L[i][0]+' on '+L[j][0])}const m=document.querySelector('#mbeads').getBoundingClientRect();return [o,Math.round(m.width),document.documentElement.scrollWidth<=innerWidth]}""")
      ok(f'{w}x{h} {wall}: controls free, mala {r[1]} px wide',not r[0] and r[2] and r[1]>=w*.44,r)
  # the count against the gold symbol, half and full: contrast of the number with what lies behind it
  g=new();e=g.evaluate("""()=>{const L=c=>{const f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])},P=s=>{const d=document.createElement('canvas').getContext('2d');d.fillStyle=s;d.fillRect(0,0,1,1);return [...d.getImageData(0,0,1,1).data].slice(0,3)},R=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)},o=[];for(const w of [...WALLS,...[['#231d18','#130f0c','#f3e2bd'],['#fff0cf','#f6c778','#5a1e0c'],['#fffaf0','#f4dfb4','#5a2410'],['#0c0c0e','#0c0c0e','#fff7ea']].map((t,i)=>({id:'theme'+i,disc:t.slice(0,2),ink:t[2]}))]){const ink=P(w.ink);for(const d of w.disc){const q=P(d);const pale=/^#[ef]/i.test(w.ink);for(const [n,c,a] of pale?[['half',[143,92,0],.72],['full',[138,86,0],1]]:[['half',[217,138,16],.72],['full',[245,163,0],1]]){const m=q.map((v,i)=>v*(1-a)+c[i]*a);o.push([w.id,n,+R(ink,m).toFixed(1)])}}}return o.sort((a,b)=>a[2]-b[2])}""")
  ok(f'the count can be read on the gold symbol, lowest contrast {e[0]}',e[0][2]>=4.5,[x for x in e if x[2]<4.5])
print('FAIL' if bad else 'ALL PASSED');sys.exit(bad>0)
