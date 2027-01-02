# the words of seva: at the end of Settings, and on the last day of a sankalp, not before. python3 test/seva.py after build-www.py
import os,sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
import flat
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
R=os.path.dirname(os.path.abspath(__file__));s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R+'/../www'));threading.Thread(target=s.serve_forever,daemon=True).start()
M=open(R+'/mock.js').read();bad=0
def ok(n,c,x=''):
  global bad;bad+=not c;print('PASS' if c else 'FAIL',n,'' if c else x)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--no-sandbox']);c=b.new_context(viewport={'width':360,'height':792});g=c.new_page();g.on('pageerror',lambda e:ok('no error',0,e))
  g.route('**/capacitor.js',lambda r:r.fulfill(body=M,content_type='text/javascript'));U=f'http://127.0.0.1:{s.server_port}/index.html'
  def at(day):g.clock.set_fixed_time(day+'T10:00:00+11:00');g.goto(U);g.wait_for_timeout(500)
  def mala():g.click('nav [data-v=japa]');g.evaluate("for(let i=0;i<108;i++)document.querySelector('#tap').click()");g.wait_for_timeout(300);return g.inner_text('#toast')
  def card():g.wait_for_timeout(1800);g.click('nav [data-v=history]');g.wait_for_timeout(300);return g.evaluate('document.body.innerText')
  at('2027-02-04');g.click('.mn >> nth=1');g.click('#sk-d >> text=9 days');g.click('#sk-s');g.wait_for_timeout(300)
  t=mala();ok('first day: the usual words','sankalp is complete' in t and 'Feed' not in t,t);ok('and nothing in History','dakshina' not in card())
  at('2027-02-12');t=mala();ok('last day',t=='Your sankalp is complete. Feed someone or make someone smile today.',t);x=card();ok('and in History','feed someone' in x and 'Day 9 of 9' in x,x[:600]);g.screenshot(path='/tmp/k/seva1.png')
  g.click('nav [data-v=settings]');g.locator('#seva').scroll_into_view_if_needed();ok('at the end of Settings',g.is_visible('#seva'));g.screenshot(path='/tmp/k/seva2.png')
  g.select_option('#ui','hi');g.wait_for_timeout(300);t=g.inner_text('#seva');ok('in Hindi','दक्षिणा' in t,t)
  g.click('nav [data-v=history]');g.wait_for_timeout(300);ok('History in Hindi','दक्षिणा' in g.evaluate('document.body.innerText'))
sys.exit(bad>0)
