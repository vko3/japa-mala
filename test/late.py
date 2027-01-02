# A reminder the phone is late with: opening the app must not throw it away, and Settings says what happened. Run after build-www.py.
import os,threading,http.server,functools
from playwright.sync_api import sync_playwright
import flat
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R+'/www'));threading.Thread(target=s.serve_forever,daemon=True).start()
M=open(R+'/test/mock.js').read();bad=0
def ok(n,c,x=''):
  global bad;bad+=not c;print('PASS' if c else 'FAIL',n,x if not c else '')
KEEP="N.perm='granted';"+"N.sched=JSON.parse(sessionStorage.getItem('sched')||'{}');N.rang=JSON.parse(sessionStorage.getItem('rang')||'{}');"
SAVE="sessionStorage.setItem('sched',JSON.stringify(N.sched))"
FIRST="(()=>{const x=N.sched[1000];return x?Date.parse(x.schedule.at)-Date.now():null})()"
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
  def at(open2,rang=None,late=False,off=False,own=None,ui='en'):
    c=b.new_context(viewport={'width':360,'height':1600},timezone_id='Australia/Sydney',locale='en-AU');c.clock.install(time='2026-12-30T07:19:05Z') # 6:19 pm in Sydney
    g=c.new_page();g.on('pageerror',lambda e:ok('no page errors',False,str(e)));g.route('**/capacitor.js',lambda r:r.fulfill(body=M+KEEP,content_type='text/javascript'))
    U=f'http://127.0.0.1:{s.server_port}/index.html';run=lambda ms:(g.clock.run_for(ms),g.wait_for_timeout(150))
    g.goto(U);run(900);g.click('.mn >> nth=0');g.click('#sk-s');run(500);g.click('nav [data-v=settings]');g.select_option('#ui',ui)
    g.click('#rday');run(500);g.fill('#rtime','18:20');g.dispatch_event('#rtime','change');run(2500);f=g.evaluate(FIRST)
    if not (f and 40000<f<56000):ok('6:20 is set',False,f)
    if off:g.click('#rdays button:nth-child(3)');run(2500)
    g.evaluate(SAVE);
    run(open2*1000);  # time goes by, the app is opened again
    if rang:g.evaluate("([a,h])=>sessionStorage.setItem('rang',JSON.stringify({1:{at:Date.parse(a),how:h}}))",[rang,own or 'played'])
    g.goto(U);run(2500);return g,run
  g,run=at(75);f=g.evaluate(FIRST);ok('20 seconds late, app opened: it still comes, now',f is not None and -4000<f<3000,f)
  g,run=at(60+300);f=g.evaluate(FIRST);ok('5 minutes late: comes now',f is not None and -4000<f<3000,f)
  g.click('nav [data-v=settings]');run(600);t=g.inner_text('#rchk').replace('\u202f',' ').replace('\xa0',' ');ok('and Settings says the phone held it back',"6:20 pm reminder has not come" in t,t)
  g,run=at(60+1200);f=g.evaluate(FIRST);ok('20 minutes late: left with the phone, not thrown away',f is not None and f<-1000000,f)
  g,run=at(75,'2026-12-30T07:20:01Z');ok('it came: not a second time',g.evaluate(FIRST) is None,g.evaluate(FIRST))
  g.click('nav [data-v=settings]');run(600);t=g.inner_text('#rlast');ok('Settings: on time, and the sound played','on time' in t and 'The sound was played.' in t,t);ok('nothing held back','has not come' not in g.inner_text('#rchk'))
  g,run=at(150,'2026-12-30T07:21:10Z');g.click('nav [data-v=settings]');run(600);t=g.inner_text('#rlast');ok('Settings: a minute late','1 minute late' in t,t)
  g,run=at(75,'2026-12-30T07:20:01Z',own='played:bt-1');g.click('nav [data-v=settings]');run(600);t=g.inner_text('#rlast');ok('Settings: on Bluetooth','It went to a Bluetooth device. (1)' in t,t)
  g,run=at(75,'2026-12-30T07:20:01Z',own='quiet');g.click('nav [data-v=settings]');run(600);t=g.inner_text('#rlast');ok('Settings: silent phone','on silent' in t,t)
  g,run=at(300,off=True);ok('today without a tick: nothing comes',g.evaluate(FIRST) is None,g.evaluate(FIRST));g.click('nav [data-v=settings]');run(600);ok('and nothing is called missing','has not come' not in g.inner_text('#rchk'))
  g.click('#rdays button:nth-child(3)');run(2500);ok('ticked again afterwards: does not ring late',g.evaluate(FIRST) is None,g.evaluate(FIRST))
  g,run=at(300,ui='hi');g.click('nav [data-v=settings]');run(600);t=g.inner_text('#rchk');ok('in Hindi too','नहीं आई' in t and 'reminder' not in t,t)
print('ALL PASSED' if not bad else f'{bad} FAILED');raise SystemExit(bool(bad))
