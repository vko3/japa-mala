# Chants past a whole mala with 108 and with 36 beads, in the new layout and on a temple: the beads and the number always agree. After build-www.py
import os,sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
D=os.path.dirname(os.path.abspath(__file__));s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=D+'/../www'));threading.Thread(target=s.serve_forever,daemon=True).start()
M=open(D+'/mock.js').read();bad=0
def ok(n,c,x=''):
  global bad;bad+=not c;print('PASS' if c else 'FAIL',n,'' if c else x)
SUM="()=>{const g=[...document.querySelectorAll('#mbeads .bd2')].map(x=>+x.getAttribute('opacity'));return [+document.querySelector('#cnt').textContent,g.length?g.length===36?g.reduce((a,x)=>a+({0:0,.4:1,.7:2,1:3})[x],0):g.filter(x=>x===1).length:document.querySelectorAll('#mbeads .bd[href=\"#bd1\"]').length,document.querySelectorAll('#mbeads > g').length]}"
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
  for wall,n,look in (('vishnuji','108','mala'),('vishnuji','36','mala'),('vishnuji','108','whole'),('kedarnath','108',''),('kedarnath','36','')):
    g=b.new_context(viewport={'width':390,'height':844}).new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.route('**/capacitor.js',lambda r:r.fulfill(body=M,content_type='text/javascript'));g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.wait_for_timeout(500);g.click('.mn >> nth=1');g.click('#sk-s');g.wait_for_timeout(300)
    if (wall,n)==('vishnuji','108'):ok('a new person has 108 beads',g.evaluate(SUM)[2]==108)
    g.evaluate("([w,n,l])=>{document.querySelector('nav [data-v=settings]').click();const m=document.querySelector('#wmore');if(!m.hidden)m.click();document.querySelector(`#walls [data-w=${w}]`).click();document.querySelector(`#beadn [data-n='${n}']`).click();if(l)document.querySelector(`#lookn [data-n=${l}]`).click()}",[wall,n,look]);ok(f'{wall} {n}: layout choice only for a full picture',g.evaluate("document.querySelector('#lookb').hidden")==(not look));g.evaluate("document.querySelector('nav [data-v=japa]').click()");g.wait_for_timeout(200);ok(f'{wall} {n} {look}: layout',g.evaluate("document.querySelector('#app').classList.contains('lap')")==(look=='mala'));g.evaluate("document.querySelector('nav [data-v=settings]').click()")
    ok(f'{wall} {n}: the choice is marked',g.evaluate("document.querySelector('#beadn [aria-pressed=true]').dataset.n")==n);g.evaluate("document.querySelector('nav [data-v=japa]').click()");g.wait_for_timeout(300)
    wrong=[]
    for i in range(1,112):
      g.evaluate("document.querySelector('#tap').click()");r=g.evaluate(SUM);w=(i-1)%108+1
      if r[:2]!=[w,w]:wrong.append((i,r))
    ok(f'{wall} {n}: beads and number agree for 111 chants',not wrong,wrong[:4]);ok(f'{wall} {n}: {n} beads drawn',r[2]==int(n),r[2]);g.evaluate("document.querySelector('#undo').click()");r=g.evaluate(SUM);ok(f'{wall} {n}: undo',r[:2]==[2,2],r);ok(f'{wall} {n}: no errors',not er,er)
print('FAIL' if bad else 'ALL PASSED');sys.exit(bad>0)
