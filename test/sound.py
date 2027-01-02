# What each sound and vibration choice does with a bead and at 108. Run after build-www.py.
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
HOOK='''window.T=[];window.V=[];const o=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){const n=o.call(this);const st=n.start.bind(n);n.start=t=>{T.push(Math.round(n.frequency.value));st(t)};return n};Object.defineProperty(Navigator.prototype,'vibrate',{value:p=>{V.push([].concat(p).join());return true}})'''
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
  g=b.new_context(viewport={'width':360,'height':792}).new_page();g.on('pageerror',lambda e:ok('no page errors',False,str(e)));g.add_init_script(HOOK)
  g.route('**/capacitor.js',lambda r:r.fulfill(body=M,content_type='text/javascript'))
  g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.wait_for_timeout(600);g.click('.mn >> nth=0');g.click('#sk-s');g.wait_for_timeout(500)
  n=0
  def bead():
    global n
    g.evaluate('T.length=V.length=0');g.keyboard.press('Space');n+=1;g.wait_for_timeout(15);return g.evaluate('[T,V]')
  ok('a new person has sound, vibration and bell',g.input_value('#bead')=='both' and g.get_attribute('#mbell','aria-checked')=='true')
  for bell in (True,False):
    for v,t,z in (('both',1,1),('sound',1,0),('vib',0,1),('none',0,0)):
      g.click('nav [data-v=settings]');g.select_option('#bead',v)
      if (g.get_attribute('#mbell','aria-checked')=='true')!=bell:g.click('#mbell')
      ok(f'{v}, bell {bell}: Settings shows it',g.input_value('#bead')==v and (g.get_attribute('#mbell','aria-checked')=='true')==bell)
      g.click('nav [data-v=japa]');g.evaluate('document.activeElement.blur()');g.wait_for_timeout(120)
      a=bead();ok(f'{v}, bell {bell}: one bead',a==[[820] if t else [],['14'] if z else []],a)
      while n%108!=107:bead()
      a=bead();ok(f'{v}, bell {bell}: at 108',a==[[528,1062,1589,2350] if bell else [],['90,60,160'] if z else []],a)
  g.reload();g.wait_for_timeout(900);g.click('nav [data-v=settings]');ok('the choice is kept after opening the app again',g.input_value('#bead')=='none' and g.get_attribute('#mbell','aria-checked')=='false')
print('ALL PASSED' if not bad else f'{bad} FAILED');raise SystemExit(bool(bad))
