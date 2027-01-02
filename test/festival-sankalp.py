# The invitation on the panchang page: which festival, taking the sankalp, progress, the day itself, putting it away. PNG=1 saves pictures
import http.server,threading,functools,os,sys
from playwright.sync_api import sync_playwright
import flat
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..');M=open('test/mock.js').read();bad=0
def ok(n,c,x=''):
  global bad;bad+=not c;print('PASS' if c else 'FAIL',n,'' if c else x)
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='www'));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox']);c=b.new_context(viewport={'width':360,'height':760},timezone_id='Australia/Sydney',device_scale_factor=2);c.route('**/capacitor.js',lambda r:r.fulfill(body=M,content_type='text/javascript'));g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(e.message))
  def at(d,ui=None):
    g.clock.set_fixed_time(d+'T09:00:00+11:00');g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.wait_for_timeout(500)
    if ui:g.click('nav [data-v=settings]');g.select_option('#ui',ui)
    g.click('nav [data-v=panchang]');g.wait_for_timeout(200)
  card=lambda:g.inner_text('#fcard') if g.is_visible('#fcard') else ''
  g.clock.set_fixed_time('2027-02-04T09:00:00+11:00');g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.wait_for_timeout(500);g.click('.mn >> nth=3');g.click('#sk-s')
  at('2026-12-30');ok('30 December: Makar Sankranti, the next one',"16 days to Makar Sankranti" in card(),card())
  at('2027-05-20');ok('nothing when no big festival is near',card()=='',card())
  at('2027-02-04');ok('30 days to Maha Shivaratri',"30 days to Maha Shivaratri" in card() and 'Bhagwan Shiva' in card() and 'ॐ नमः शिवाय' in card(),card());g.screenshot(path='/tmp/fc1.png')
  g.click('#ftake');g.click('#fs-g [data-g="3"]');t=g.inner_text('#fs-t');ok('31 days, 3 malas a day','31 days' in t and '10,044' in t and '6 Mar' in t,t);g.screenshot(path='/tmp/fc2.png');g.click('#fs-s');g.wait_for_timeout(300)
  ok('goes to the mala with that mantra and goal','ॐ नमः शिवाय' in g.inner_text('#mname') and g.inner_text('#n-goal')=='0 of 3',g.inner_text('#mname')+g.inner_text('#n-goal'));g.evaluate("for(let i=0;i<5;i++)document.querySelector('#tap').click()");g.wait_for_timeout(1800)
  at('2027-02-06','hi');ok('two days later it shows the day, in Hindi','31 में से दिन 3' in card() and 'महाशिवरात्रि' in card(),card());g.screenshot(path='/tmp/fc3.png');g.click('#fgo');g.wait_for_timeout(200);ok('Chant now opens the mala',g.is_visible('#mala'))
  at('2027-02-11','en');ok('Shivaratri stays first on Vasant Panchami','Maha Shivaratri' in card(),card())
  at('2027-03-06');ok('the day itself','Today is Maha Shivaratri' in card() and 'day 31 of 31' in card(),card())
  at('2027-03-07');ok('gone the day after','Shivaratri' not in card(),card())
  at('2027-03-25');ok('next: Navratri','Navratri' in card(),card());g.click('#fno');g.wait_for_timeout(200);ok('Not now puts it away, the next one may show','Navratri' not in card(),card());g.wait_for_timeout(1800);at('2027-03-26');ok('and it stays away','Chaitra' not in card(),card())
  ok('no errors',not er,er)
sys.exit(bad>0)
