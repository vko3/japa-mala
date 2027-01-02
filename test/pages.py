# Reads the Panchang, Vrat and Festival pages as a person does, in English and Hindi, and compares every time on them with a second calculation
# (PyEphem, which the app does not use). python3 test/pages.py 0..3 (four parts that can run side by side)
import threading,http.server,functools,json,math,os,re,sys,datetime as D
from zoneinfo import ZoneInfo as Z
import ephem
from playwright.sync_api import sync_playwright
import flat
PART=int(sys.argv[1]) if len(sys.argv)>1 else 0

class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='www'));threading.Thread(target=s.serve_forever,daemon=True).start()
M=open('test/mock.js').read();bad=0;n=0;U=D.timezone.utc;hr=lambda x:D.timedelta(hours=x);worst={}
def ok(name,c,x='',say=0):
  global bad,n;n+=1;bad+=not c
  if not c or say:print(('PASS ' if c else 'FAIL ')+name,x if not c else '',flush=True)
CITY={'Sydney':(-33.8688,151.2093,'Australia/Sydney'),'Delhi':(28.6139,77.2090,'Asia/Kolkata'),'Mumbai':(19.0760,72.8777,'Asia/Kolkata'),'London':(51.5074,-0.1278,'Europe/London')}
nm,lang=[('Sydney','en'),('Delhi','hi'),('Mumbai','en'),('Sydney','hi')][PART];A,O,TZ=CITY[nm];z=Z(TZ)
TI='Pratipada Dwitiya Tritiya Chaturthi Panchami Shashthi Saptami Ashtami Navami Dashami Ekadashi Dwadashi Trayodashi Chaturdashi'.split()
NK=[x.replace('_',' ') for x in 'Ashwini Bharani Krittika Rohini Mrigashira Ardra Punarvasu Pushya Ashlesha Magha Purva_Phalguni Uttara_Phalguni Hasta Chitra Swati Vishakha Anuradha Jyeshtha Mula Purva_Ashadha Uttara_Ashadha Shravana Dhanishtha Shatabhisha Purva_Bhadrapada Uttara_Bhadrapada Revati'.split()]
Eph=lambda t:ephem.Date(t.astimezone(U).replace(tzinfo=None));Back=lambda x:ephem.Date(x).datetime().replace(tzinfo=U)
def lon(t):
  e=Eph(t);o=[]
  for B in(ephem.Moon,ephem.Sun):b=B(e);o.append(math.degrees(ephem.Ecliptic(ephem.Equatorial(b.g_ra,b.g_dec,epoch=e),epoch=e).lon))
  return o
def aya(t):y=(t-D.datetime(2000,1,1,12,tzinfo=U)).total_seconds()/86400/365.25;return 23.85709+y*50.2877/3600 # Lahiri, mean
F={'tithi':(lambda t:(lambda m,u:(m-u)%360)(*lon(t)),12),'nak':(lambda t:(lon(t)[0]-aya(t))%360,40/3),'yoga':(lambda t:(sum(lon(t))-2*aya(t))%360,40/3),'kar':(lambda t:(lambda m,u:(m-u)%360)(*lon(t)),6)}
def segs(k,a,b): # the parts running from a to b: number and end
  f,w=F[k];o=[];t=a
  while 1:
    i=math.floor(f(t)/w);lo,hi=t,t+hr(30 if w>6 else 15)
    while math.floor(f(hi)/w)==i:hi+=hr(3)
    while(hi-lo).total_seconds()>2:
      m=lo+(hi-lo)/2;q=math.floor(f(m)/w)
      if q==i:lo=m
      else:hi=m
    o.append((i,hi));t=hi+D.timedelta(seconds=20)
    if hi>=b:return o
def ob(day):b=ephem.Observer();b.lat,b.lon,b.pressure,b.horizon=str(A),str(O),0,'-0:34';b.date=Eph(D.datetime.combine(day,D.time(0),z));return b
def sun(day):b=ob(day);r=b.next_rising(ephem.Sun());b.date=r;return Back(r),Back(b.next_setting(ephem.Sun()))
def moon(day):
  o=[]
  for f in('next_rising','next_setting'):x=Back(getattr(ob(day),f)(ephem.Moon())).astimezone(z);o.append(x if x.date()==day else None)
  return o
