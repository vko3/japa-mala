# The abhishek and puja page: opens from More, every offering by touch and by Auto for all five, Hindi, Escape and the Android back button, sound switch, sizes, and no change to what is saved.
# python3 test/puja.py [folder for pictures], after python3 build-www.py. Prints FAIL if anything is wrong
import os,sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
import flat
D=os.path.dirname(os.path.abspath(__file__))
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=D+'/../www'));threading.Thread(target=s.serve_forever,daemon=True).start()
M=open(D+'/mock.js').read();out=sys.argv[1] if len(sys.argv)>1 else '';bad=0
def ok(n,v,x=''):
  global bad;bad+=not v;print('PASS' if v else 'FAIL',n,x if not v else '')
R="document.querySelector('#puja').shadowRoot"
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
  def page(w,h):
    g=b.new_context(viewport={'width':w,'height':h},has_touch=True).new_page();g.errs=[];g.on('pageerror',lambda e:g.errs.append(str(e)));g.on('requestfailed',lambda r:g.errs.append(r.url));g.on('response',lambda r:r.status>=400 and g.errs.append(r.url))
    g.route('**/capacitor.js',lambda r:r.fulfill(body=M,content_type='text/javascript'));g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.wait_for_timeout(500);g.click('.mn >> nth=1');g.click('#sk-s');g.wait_for_timeout(300);return g
  def opn(g):g.click('#pujab');g.wait_for_timeout(700)
  g=page(360,728);g.click('#tap');g.wait_for_timeout(700);state=lambda:g.evaluate("JSON.stringify([PREF,document.querySelector('#cnt')?.textContent])")
  was=state();ok('not built before it is opened',g.evaluate("!document.querySelector('#puja').shadowRoot"))
  opn(g);ok('opens from its button on the Japa page',g.evaluate("PUJA.on&&!document.querySelector('#puja').hidden"))
  for w in ['shiva','vishnu','maa','ganesh','hanuman']:
    g.click(f'#gods [data-g={w}]');g.wait_for_timeout(900)
    if out:g.screenshot(path=f'{out}/puja-{w}-0.png')
    n=g.evaluate(R+".querySelectorAll('#tray button').length")
    for i in range(n):
      g.wait_for_function(R+f".querySelectorAll('#tray button')[{i}].getAttribute('aria-pressed')=='true'",timeout=6000)
      if w=='shiva' and i==0:g.mouse.move(180,360);g.mouse.down();g.wait_for_timeout(2500);out and g.screenshot(path=f'{out}/puja-jal.png');g.wait_for_function(R+".querySelector('#tray button').style.getPropertyValue('--p')=='100%'",timeout=30000);g.mouse.up();continue
      for k in range(9):
        if g.evaluate(R+f".querySelectorAll('#tray button')[{i}]?.style.getPropertyValue('--p')=='100%'"):break
        g.mouse.click(180,470);g.wait_for_timeout(60)
    g.wait_for_function("!"+R+".getElementById('again').hidden",timeout=6000);g.wait_for_timeout(900)
    ok(w+' finished by hand',('complete' in g.evaluate(R+".getElementById('msg').textContent")));out and g.screenshot(path=f'{out}/puja-{w}-1.png')
  g.keyboard.press(' ');g.keyboard.press('Enter');g.keyboard.press('Escape');ok('Escape closes',g.evaluate("!PUJA.on&&document.querySelector('#puja').hidden&&document.activeElement.id=='pujab'"))
  g.wait_for_timeout(300);ok('nothing counted or saved',was==state(),state()[:300])
  opn(g);ok('opens again from the start',g.evaluate(R+".querySelector('#tray button').style.getPropertyValue('--p')=='0%'"));g.evaluate('N.back()');ok('Android back closes the page, not the app',g.evaluate('!PUJA.on&&N.min==0'))
  # Auto: the offerings hide, a touch shows them for a moment while the puja goes on; then light and a blessing. The sound: soft, far under the bell, and off with the switch
  hid=lambda:g.evaluate("getComputedStyle("+R+".querySelector('footer')).visibility")=='hidden'
  lev=lambda:g.evaluate("window._hum?_hum.gain.value:-1")
  g.evaluate("PUJA.close()");g.reload();g.wait_for_timeout(700);g.evaluate("(()=>{const P=AudioNode.prototype,c=P.connect;P.connect=function(n,...a){if(this instanceof AudioBufferSourceNode&&this.loop&&this.buffer.duration>40)window._hum=n;return c.call(this,n,...a)}})()")
  opn(g);g.wait_for_timeout(6000);on=g.evaluate(R+".getElementById('snd').getAttribute('aria-pressed')=='true'");ok('tambura plays softly',(.3<lev()<=.5) if on else lev()<=0,lev())
  if not on:g.click('#snd');g.wait_for_timeout(6000);ok('tambura starts with the switch',.3<lev()<=.5,lev())
  g.click('#snd');g.wait_for_timeout(7000);ok('sound switch quiets it',lev()<.03,lev());g.click('#snd')
  g.click('#auto');g.wait_for_timeout(1500);ok('Auto hides the offerings',hid());out and g.screenshot(path=f'{out}/puja-auto.png');g.mouse.click(180,360);g.wait_for_timeout(900);ok('a touch brings them back and Auto goes on',not hid() and g.evaluate(R+".getElementById('auto').classList.contains('on')"));out and g.screenshot(path=f'{out}/puja-peek.png');g.wait_for_timeout(4200);ok('they hide again',hid())
  g.wait_for_function(R+".getElementById('bless').textContent!=''",timeout=70000);ok('blessing',g.evaluate(R+".getElementById('bless').textContent")=='May your prayer be accepted' and not hid());g.wait_for_timeout(300);out and g.screenshot(path=f'{out}/puja-bless.png');g.wait_for_timeout(7000);ok('the sound ends with the puja',lev()<.03,lev());out and g.screenshot(path=f'{out}/puja-after.png');g.click('#puja #again');g.wait_for_timeout(900);ok('a new puja begins without the light',g.evaluate(R+".getElementById('bless').textContent")=='');g.click('#puja #shut')
  opn(g);g.click('#auto');g.wait_for_function("!"+R+".getElementById('again').hidden",timeout=70000);ok('Auto does every step',True);g.click('#shut');ok('Close',g.evaluate('!PUJA.on'))
  n0=g.evaluate("document.querySelector('#cnt')?.textContent");g.click('#tap');g.wait_for_timeout(200);ok('the mala counts afterwards',g.evaluate("document.querySelector('#cnt')?.textContent")!=n0 if n0 else True);ok('no errors',not g.errs,g.errs);g.context.close()
  for w,h in [(320,568),(1200,750),(800,1280)]:
    g=page(w,h);opn(g);g.wait_for_timeout(500)
    for k in ('en','hi'):
      if k=='hi':g.click('#shut');g.evaluate("HINDI.set(true);HINDI.miss.clear()");opn(g)
      for q in ('shiva','maa','ganesh'):
        g.click(f'#gods [data-g={q}]');g.wait_for_timeout(700)
        o=g.evaluate("()=>{const r="+R+",a=document.querySelector('#app').getBoundingClientRect(),B=[...r.querySelectorAll('button')].filter(e=>e.offsetHeight).map(e=>[e.id||e.dataset.g||e.textContent,e.getBoundingClientRect(),e]),o=[];for(const [n,q,e] of B){if(!e.dataset.g&&(q.left<a.left-1||q.right>a.right+1||q.top<a.top-1||q.bottom>a.bottom+1))o.push(n+' outside');if(q.height<43||(q.width<36))o.push(n+' small '+Math.round(q.width)+'x'+Math.round(q.height));if(e.scrollWidth>e.clientWidth+1)o.push(n+' cut');for(const [m,z,f] of B)if(e!==f&&!(e.dataset.g&&f.dataset.g)&&q.left<z.right-1&&z.left<q.right-1&&q.top<z.bottom-1&&z.top<q.bottom-1)o.push(n+' on '+m)}const H=r.getElementById('h');if(H.scrollWidth>H.clientWidth+1)o.push('mantra cut');for(const I of ['h','msg']){const R=document.createRange();R.selectNodeContents(r.getElementById(I));for(const z of R.getClientRects())for(const [n,q] of B)if(q.left<z.right-2&&z.left<q.right-2&&q.top<z.bottom-3&&z.top<q.bottom-3)o.push(I+' under '+n)}return [...new Set(o)]}")
        ok(f'{w}x{h} {k} {q} fits',not o,o)
      if out:g.screenshot(path=f'{out}/puja-{w}-{k}.png')
    miss=g.evaluate('[...HINDI.miss]');ok('Hindi complete',not miss,miss);ok('no errors',not g.errs,g.errs);g.context.close()
  g=page(360,728);g.evaluate("document.querySelector('nav [data-v=settings]').click();document.querySelector('#mbell').click();document.querySelector('nav [data-v=japa]').click()");opn(g);ok('silent when the bell is off in Settings',g.evaluate(R+".getElementById('snd').getAttribute('aria-pressed')")=='false')
print('FAIL' if bad else 'PASS puja');sys.exit(bad>0)
