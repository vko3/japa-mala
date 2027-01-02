# Real finger touches through the browser: what counts and what must not, the centre symbols, and the week of habit.
import threading,http.server,functools
from playwright.sync_api import sync_playwright
import flat
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',8160),functools.partial(H,directory='app'));threading.Thread(target=s.serve_forever,daemon=True).start()
def ok(n,c,x=''):print(('PASS ' if c else 'FAIL ')+n,x if not c else '')
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  for w,h in((390,800),(320,568),(820,1100)):
    c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,timezone_id='Asia/Kolkata');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto('http://127.0.0.1:8160/index.html',wait_until='domcontentloaded');g.wait_for_timeout(400);g.click('.mn');g.click('#sk-s');cd=c.new_cdp_session(g)
    g.evaluate("(()=>{document.querySelector('nav').scrollIntoView({block:'center'});document.querySelector('#app').scrollTop=999;document.querySelector('#wall').scrollTop=999})()");ok(f'{w}: the app cannot slide up',g.evaluate("['html','body','#app','#wall'].every(s=>document.querySelector(s).scrollTop===0)"))
    T=lambda t,pts:cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    def tap(x,y,gap=140):T('touchStart',[(x,y)]);T('touchEnd',[]);g.wait_for_timeout(gap)
    n=lambda:int(g.inner_text('#n-today'));r=g.evaluate("(()=>{const t=document.querySelector('#mala').getScreenCTM(),b=document.querySelector('#tap').getBoundingClientRect();return [t.e+180*t.a,t.f+172*t.a,t.a,b.left,b.top,b.right,b.bottom]})()");x,y,k=r[:3]
    tap(x,y);ok(f'{w}: middle of the mala counts',n()==1,n());tap(x+158*k,y);ok('a bead counts',n()==2,n())
    for q in((r[3]+4,r[4]+4),(r[5]-4,r[4]+4),(r[3]+4,r[6]-4),(r[5]-4,r[6]-4),(x,min(y+300*k,r[6]-2) if y+300*k<r[6] else r[6]-2)):
      if q[1]<h-60:tap(*q)
    ok('corners and below the mala do not count',n()==2,n())
    for _ in range(30):tap(x,y,110)
    ok('30 quick taps all count',n()==32,n())
    ok('while chanting the rest fades',g.evaluate("document.querySelector('#app').classList.contains('calm')"));g.wait_for_timeout(700);ok('mala, count and mantra stay',g.evaluate("['#cnt','#mala','#mname'].every(s=>+getComputedStyle(document.querySelector(s)).opacity>.7)&&getComputedStyle(document.querySelector('nav')).opacity==='0'"));U=g.locator('#undo').bounding_box();tap(U['x']+U['width']/2,U['y']+U['height']/2);ok('a tap beside brings it back and presses nothing',n()==32 and not g.evaluate("document.querySelector('#app').classList.contains('calm')"),n())
    T('touchStart',[(x-60,y)]);[T('touchMove',[(x-60+i*12,y)]) for i in range(10)];T('touchEnd',[]);g.wait_for_timeout(150);ok('a swipe does not count',n()==32,n())
    T('touchStart',[(x,y)]);T('touchStart',[(x,y),(x+40,y)]);T('touchEnd',[]);g.wait_for_timeout(150);ok('two fingers together count once',n()==33,n())
    g.evaluate("([x,y])=>{const t=document.querySelector('#tap'),f=(e,i)=>t.dispatchEvent(new PointerEvent(e,{pointerId:i,button:0,bubbles:true,clientX:x,clientY:y}));f('pointerdown',50);f('pointerup',50);f('pointerdown',51);f('pointerup',51)}",[x,y]);g.wait_for_timeout(150);ok('a bounce counts once',n()==34,n())
    T('touchStart',[(x,y)]);g.wait_for_timeout(900);T('touchEnd',[]);g.wait_for_timeout(150);ok('a slow press counts once',n()==35,n())
    g.keyboard.press('Space');ok('space key counts',n()==36,n());ok('no +1 mala button',not g.query_selector('#plus'))
    g.click('#more');g.click('#dchant');g.wait_for_timeout(100);tap(r[3]+20,h-60);ok('dimmed screen counts anywhere',n()==37,n());g.click('#unfocus')
    if w==390:
      g.click('nav [data-v=history]');g.click('#hreal');g.fill('#rm-n','2');g.click('#rm-s');g.click('nav [data-v=japa]');ok('malas from real beads',n()==37+216,n());g.click('#toast button');ok('and undo',n()==37,n())
      M=g.evaluate("Object.fromEntries(MANTRAS.map(m=>[m.en,SYMBOLS.guess(m.hi)]))");
      for a in M.items():print('   ',a)
      ok('own mantra words',g.evaluate("[['Om Namo Lakshmi',''],['जय अम्बे गौरी',''],['Jai Bholenath',''],['Shri Hari Vishnu',''],['Sai Ram',''],['Waheguru',''],['Jai Gurudev','']].map(a=>SYMBOLS.guess(...a)).join()")=='lotus,eyes,trishul,chakra,bow,om,om',g.evaluate("[['Om Namo Lakshmi',''],['जय अम्बे गौरी',''],['Jai Bholenath',''],['Shri Hari Vishnu',''],['Sai Ram',''],['Waheguru',''],['Jai Gurudev','']].map(a=>SYMBOLS.guess(...a)).join()"))
      g.click('#mset');g.click('[data-e]');g.click('#em-y [data-s=diya]');g.locator('#em-y').scroll_into_view_if_needed();g.screenshot(path='/tmp/pick.png');g.click('#em-s');ok('chosen symbol shows',g.get_attribute('#sym','data-k')=='diya');g.wait_for_timeout(100);g.reload(wait_until='domcontentloaded');g.wait_for_timeout(300);ok('and stays',g.get_attribute('#sym','data-k')=='diya')
      # a run of days that skips days the person left out
      g.evaluate("(()=>{const s=JSON.parse(localStorage['japa.v1']),d=new Date(),k=n=>{const q=new Date(d.getFullYear(),d.getMonth(),d.getDate()-n);return q.getFullYear()+'-'+String(q.getMonth()+1).padStart(2,'0')+'-'+String(q.getDate()).padStart(2,'0')};s.delta.m1={[k(0)]:108,[k(1)]:108,[k(3)]:108};localStorage['japa.v1']=JSON.stringify(s);window.GAP=(new Date(d.getFullYear(),d.getMonth(),d.getDate()-2).getDay()+6)%7})()");gap=g.evaluate('GAP');g.reload(wait_until='domcontentloaded');g.wait_for_timeout(300);g.click('nav [data-v=history]');ok('a missed day ends the run','2 days in a row' in g.inner_text('#hbody'));g.screenshot(path='/tmp/hist.png')
      g.click('nav [data-v=settings]');g.click(f'#rdays button:nth-child({gap+1})');g.click('nav [data-v=history]');ok('a day off does not','3 days in a row' in g.inner_text('#hbody'))
    ok('no script errors',not er,er);c.close()
