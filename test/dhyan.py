# Dhyan by the diya: the deity goes with the mantra, all fourteen are drawn, choices are kept, every control fits on small phones, a sitting saves its minutes, Back works, Hindi is complete
# python3 test/dhyan.py [folder for pictures], after python3 build-www.py
import threading,http.server,functools,sys,os,json
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));bad=0;out=sys.argv[1] if len(sys.argv)>1 else ''
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R+'/www'));threading.Thread(target=s.serve_forever,daemon=True).start()
M=open(R+'/test/mock.js').read()
def ok(n,c,x=''):
  global bad;bad+=not c;print('PASS' if c else 'FAIL',n,'' if c else x)
Q="document.querySelector('#diya').shadowRoot"
FIT="()=>{const r="+Q+",a=document.querySelector('#app').getBoundingClientRect(),S=[...r.querySelectorAll('section')].find(e=>!e.inert),B=[...S.querySelectorAll('button,select,h1,p,#say')].filter(e=>e.offsetHeight&&e.textContent.trim()&&!e.closest('#grid')||e.id=='close'),b=e=>{if(e.tagName=='BUTTON'||e.tagName=='SELECT')return e.getBoundingClientRect();const x=document.createRange();x.selectNodeContents(e);return x.getBoundingClientRect()},o=[];for(const e of B){const q=b(e),n=e.id||e.textContent;if(q.left<a.left-1||q.right>a.right+1||q.top<a.top-1||q.bottom>a.bottom+1)o.push(n+' outside');if(/BUTTON|SELECT/.test(e.tagName)&&(q.height<43||q.width<43))o.push(n+' small');for(const f of B){const z=b(f);if(f!==e&&!e.contains(f)&&!f.contains(e)&&q.left<z.right-2&&z.left<q.right-2&&q.top<z.bottom-3&&z.top<q.bottom-3)o.push(n+' on '+(f.id||f.textContent))}}const s=S.querySelector('.slot');if(s&&s.offsetHeight<100)o.push('picture only '+s.offsetHeight);const h=document.querySelector('#diya');if(h.scrollHeight>h.clientHeight+1)o.push('scrolls');return o}"
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
  def new(w=360,h=780):
    g=b.new_context(viewport={'width':w,'height':h}).new_page();g.on('pageerror',lambda e:ok('no page error',False,e));g.on('response',lambda r:r.status>=400 and ok('file found',False,r.url));g.route('**/capacitor.js',lambda r:r.fulfill(body=M,content_type='text/javascript'));g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.wait_for_timeout(500);return g
  g=new();n=lambda:g.evaluate(Q+".getElementById('name').textContent")
  want={'ॐ नमः शिवाय':'shiva','हरे कृष्ण महामंत्र':'krishna','राधे राधे':'radha','ॐ नमो भगवते वासुदेवाय':'vishnu','Om Namo Lakshmi':'lakshmi','जय अम्बे गौरी':'durga','श्री राम जय राम':'ram','ॐ हनुमते नमः':'hanuman','ॐ गं गणपतये नमः':'ganesh','ॐ ऐं सरस्वत्यै नमः':'saraswati','ॐ क्रीं कालिकायै नमः':'kali','ॐ काल भैरवाय नमः':'bhairav','ॐ नमो वेंकटेशाय':'balaji','ॐ':'shiva'}
  got={k:g.evaluate("k=>DHYAN.of(k,SYMBOLS.guess(k,''))",k) for k in want};ok('deity goes with the mantra',got==want,[(k,got[k]) for k in want if got[k]!=want[k]])
  g.click('.mn');g.click('#sk-s');g.wait_for_timeout(1500);g.click('#dhome');g.wait_for_timeout(800);first=n();ok('Hare Krishna opens with Krishna',first=='Shri Krishna',first)
  seen=[]
  for i in range(14):
    g.wait_for_timeout(450);seen.append(n());f=g.evaluate("()=>{const c="+Q+".getElementById('fig'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=160)if(d[i]>60)n++;return n}");ok('drawn '+seen[-1],f>300,f);out and g.screenshot(path=f'{out}/dh-{i}.png');g.click('#next')
  ok('fourteen, then the first again',len(set(seen))==14 and n()==first);g.click('#pick');g.wait_for_timeout(300);o=g.evaluate(FIT);ok('choice page fits',not o,o);out and g.screenshot(path=f'{out}/dh-all.png');g.evaluate('N.back()');ok('Back closes the choice, not Dhyan',g.evaluate('DHYAN.on'))
  g.click('#pick');g.click('[data-k=hanuman]');g.click('#min [data-v="5"]');g.click('#pat [data-v=box]');g.select_option('#snd','soft');g.wait_for_timeout(1200);g.evaluate('N.back()');ok('Back leaves',g.evaluate("!DHYAN.on&&document.querySelector('#diya').hidden&&!document.querySelector('#app').classList.contains('inpuja')"))
  g.reload();g.wait_for_timeout(700);g.click('#dhome');r=g.evaluate("()=>{const r="+Q+";return [r.getElementById('name').textContent,r.querySelector('#min [aria-pressed=true]').dataset.v,r.querySelector('#pat [aria-pressed=true]').dataset.v,r.getElementById('snd').value]}");ok('choices are kept',r==['Hanuman ji','5','box','soft'],r);g.click('#close')
  # a whole sitting in fast time, and one put out early. The minutes are counted once
  tot=lambda:g.evaluate("document.querySelector('#toast').hidden?'':document.querySelector('#toast').textContent")
  g.click('#dhome');g.click('#go');g.wait_for_timeout(600);ok('screen stays on',g.evaluate('N.awake')==1);out and g.wait_for_timeout(5500) and 0;out and g.screenshot(path=f'{out}/dh-lit.png')
  g.evaluate("window._p=performance.now.bind(performance);performance.now=()=>_p()+150e3");g.wait_for_timeout(300);g.evaluate('N.back()');g.wait_for_timeout(300);t=tot();ok('put out early saves the whole minutes',t.startswith('2 minutes'),t);g.wait_for_timeout(1700);ok('back at the start, screen may sleep',g.evaluate('DHYAN.on&&!DHYAN.lit&&N.awake==0'))
  g.click('#go');g.wait_for_timeout(300);g.evaluate("performance.now=()=>_p()+150e3+306e3");g.wait_for_timeout(500);t=tot();r=g.evaluate(Q+".getElementById('say').textContent+'|'+"+Q+".getElementById('sec').textContent");ok('a whole sitting saves 5 minutes',t.startswith('5 minutes') and r=='ॐ शान्तिः|5 minutes of Dhyan',(t,r));g.click('#out');g.wait_for_timeout(1800);g.click('#close')
  g.click('nav [data-v=history]');h=g.inner_text('#v-history');ok('History shows 7 minutes of Dhyan','7' in h and ('reath' in h or 'Dhyan' in h),h[:200]);g.context.close()
  for w,h in [(320,515),(320,568),(360,582),(360,640),(360,728),(412,842),(1200,750)]:
    g=new(w,h);g.click('.mn');g.click('#sk-s')
    for k in ('en','hi'):
      if k=='hi':g.evaluate("HINDI.set(true);HINDI.miss.clear()")
      g.click('#dhome');g.wait_for_timeout(500);o=g.evaluate(FIT);ok(f'start page {w}x{h} {k}',not o,o);out and g.screenshot(path=f'{out}/dh-{w}x{h}-{k}.png')
      if w in(320,360):g.click('#pick');g.wait_for_timeout(200);o=g.evaluate(FIT);ok(f'choice {w}x{h} {k}',not o,o);g.click('#shut')
      g.click('#go');g.wait_for_timeout(7500 if w==320 or w==412 else 900);o=g.evaluate(FIT);ok(f'lit {w}x{h} {k}',not o,o);out and g.screenshot(path=f'{out}/dh-{w}x{h}-{k}-lit.png');g.click('#out');g.wait_for_timeout(1700);g.click('#close')
    m=g.evaluate('[...HINDI.miss]');ok('Hindi complete',not m,m);g.context.close()
print('FAIL' if bad else 'PASS dhyan');sys.exit(bool(bad))
