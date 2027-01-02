# Makes store/phone-1.png to phone-8.png (1080x1920) from the app itself. Run build-www.py first. Uses one common mantra, never the owner's own set.
import http.server,threading,functools,os,base64,tempfile
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..');M=open('test/mock.js').read();T=tempfile.mkdtemp();SHOTS=[]
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='www'));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
  c=b.new_context(viewport={'width':375,'height':760},timezone_id='Asia/Kolkata',device_scale_factor=2.4);c.route('**/capacitor.js',lambda r:r.fulfill(body=M,content_type='text/javascript'));g=c.new_page();g.on('pageerror',lambda e:print('ERROR',e))
  def at(d,h='07:40'):
    g.clock.set_fixed_time(f'{d}T{h}:00+05:30');g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.wait_for_timeout(500)
  def n(k):g.evaluate("k=>{for(let i=0;i<k;i++)document.querySelector('#tap').click()}",k);g.wait_for_timeout(1300)
  def go(v):g.click(f'nav [data-v={v}]');g.wait_for_timeout(300)
  def shot(t):f=f'{T}/{len(SHOTS)}.png';g.wait_for_timeout(2600);g.screenshot(path=f);SHOTS.append((f,t))
  at('2027-01-24');g.set_default_timeout(6000);g.locator('.mn',has_text='जय श्री राम').first.click();g.click('#sk-s');g.wait_for_timeout(200)
  go('settings');g.evaluate("document.querySelector('#wmore').click();document.querySelector('#walls [data-w=ramji]').click()")
  for i in range(11):
    at(f'2027-01-{24+i}' if i<8 else f'2027-02-0{i-7}');go('japa');n(108*[3,3,4,3,5,3,3,4,3,6,3][i])
  at('2027-02-04');go('japa');n(108+54);g.mouse.click(12,120);shot('Naam Jap on a\n108-bead mala')
  g.click('#pujab');g.wait_for_timeout(900);g.click('#puja #auto');g.wait_for_function("document.querySelector('#puja').shadowRoot.querySelectorAll('#tray button')[5]?.style.getPropertyValue('--p')=='100%'",timeout=90000);g.click('#puja #auto');g.wait_for_timeout(600);shot('Abhishek and puja\nin your own time');g.click('#puja #shut')
  go('japa');g.click('#dhome');g.wait_for_timeout(700);g.click('#go');g.wait_for_timeout(7500);shot('Dhyan by the diya\nwith 14 deities');g.goto(g.url);g.wait_for_timeout(500)
  at('2027-06-10','09:30');go('panchang');g.evaluate('scrollTo(0,120)');shot('Today’s panchang\nfor your own city');at('2027-02-04')
  go('vrat');shot('Ekadashi dates and\nwhen to break the fast')
  go('history');shot('See the days\nyou kept')
  go('settings');g.click('[data-g=look]');g.evaluate("document.querySelector('#wmore').click();document.querySelector('#walls').scrollIntoView({block:'start'});scrollBy(0,-90)");shot('59 wallpapers of\ntemples and deities')
  g.click('#gback');g.select_option('#ui','hi');go('japa');shot('पूरा ऐप हिन्दी में\nThe whole app in Hindi')
  o=b.new_context(viewport={'width':540,'height':960},device_scale_factor=2).new_page()
  for i,(f,t) in enumerate(SHOTS):
    u='data:image/png;base64,'+base64.b64encode(open(f,'rb').read()).decode()
    o.set_content(f'<body style="margin:0;height:960px;background:#0c1c29;color:#f6f1e6;font:600 34px/1.22 Mukta,Noto Sans Devanagari,sans-serif;text-align:center;overflow:hidden"><div style="height:122px;display:grid;place-items:center;white-space:pre-line">{t}</div><img src="{u}" style="height:812px;border-radius:26px;border:2px solid #e9c27a66">');o.wait_for_timeout(300);o.screenshot(path=f'store/phone-{i+1}.png')