MH=dict(zip('जनवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर'.split(),range(1,13)));ME=dict(zip('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(),range(1,13)))
PER={'सुबह':'am','भोर':'am','तड़के':'am','रात':'?','दोपहर':'?','शाम':'pm'}
def times(x): # every time in a text as minutes; a missing am or pm is taken from the other end
  x=x.replace('\xa0',' ').replace('\u202f',' ');o=[]
  for m in re.finditer(r'(?:(सुबह|भोर|तड़के|रात|दोपहर|शाम) )?(\d{1,2}):(\d\d)(?: ?([ap])m)?',x):o.append([m[1] or (m[4] and m[4]+'m'),int(m[2])%12*60+int(m[3])])
  return o
def same(txt,want,what,g=1.7): # times have no date here, so 12-hour distance, then the half of the day where it is written
  t=times(txt);good=len(t)==len(want);d=[]
  for (p,v),w in zip(t,want):
    w=w.astimezone(z);m=w.hour*60+w.minute+w.second/60;e=abs((v-m+360)%720-360);d.append(e);good&=e<=g
    if p in('am','pm'):good&=(p=='pm')==(m>=720) or min(m%720,720-m%720)<2
  worst[what.split(':')[0]]=max([worst.get(what.split(':')[0],0)]+d);ok(f'{what}',good,(txt,[w.astimezone(z).strftime('%d %H:%M:%S') for w in want]))
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']);c=b.new_context(viewport={'width':390,'height':844},timezone_id=TZ)
  c.route('**/*',lambda r:(r.fulfill(body=M,content_type='text/javascript') if r.request.url.endswith('/capacitor.js') else r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith(('data:','blob:')) else r.abort()))
  c.route('**/native.js',lambda r:r.fulfill(body=open('www/native.js').read().replace('start(a) { api = a;','start(a) { api = window.TEST = a;'),content_type='text/javascript'))
  g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));NOW=D.datetime(2026,12,30,16,30,tzinfo=z);g.clock.install(time=NOW);g.goto(f'http://127.0.0.1:{s.server_port}/index.html');W=lambda n:(g.clock.run_for(n),g.wait_for_timeout(40));W(800)
  g.click('.mn');g.click('#sk-s');W(400);g.click('nav [data-v=settings]');g.click('#splace');g.fill('#pl-q',nm);W(100);g.locator('#pl-l button',has_text=re.compile('^'+nm)).first.click();W(500)
  if lang=='hi':g.click('nav [data-v=settings]');g.evaluate("HINDI.set(true)");W(300)
  tr=lambda x:g.evaluate('x=>HINDI.on?HINDI.T(x):x',x)
  JUNK=r'undefined|NaN|Invalid|\[object|null|Infinity'
  def clean(t,where):
    ok(where+': nothing broken on the page',not re.search(JUNK,t),re.findall(JUNK,t))
    if lang=='hi':ok(where+': no English left',not re.search('[A-Za-z]{2,}',t),re.findall('[A-Za-z]{2,}[^\n]*',t)[:4])
  def pan(day,now=None): # one Panchang page
    ds=str(day);r,t=sun(day);r2=sun(day+D.timedelta(1))[0];L=(t-r);N=r2-t;pt=sun(day-D.timedelta(1))[1];w=day.isoweekday()%7;P8=lambda i:[r+L*(i-1)/8,r+L*i/8];q=(now or r);a=now if now and now<r else r;tag=ds+(now.strftime(' %H:%M') if now else '')
    x=g.evaluate("()=>{document.querySelectorAll('#pbody details').forEach(e=>e.open=true);const d=e=>e?e.innerText:'',R=q=>[...document.querySelectorAll(q+'>div')].map(e=>d(e.querySelector('dd')));return {sun:[...document.querySelectorAll('.skyt b')].map(d),hero:d(document.querySelector('#hero')),rk:d(document.querySelector('.rk b')),pk:R('.pk'),muh:R('[data-f=muh] dl'),sky:R('[data-f=sky] dl'),ch:[...document.querySelectorAll('.ch')].map(d),all:d(document.querySelector('#v-panchang'))}}")
    clean(x['all'],tag);same(' '.join(x['sun']),[r,t],'sunrise and sunset: '+tag);same(x['rk'],P8([8,2,7,5,6,4,3][w]),'Rahu Kaal: '+tag);same(x['pk'][4],P8([5,4,3,2,1,7,6][w]),'Yamaganda: '+tag);same(x['pk'][5],P8([7,6,5,4,3,2,1][w]),'Gulika: '+tag)
    ok('Abhijit: '+tag,(not times(x['pk'][3])) if w==3 else 1,x['pk'][3])
    if w!=3:same(x['pk'][3],[r+L*7/15,r+L*8/15],'Abhijit: '+tag)
    i,e=segs('tithi',q,q)[0];same(re.sub(r'(?s)^.*?\n','',x['hero']).split('\n')[0] if 0 else next(y for y in x['hero'].split('\n') if times(y)),[e],'tithi at the top: '+tag)
    name='Purnima' if i==14 else 'Amavasya' if i==29 else TI[i%15];ok('tithi name: '+tag,tr(('Shukla ' if i<15 else 'Krishna ')+name) in x['hero'],(name,x['hero']))
    for j,k in((0,'nak'),(1,'yoga'),(2,'kar')):
      i,e=segs(k,q,q)[0];same(x['pk'][j],[e],k+' at the top: '+tag,2.2 if k!='kar' else 1.7)
      if k=='nak':ok('nakshatra name: '+tag,tr(NK[i]) in x['pk'][j],(NK[i],x['pk'][j]))
    m=x['muh'];pn=(r-pt)/15;same(m[0],[r-pn*2,r-pn],'Brahma: '+tag);same(m[1],[r+L*2/3,r+L*11/15],'Vijaya: '+tag);same(re.sub('\n.*','',m[2]),[t+N*7/15,t+N*8/15],'Nishita: '+tag)
    bh=[(max(r,a),min(r2,a+0*N+(f-a))) for a,f in[]];K=segs('kar',r,r2);st=r;B=[]
    for i,e in K:
      if 1<=i<57 and (i-1)%7==6:B.append((st,min(e,r2)))
      st=e
    ok('Bhadra yes or no: '+tag,(len(m)>3)==bool(B),(m,B))
    if B and len(m)>3:same(re.sub('\n[^\n]*$','',m[3]),[y for v in B for y in v],'Bhadra: '+tag)
    y=x['sky'];same(y[0],[e for _,e in segs('tithi',r,r2)],'all tithi: '+tag);same(y[1],[e for _,e in segs('nak',r,r2)],'all nakshatra: '+tag,2.2);same(y[2],[e for _,e in segs('yoga',r,r2)],'all yoga: '+tag,2.2);same(y[3],[e for _,e in K],'all karana: '+tag);same(y[5].split('\n')[0],[v for v in moon(day) if v],'moonrise and moonset: '+tag,2.5)
    for v in x['ch'][:0]:pass
    same(' '.join(x['ch']),[v for i in range(8) for v in(r+L*i/8,r+L*(i+1)/8)],'choghadiya: '+tag)
  g.click('nav [data-v=panchang]');W(200);pan(NOW.date(),NOW)
  days=[D.date(2026,12,31)+D.timedelta(PART*3+13*i) for i in range(29)] # over a year, all weekdays and seasons, both clock changes in Sydney
  for d in days:g.fill('#pinput',str(d));g.dispatch_event('#pinput','change');W(30);pan(d)
  ok('weekday and date on the page',str(days[-1].day) in g.inner_text('#pdate') and str(days[-1].year) in g.inner_text('#pdate'),g.inner_text('#pdate'))
  # 5 am and just after midnight: what runs then, not what will run at sunrise
  for i,h in((1,(5,0)),(2,(0,20)),(3,(4,45))):
    now=D.datetime.combine(D.date(2026,12,30)+D.timedelta(i),D.time(*h),z);g.clock.set_fixed_time(now);g.click('nav [data-v=japa]');g.click('nav [data-v=panchang]');g.evaluate("document.querySelector('#pdate').click()");g.wait_for_timeout(60);pan(now.date(),now)
  g.clock.set_fixed_time(NOW);g.click('nav [data-v=vrat]');g.wait_for_timeout(100);cnt=0
  thithis={'ekadashi':(10,25),'Pradosh':(12,27),'Shivaratri':(28,),'Purnima':(14,),'Amavasya':(29,)}
  for f in('ekadashi','shiva','moon','fest'):
    g.click(f'#vf [data-f={f}]');g.wait_for_timeout(60);clean(g.inner_text('#v-vrat'),f+' list')
    L=g.evaluate("f=>[...document.querySelectorAll('#vlist .vr')].map(e=>e.innerText)",f);src=g.evaluate("f=>TEST.upcoming(f).map(v=>({...v,d:TEST.vdate(v)}))",f);ok(f'{f}: list and calculation have the same length ({len(L)})',len(L)==len(src)>=(12 if f=='moon' else 20),len(L),1)
    ok(f+': in order of date',[v['d'] for v in src]==sorted(v['d'] for v in src))
    for i,(txt,v) in enumerate(zip(L,src)):
      day=D.date.fromisoformat(v['d']);r,t=sun(day);r2=sun(day+D.timedelta(1))[0];tag=v['name']+' '+v['d'];cnt+=1
      ok('day number: '+tag,txt.split('\n')[0].startswith(str(day.day)) and tr(v['name']) in txt,txt)
      g.locator('#vlist .vr h3 button').nth(i).click();q=g.inner_text('#sbox');clean(q,tag);rows=dict(g.evaluate("[...document.querySelectorAll('#sbox dl>div')].map(e=>[e.querySelector('dt').innerText,e.querySelector('dd').innerText])"));R=lambda k:rows.get(tr(k)) or ''
      same(R('Sunrise')+' '+R('Sunset'),[r,t],'day sheet sun: '+tag)
      same(g.evaluate("[...document.querySelectorAll('#sbox dl')].pop().querySelectorAll('dd')[2].innerText"),[e for _,e in segs('tithi',r,r2)],'day sheet tithi: '+tag)
      if f!='fest':
        st,en=[D.datetime.fromtimestamp(v[k]/1000,U) for k in('start','end')];mid=st+(en-st)/2;k=math.floor(F['tithi'][0](mid)/12);kind=f if f=='ekadashi' else next(x for x in thithis if x in v['name']);ok('right tithi: '+tag,k in thithis[kind],k)
        s0=segs('tithi',st-hr(1),st-hr(1))[0][1];same(rows[tr('Tithi')] if 0 else g.evaluate("document.querySelector('#sbox dl dd').innerText"),[s0,segs('tithi',mid,mid)[0][1]],'vrat tithi: '+tag)
        N=r2-t;win={'ekadashi':(r-D.timedelta(days=1),r2),'Pradosh':(t,t+N/5),'Shivaratri':(t+N*7/15,t+N*8/15)}.get(kind)
        if kind in('Pradosh','Shivaratri'):
          o=lambda dd:(lambda S:(lambda a,b:(min(en,b)-max(st,a)).total_seconds())(*((S[1],S[1]+S[2]/5) if kind=='Pradosh' else (S[1]+S[2]*7/15,S[1]+S[2]*8/15))))((lambda x:(x[0],x[1],sun(dd+D.timedelta(1))[0]-x[1]))(sun(dd)))
          v0=o(day);ok('kept on the evening with most of the tithi: '+tag,v0>0 and v0>=max(o(day-D.timedelta(1)),o(day+D.timedelta(1)))-60,[v0,o(day-D.timedelta(1)),o(day+D.timedelta(1))])
        if f=='ekadashi':
          x=v['pSmarta'];a,e=[D.datetime.fromtimestamp(x[k]/1000,U) if x[k] else None for k in('start','end')];n1,n2=sun(day+D.timedelta(1));dw=segs('tithi',en+hr(1),en+hr(1))[0][1];hv=en+(dw-en)/4
          ok('fast broken next day, after sunrise and Hari Vasara, before Dwadashi ends: '+tag,a>=n1-hr(.03) and (e is None or (a>=hv-hr(.05) and e<=dw+hr(.05) and e>a)),(a,e,n1,hv,dw));same(re.sub('^[^,]*,','',R('Break the fast')),[a]+([e] if e else []),'break the fast: '+tag)
      else:ok('festival has a note: '+tag,tr(v['note']) in q,q[:200])
      g.click('#sx')
  ok('no errors',not er,er)
print('biggest difference in minutes:',{k:round(v,1) for k,v in worst.items()});print(f'{nm} {lang}: '+('ALL PASSED ' if not bad else f'{bad} FAILED of ')+f'{n} checks, {len(days)+4} days and {cnt} vrat and festival dates')
