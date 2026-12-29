import threading,http.server,functools,json,os,sys

from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',8177),functools.partial(H,directory='www'));threading.Thread(target=s.serve_forever,daemon=True).start()
M=open('test/mock.js').read()
def ok(n,c,x=''):print(('PASS ' if c else 'FAIL ')+n,x if not c else '')
old={'app':'japa-mala','v':1,'days':{'m1':{'2026-12-20':500},'mz9':{'2026-12-21':216}},'meta':{'at':5,'cur':'mz9','mantras':[{'id':'m1','name':'गायत्री मंत्र','goal':3,'target':125000,'carry':60480,'sk':{'days':40,'start':'2026-12-20'}},{'id':'mz9','name':'राधे राधे','goal':1,'target':125000,'carry':7}],'set':{'wall':'kashi','rtime':'05:10','lang':'hi'}}}
open('/tmp/old.json','w').write(json.dumps(old))
READ="JSON.parse(PREF['japa.data']).meta.mantras.map(m=>[m.name,m.carry,m.goal,Object.values(JSON.parse(PREF['japa.data']).days[m.id]||{}).reduce((a,b)=>a+b,0)])"
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  def new():
    c=b.new_context(viewport={'width':390,'height':800});c.route('**/capacitor.js',lambda r:r.fulfill(body=M,content_type='text/javascript'));g=c.new_page();g.goto('http://127.0.0.1:8177/index.html');g.wait_for_timeout(500);return g
  for mode in ['close first sheet','pick another mantra and count 5']:
    g=new()
    if 'close' in mode:g.click('#sx')
    else:
      g.click('.mn');g.click('#sk-s');g.evaluate("for(let i=0;i<5;i++)document.querySelector('#tap').click()")
    g.click('nav [data-v=settings]');g.set_input_files('#ffile','/tmp/old.json');g.wait_for_timeout(1700);r=g.evaluate(READ);print(mode,r)
    d={x[0]:x[1:] for x in r}
    ok('60,480 stays with its own mantra',d.get('गायत्री मंत्र')==[60480,3,500],d);ok('second mantra too',d.get('राधे राधे',[0])[0]==7 and d['राधे राधे'][2]==216,d)
    g.set_input_files('#ffile','/tmp/old.json');g.wait_for_timeout(1700);ok('restoring twice adds nothing',g.evaluate(READ)==r,g.evaluate(READ))
    if 'close' in mode:ok('settings come back',g.evaluate("JSON.parse(PREF['japa.data']).meta.set.wall")=='kashi' and len(r)==2,r)
    else:ok('new counts kept',any(x[3]==5 for x in r),r)

  g=new();g.click('.mn[data-p="ॐ नमः पार्वती पतये हर हर महादेव"]');g.fill('#sk-c','60480');g.screenshot(path='/tmp/total.png');g.click('#sk-s');ok('total added when choosing a mantra',g.inner_text('#n-life')=='60,480' and g.inner_text('#n-today')=='0',g.inner_text('#n-life'))
  g.evaluate("document.querySelector('#tap').click()");ok('counting goes on from there',g.inner_text('#n-life')=='60,481');g.click('#sank');ok('not asked again',g.query_selector('#sk-c') is None);g.click('#sx')
  g.click('nav [data-v=history]');g.click('#htot');g.fill('#ot-n','61236');ok('shows the new lifetime','61,237' in g.inner_text('#ot-n-t'));g.screenshot(path='/tmp/total2.png');g.click('#ot-s');ok('total changed in History','61,237' in g.inner_text('#hbody'));g.click('#toast button');ok('and can be undone','60,481' in g.inner_text('#hbody'))
