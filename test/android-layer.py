import threading,http.server,functools,json
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',8150),functools.partial(H,directory='www'));threading.Thread(target=s.serve_forever,daemon=True).start()
M=open('test/mock.js').read()
def ok(n,c,x=''):print(('PASS ' if c else 'FAIL ')+n,x if not c else '')
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':390,'height':800},timezone_id='Australia/Sydney')
  out=[];c.route('**/*',lambda r:(r.fulfill(body=M,content_type='text/javascript') if r.request.url.endswith('/capacitor.js') else r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith(('data:','blob:')) else (out.append(r.request.url),r.abort())))
  g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));U='http://127.0.0.1:8150/index.html';g.goto(U);g.wait_for_timeout(500)
  ok('first open asks for a mantra',g.is_visible('#sheet'));g.click('.mn');g.click('#sk-s');g.evaluate("for(let i=0;i<112;i++)document.querySelector('#tap').dispatchEvent(new PointerEvent('pointerdown',{button:0,bubbles:true}))");g.wait_for_timeout(1600)
  ok('saved on phone','112' in g.evaluate("PREF['japa.data']"));g.evaluate('localStorage.clear()');g.reload();g.wait_for_timeout(500);ok('counts return from phone storage alone',g.inner_text('#n-today')=='112',g.inner_text('#n-today'))
  g.click('nav [data-v=settings]');t=g.inner_text('#v-settings');ok('no Claude or Calendar wording','Claude' not in t and 'Google Calendar' not in t);g.screenshot(path='/tmp/n1.png')
  g.click('#rday');g.wait_for_timeout(200);n=g.evaluate('N.sched[1]');ok('daily reminder',n and n['schedule']['on']=={'hour':6,'minute':0} and n['isExactNotification'],n)
  g.fill('#rtime','05:15');g.dispatch_event('#rtime','change');g.wait_for_timeout(1900);n=g.evaluate('N.sched[1]');ok('reminder follows new time',n['schedule']['on']=={'hour':5,'minute':15},n)
  g.click('#rek');g.wait_for_timeout(400);n=g.evaluate('Object.values(N.sched).filter(x=>x.id>=100)');ok('12 Ekadashi reminders',len(n)==12,len(n));print('   ',n[0]['title'],'|',n[0]['body'],'|',n[0]['schedule']['at'])
  g.click('#rek');g.wait_for_timeout(300);ok('Ekadashi reminders off',g.evaluate('Object.values(N.sched).filter(x=>x.id>=100).length')==0);g.click('#rday');g.wait_for_timeout(1900);ok('all reminders off',g.evaluate('Object.keys(N.sched).length')==0)
  g.evaluate("N.perm='denied';N.grant=false");g.click('#rday');g.wait_for_timeout(200);ok('blocked notifications explained','Notifications are off' in g.inner_text('#rmsg'))
  g.click('#nback');g.wait_for_timeout(300);ok('copy shared',g.evaluate("N.shared.length==1&&JSON.parse(N.file.data).app=='japa-mala'"));g.evaluate('N.cancel=1');g.click('#nback');g.wait_for_timeout(200);ok('cancelled share explained',g.inner_text('#bmsg')=='No copy was saved.',g.inner_text('#bmsg'))
  g.click('#splace');g.click('#pl-g');g.wait_for_timeout(300);ok('location finds Melbourne','Melbourne' in g.inner_text('#splace'),g.inner_text('#splace'));g.click('#splace');g.evaluate('N.geo=null');g.click('#pl-g');g.wait_for_timeout(200);ok('no location explained',"isn't available" in g.inner_text('#pl-gm'))
  g.evaluate('N.back()');ok('back closes sheet',g.is_hidden('#sheet'));g.evaluate('N.back()');ok('back returns to Japa',g.is_visible('#v-japa'));g.click('#dopen');g.click('#dgo');g.wait_for_timeout(200);ok('screen kept on with diya',g.evaluate('N.awake')==1);g.evaluate('N.back()');g.wait_for_timeout(100);ok('back puts out diya, screen may sleep',g.evaluate('N.awake')==0);g.evaluate('N.back()');ok('back closes diya',g.is_hidden('#diya'));g.evaluate('N.back()');ok('back leaves app',g.evaluate('N.min')==1)
  g.click('nav [data-v=settings]');g.click('#privacy');ok('privacy text','Android keeps a copy' in g.inner_text('#sbox') and 'Claude' not in g.inner_text('#sbox'));g.click('#sx');g.click('#about');ok('credits','Don Cross' in g.inner_text('#sbox'));g.click('#sx')
  ok('fonts bundled',g.evaluate("document.fonts.check('16px Mukta','क')&&[...document.fonts].filter(f=>f.status=='loaded').length>2"));ok('nothing loaded from internet',not out,out);ok('no errors',not er,er)
