# The Dhyan picture goes with the mantra, can be changed, is remembered, and fits on small phones
import threading,http.server,functools,sys,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));bad=0
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R+'/www'));threading.Thread(target=s.serve_forever,daemon=True).start()
M=open(R+'/test/mock.js').read()
def ok(n,c,x=''):
  global bad;bad+=not c;print('PASS' if c else 'FAIL',n,x)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--no-sandbox'])
  def new(**k):
    g=b.new_context(viewport={'width':360,'height':780},**k).new_page();g.on('pageerror',lambda e:ok('no page error',False,e));g.route('**/capacitor.js',lambda r:r.fulfill(body=M,content_type='text/javascript'));g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.wait_for_timeout(500);return g
  g=new();n=lambda:g.inner_text('#dname')
  want={'ॐ नमः शिवाय':'shiv','हरे कृष्ण महामंत्र':'krishna','ॐ नमो भगवते वासुदेवाय':'vish','Om Namo Lakshmi':'vish','जय अम्बे गौरी':'maa','श्री राम जय राम':'ram','ॐ हनुमते नमः':'hanuman','ॐ गं गणपतये नमः':'shiv','ॐ':'shiv'}
  got={k:g.evaluate("k=>DHYAN.of(SYMBOLS.guess(k,''))",k) for k in want};ok('picture goes with the mantra',got==want,[k for k in want if got[k]!=want[k]])
  g.click('.mn');g.click('#sk-s');g.wait_for_timeout(4500);g.click('#dhome');first=n();ok('Hare Krishna shows Krishna',first=='Bhagwan Krishna',first)
  seen=[]
  for _ in range(6):seen.append(n());ok('drawn '+n(),g.evaluate("(()=>{const r=document.querySelector('#dling').getBoundingClientRect();return r.height>25&&r.width>40})()"));g.click('#dnext')
  ok('six pictures, then the first again',len(set(seen))==6 and n()==first);g.click('#dprev');before=n();ok('back one',before==seen[-1])
  g.wait_for_timeout(1200);g.reload();g.wait_for_timeout(700);g.click('#dhome');ok('remembered after opening again',n()==before,n())
  g.click('#dnext');g.wait_for_timeout(300)
  for w,h in [(320,515),(320,568),(360,582),(360,780),(430,932)]:
    g.set_viewport_size({'width':w,'height':h});g.wait_for_timeout(200);r=g.evaluate("(()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),a=q('#dling'),t=q('#dsub'),k=q('#dpick'),b=q('#dgo');return [a.top>=t.bottom-2,k.top>=q('#dart').bottom-1,b.bottom<=innerHeight,document.querySelector('#diya').scrollWidth<=innerWidth,Math.round(a.height)]})()");ok(f'start page {w}x{h}',all(r[:4]),r)
    g.click('#dgo');g.wait_for_timeout(300);r=g.evaluate("(()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),e=document.querySelector('#diya');return [q('#dling').top>=q('#dtitle').bottom-2,q('#dling').left>=0&&q('#dling').right<=innerWidth,q('#dx').bottom<=innerHeight,e.scrollHeight<=e.clientHeight]})()");ok(f'lit {w}x{h}',all(r),r);g.click('#dx')
  b.close()
sys.exit(bool(bad))
