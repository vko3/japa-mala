# Settings as a short list with pages: every setting of the version before is still there and can be reached by a person, saved choices stay, Back and Escape work.
# python3 test/settings.py, after build-www.py
import os,re,json,threading,http.server,functools
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__))
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=D+'/../www'));threading.Thread(target=s.serve_forever,daemon=True).start()
M=open(D+'/mock.js').read();bad=0
def ok(n,v,x=''):
  global bad;bad+=not v;print('PASS' if v else 'FAIL',n,x if not v else '')
# what Settings held in version 1.2 and build 16191ce, and the page it is on now
WHERE={'':['ui','lang','ver'],'mantra':['smantra','ssank'],'look':['wf','walls','wmore','lookn'],'look/sym':['sympick'],'look/bead':['beadpick'],'look/colour':['themes'],'sound':['bead','mbell'],
 'rem':['rday','rtime','rdays','reve','etime','rek','rfe','nsound','rplay','rtest','rbat','rchk'],'panch':['homep','splace','trad','region','mstyle'],'backup':['bksw','lastb','bkres','fback','frest'],'widget':['wadd'],'about':['privacy','about','respect','fbk','seva']}
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
  for w,h,hi in[(360,728,0),(320,568,1)]:
    g=b.new_context(viewport={'width':w,'height':h},has_touch=True).new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.route('**/capacitor.js',lambda r:r.fulfill(body=M,content_type='text/javascript'));g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.wait_for_timeout(500);g.click('.mn >> nth=1');g.click('#sk-s');g.wait_for_timeout(300)
    # choices made before this version
    g.evaluate("()=>{const k='japa.v1',v=JSON.parse(localStorage[k]);Object.assign(v.meta.set,{wall:'vishnuji',beads:'tulsi',theme:Object.keys(v.meta.set.theme||{})[0]||'',trad:'vaish',region:'guj',mstyle:'am',homep:'1',vib:'1'});localStorage[k]=JSON.stringify(v);const n=v.meta.mantras.find(x=>x.id===v.meta.cur).name;localStorage['japa.voice']=JSON.stringify({[n]:{v:2,mid:60},['+'+n]:[{n:'गुरु मंत्र',p:{v:2,mid:60}},{main:1}]})}");g.reload();g.wait_for_timeout(700)
    if hi:g.evaluate("HINDI.set(true)")
    g.click('nav [data-v=settings]');g.wait_for_timeout(300);tag=f'{w}:'
    ok(tag+' only the list shows',g.locator('.grp:visible').count()==0 and g.locator('.srow:visible').count()==9,g.locator('.srow:visible').count());ok(tag+' the list is short',g.evaluate("document.querySelector('#v-settings').scrollHeight")<1000,g.evaluate("document.querySelector('#v-settings').scrollHeight"))
    if not hi:ok(tag+' it says what is chosen','Lotus' in g.inner_text('#v-look') or 'Vishnu' in g.inner_text('#v-look') and 'Tulsi' in g.inner_text('#v-look'),g.inner_text('#v-look'))
    lost=[]
    for k,ids in WHERE.items():
      a,_,t=k.partition('/')
      if a:g.click(f'[data-g={a}]');g.wait_for_timeout(120)
      if t:g.click(f'#ltabs [data-n={t}]')
      if a=='rem':
        for i in('rday','reve'):g.click('#'+i);g.wait_for_timeout(500)
        ok(tag+' a phone problem shows without opening anything',g.is_visible('#rchk'));g.evaluate("document.querySelector('#rtry').open=false");g.click('#rtry summary')
      if a=='backup':g.click('#g-backup summary')
      for i in ids:
        if not g.is_visible('#'+i):lost.append(f'{k}:{i}')
      wide=g.evaluate("[...document.querySelectorAll('#v-settings *')].filter(e=>e.offsetParent&&e.getBoundingClientRect().right>innerWidth+1).map(e=>e.id||e.className).slice(0,4)")
      if wide:ok(tag+' fits '+k,False,wide)
      if a and a!='look' or t=='colour':g.evaluate('N.back()') if a!='sound' else g.keyboard.press('Escape');ok(tag+' back from '+a,g.is_visible('#sroot') and not g.evaluate("N.min"))
      elif a=='look':g.click('#gback')
    ok(tag+' every setting is there',not lost,lost)
    v=g.evaluate("[S_=document.querySelector('#trad').value,document.querySelector('#region').value,document.querySelector('#mstyle').value,document.querySelector('#homep').getAttribute('aria-checked'),document.querySelector('#beadpick [aria-pressed=true]').dataset.n,document.querySelector('#walls [aria-pressed=true]')?.dataset.w,document.querySelector('#bead').value]");ok(tag+' choices from before are kept',v[:5]==['vaish','guj','am','true','tulsi'] and v[6] in('both','vib'),v)
    g.click('[data-g=voice]');g.wait_for_timeout(200);ok(tag+' Count by voice opens with both chants',g.locator('#vl-l .it').count()==2 and g.input_value('#vl-l input >> nth=0')=='गुरु मंत्र');g.screenshot(path=f'/tmp/voicelist{hi}.png');x=re.findall('[A-Za-z]{3,}',g.inner_text('#sbox')) if hi else [];ok(tag+' all in the chosen language',not x,x);g.click('#vl-add');x=re.findall('[A-Za-z]{3,}',g.inner_text('#sbox')) if hi else [];ok(tag+' teaching too',not x and g.is_visible('#vt-n'),x);g.evaluate('N.back()');g.click('[data-g=panch]');g.click('nav [data-v=japa]');g.click('nav [data-v=settings]');ok(tag+' Settings opens at the list again',g.is_visible('#sroot') and not g.is_visible('#trad'))
    g.evaluate('N.back()');ok(tag+' then back to the mala',g.is_visible('#tap'));ok(tag+' no errors',not er,er);g.context.close()
  b.close()
print('ALL PASSED' if not bad else f'{bad} FAILED');raise SystemExit(bool(bad))
