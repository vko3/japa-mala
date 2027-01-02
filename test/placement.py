# Every wallpaper on ten screen shapes: no gap at an edge, and its main part (K) not cut off, not behind the mala, not behind the mantra.
# python3 test/placement.py a|b|c|d|e (two shapes each), after python3 build-www.py. Prints only problems, and FAIL if there are any
import os,sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
import flat
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../www')));threading.Thread(target=s.serve_forever,daemon=True).start()
M=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'mock.js')).read()
# parts that must be seen, in picture coordinates. For the five in scenes3.js from the crown to the chin, in the picture's own group
K={'kalima':[(165,5,236,141),(74,108,104,162),(282,26,310,128),(314,98,352,142)],'venkateshwara':[(172,10,228,150),(88,100,142,160),(252,100,310,160),(112,226,140,272)],'lakshminarayan':[(105,18,165,128),(244,26,310,130),(30,82,80,140),(182,80,212,132),(294,172,346,226)],'radhakrishna':[(130,18,200,170),(212,60,290,176),(8,150,120,196),(318,140,372,180)],'ramdarbar':[(152,20,208,104),(246,40,300,118),(54,30,92,92),(44,146,98,192),(84,190,110,226)],'ashtalakshmi':[(48,46,94,106),(130,46,174,106),(218,46,262,106),(306,62,350,110),(44,168,94,222),(130,168,172,220),(220,168,262,220),(308,168,352,222),(68,202,98,236)],'ardhanari':[(165,13,234,143),(52,34,108,156),(280,120,336,160)],'radhaji':[(168,27,232,145),(178,188,234,226)],'saraswatiji':[(170,5,236,137),(266,104,342,150),(66,108,108,150)],'lakshmiji':[(168,5,238,136),(64,102,120,142),(280,102,336,142)],'krishnaji':[(185,7,256,172),(28,155,100,198)],'ramji':[(165,5,236,134),(118,164,150,214)],'panchmukhiji':[(165,14,236,148),(42,52,160,155),(240,50,352,157),(168,170,232,246)],'dashavatarbal':[(172,13,230,128),(29,224,90,286),(308,224,370,286)],'dashavatarji':[(172,23,230,134),(28,214,86,272),(314,214,372,272)],'shivparvati':[(122,12,187,150),(213,55,278,171)],'shivaji':[(173,58,228,161)],'shivlingji':[(158,118,237,206)],'mahakaalji':[(172,4,228,199),(158,146,238,240)],'bhairavji':[(172,15,233,140)],'vishnuji':[(175,25,232,144)],'adishakti':[(170,11,232,130),(134,152,164,202)],'ganeshji':[(165,5,235,150),(118,164,150,216)],'hanumanji':[(170,8,230,148)],'hanumanvan':[(165,10,227,122),(314,212,372,296),(166,238,232,268)],'shivling':[(140,90,260,158)]}
J='''([k])=>{const v=document.querySelector('#wall svg'),q=v.getScreenCTM(),a=document.querySelector('#app').getBoundingClientRect(),m=document.querySelector('#mala').getScreenCTM(),R=[...document.querySelectorAll('#mname,#mtext')].filter(e=>e.offsetHeight).map(e=>{const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()]}).flat(),nav=document.querySelector('nav').getBoundingClientRect().top;const cx=m.e+m.a*180,cy=m.f+m.d*172,rr=m.a*163;
const G=[...document.querySelectorAll('#wall [data-up],#wall [data-dn]')];const T=(x0,y0,x1,y1)=>{const F=document.querySelector('#wall [data-fit]');if(F)return F.getScreenCTM();let g=G.filter(g=>y1<225?g.dataset.up:g.dataset.dn).sort((A,B)=>{const d=h=>Math.abs((h.dataset.dn||'0').split(' ')[0]-(x0+x1)/2);return d(A)-d(B)})[0];return (g||v).getScreenCTM()};const out={cov:[q.f<=a.top+1,q.f+q.d*860>=a.bottom-1],mid:Math.round((cy-q.f)/q.d),app:[Math.round(a.width),Math.round(a.height)],k:[]};for(const [x0,y0,x1,y1] of k){const z=T(x0,y0,x1,y1);let n=0,off=0,mala=0,txt=0;for(let i=0;i<=16;i++)for(let j=0;j<=16;j++){n++;const x=z.e+z.a*(x0+(x1-x0)*i/16),y=z.f+z.d*(y0+(y1-y0)*j/16);if(x<a.left||x>a.right||y<a.top||y>nav)off++;else if(Math.hypot(x-cx,y-cy)<rr)mala++;else if(R.some(r=>x>r.left&&x<r.right&&y>r.top&&y<r.bottom))txt++;}out.k.push([off,mala,txt].map(z=>Math.round(z/n*100)))}return out}'''
SZ={'a':[(360,640),(360,740)],'b':[(390,844),(412,915)],'c':[(627,677),(800,1280)],'d':[(320,568),(360,800)],'e':[(1200,750),(673,841)]}[sys.argv[1]]
bad=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
  for w,h in SZ:
    g=b.new_context(viewport={'width':w,'height':h}).new_page();g.on('pageerror',lambda e:print('ERR',e));g.route('**/capacitor.js',lambda r:r.fulfill(body=M,content_type='text/javascript'));g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.wait_for_timeout(500);g.click('.mn >> nth=1');g.click('#sk-s');g.wait_for_timeout(300)
    g.add_style_tag(content='#toast{display:none!important}')
    ids=g.evaluate('WALLS.map(w=>w.id)');no=g.evaluate('WALLS.filter(w=>!THUMBS[w.id]).map(w=>w.id)');bad+=len(no);print('no small picture, run tools/thumbs.py:',no) if no else 0
    two=[i for i in set(ids) if ids.count(i)>1];bad+=len(two);print('two wallpapers with one id:',two) if two else 0
    for i in ids:
      g.evaluate("i=>{document.querySelector('nav [data-v=settings]').click();const m=document.querySelector('#wmore');if(!m.hidden)m.click();document.querySelector(`#walls [data-w=${i}]`).click();document.querySelector('nav [data-v=japa]').click()}",i)
      g.wait_for_timeout(60);r=g.evaluate(J,[K.get(i,[])])
      if i==ids[0]:print(w,h,'app',r['app'],'mala at',r['mid'])
      if not all(r['cov']):bad+=1;print(w,h,i,'GAP',r['cov'])
      for k in r['k']:
        if k[0]>6 or k[1]>25 or k[2]>25:bad+=1;print(w,h,i,'off%d mala%d text%d'%tuple(k))
print('FAIL' if bad else 'PASS placement',sys.argv[1]);sys.exit(bad>0)
