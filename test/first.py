# The first picture: a new person gets the deity of their first mantra. Nobody who already uses the app sees another picture.
import http.server,threading,functools,json,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));bad=[]
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(s,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R+'/app'));threading.Thread(target=s.serve_forever,daemon=True).start()
def ok(n,x,note=''):print('PASS' if x else 'FAIL',n,note);x or bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME'));er=[]
  def new(old=None):
    c=b.new_context(viewport={'width':412,'height':820})
    if old:c.add_init_script("if(!localStorage['japa.v1'])localStorage['japa.v1']="+json.dumps(json.dumps(old)))
    g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.wait_for_timeout(700);return g
  w=lambda g:g.get_attribute('#wall','data-id')
  for words,want in (('ॐ नमः शिवाय','shivparvati'),('हरे कृष्ण महामंत्र','radhakrishna'),('ॐ गं गणपतये नमः','ganeshji'),('ॐ दुं दुर्गायै नमः','adishakti'),('ॐ हं हनुमते नमः',None),('गायत्री मंत्र','ganga')):
    g=new()
    l=g.locator(f'.mn[data-p="{words}"]')
    if not l.count():g.click('#mg [data-n=other]' if want in('ganeshji','ganga') else '#mg [data-n=maa]' if want=='adishakti' else '#mg [data-n=top]')
    if not l.count():continue
    l.first.click();g.wait_for_timeout(300);ok('new person, '+words,w(g)==want,w(g));g.reload();g.wait_for_timeout(600);ok('  kept after a restart',w(g)==want,w(g));g.context.close()
  M={'id':'m1','name':'ॐ नमः शिवाय','goal':1,'target':0,'carry':0}
  for st,want in (({},'kailash'),({'wall':'kailash'},'kailash'),({'wall':'somnath'},'somnath')):
    g=new({'base':{'m1':{'2026-12-30':300}},'delta':{},'meta':{'at':1,'cur':'m1','mantras':[M],'set':st}});ok(f'somebody who already chants, {st}',w(g)==want,w(g));g.context.close()
  ok('no errors',not er,er);b.close()
print('ALL PASSED' if not bad else 'FAILED '+str(bad));raise SystemExit(bool(bad))
