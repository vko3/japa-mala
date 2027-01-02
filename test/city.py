# Switching the city in the app: Sydney, Delhi, Mumbai, London, New York and back. Every time on the Panchang and Vrat pages, the widget and
# the reminders must follow. Compared with a second calculation (PyEphem, not used by the app) and, for 30 Dec 2026, with published times.
import threading,http.server,functools,json,math,os,re,datetime as D
from zoneinfo import ZoneInfo as Z
import ephem
from playwright.sync_api import sync_playwright
import flat
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',8171),functools.partial(H,directory='www'));threading.Thread(target=s.serve_forever,daemon=True).start()
M=open('test/mock.js').read();bad=0
def ok(n,c,x=''):
  global bad;bad+=not c;print(('PASS ' if c else 'FAIL ')+n,x if not c else '',flush=True)
CITY={'Sydney':(-33.8688,151.2093,'Australia/Sydney'),'Delhi':(28.6139,77.2090,'Asia/Kolkata'),'Mumbai':(19.0760,72.8777,'Asia/Kolkata'),'London':(51.5074,-0.1278,'Europe/London'),'New York':(40.7128,-74.0060,'America/New_York')}
NOW=D.datetime(2026,12,30,5,30,tzinfo=D.timezone.utc) # 4:30 pm in Sydney, 11 am in India, 30 December in all but New York (half past midnight)
def sun(n,day): # rise and set of the upper edge, with the usual refraction at the horizon
  a,o,z=CITY[n];b=ephem.Observer();b.lat,b.lon,b.pressure,b.horizon=str(a),str(o),0,'-0:34';b.date=D.datetime.combine(day,D.time(0),Z(z)).astimezone(D.timezone.utc).replace(tzinfo=None)
  r=b.next_rising(ephem.Sun());b.date=r;t=b.next_setting(ephem.Sun());return [ephem.Date(x).datetime().replace(tzinfo=D.timezone.utc).astimezone(Z(z)) for x in(r,t)]
def parts(n,day): # 8 equal parts of the daylight, by weekday
  r,t=sun(n,day);q=(t-r)/8;w=day.isoweekday()%7;p=lambda i:(r+q*(i-1),r+q*i)
  return {'Sunrise':r,'Sunset':t,'Rahu Kaal':p([8,2,7,5,6,4,3][w]),'Yamaganda':p([5,4,3,2,1,7,6][w]),'Gulika Kaal':p([7,6,5,4,3,2,1][w])}
def lon(t,sid=0):
  e=ephem.Date(t.astimezone(D.timezone.utc).replace(tzinfo=None));m=ephem.Moon(e);u=ephem.Sun(e);q=lambda b:math.degrees(ephem.Ecliptic(ephem.Equatorial(b.g_ra,b.g_dec,epoch=e),epoch=e).lon);return q(m),q(u)
def tend(t): # next end of the tithi after t
  f=lambda x:(lon(x)[0]-lon(x)[1])%360;i=math.floor(f(t)/12);lo,hi=t,t+D.timedelta(hours=27)
  for _ in range(40):
    m=lo+(hi-lo)/2
    if math.floor(f(m)/12)==i:lo=m
    else:hi=m
  return lo
mins=lambda x:x.hour*60+x.minute+x.second/60
def T(x):
  h,m,a=re.match(r'(\d+):(\d+)\s*([ap])m',x).groups();return int(h)%12*60+int(m)+(720 if a=='p' else 0)
times=lambda x:[T(y) for y in re.findall(r'\d+:\d+\s*[ap]m',re.sub(r'(\d+:\d+)(?=\s*(?:to|–|-)\s*\d+:\d+\s*([ap]m))',r'\1 \2',x))]
near=lambda a,b,g=1.6:min(abs(a-b),1440-abs(a-b))<=g
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']);c=b.new_context(viewport={'width':390,'height':844},timezone_id='Australia/Sydney')
  c.route('**/*',lambda r:(r.fulfill(body=M,content_type='text/javascript') if r.request.url.endswith('/capacitor.js') else r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith(('data:','blob:')) else r.abort()))
  g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.clock.install(time=NOW);g.goto('http://127.0.0.1:8171/index.html');W=lambda n:(g.clock.run_for(n),g.wait_for_timeout(60));W(800)
  g.click('.mn');g.click('#sk-s');W(400);g.click('nav [data-v=settings]')
  g.click('#rek');W(500);g.click('#rfe');W(2500)
  def pick(n):
    g.click('nav [data-v=settings]');g.click('#splace');g.fill('#pl-q',n);W(100);g.locator('#pl-l button',has_text=re.compile('^'+n)).first.click();W(3500);assert n in g.inner_text('#splace'),g.inner_text('#splace')
  def read():
    r={};g.click('nav [data-v=panchang]');W(200);r['place']=g.inner_text('#pplace');r['date']=g.inner_text('#pdate');g.evaluate("document.querySelectorAll('#pbody details').forEach(e=>e.open=true)");W(100)
    x=[y.inner_text() for y in g.query_selector_all('.skyt b')];r['Sunrise'],r['Sunset']=x;r['Rahu Kaal']=g.inner_text('.rk b');r['hero']=g.inner_text('#hero')
    r['rows']=g.evaluate("[...document.querySelectorAll('#pbody dl>div')].map(e=>[e.querySelector('dt').innerText,e.querySelector('dd').innerText])");r['chog']=g.evaluate("[...document.querySelectorAll('.ch')].map(e=>e.innerText)")
    g.click('nav [data-v=vrat]');W(200);r['note']=g.inner_text('#vnote')
    for f in('ekadashi','fest'):g.click(f'#vf [data-f={f}]');W(100);r[f]=g.inner_text('#vlist');r[f+'top']=g.inner_text('#nextek')
    g.click('#vf [data-f=ekadashi]');g.click('#vlist .vr button');W(100);r['sheet']=g.inner_text('#sbox');g.click('#sx')
    W(2000);r['widget']=g.evaluate('N.widget');r['sched']=g.evaluate("Object.values(N.sched).filter(x=>x.id<1000).sort((a,b)=>a.id-b.id).map(x=>[x.title,x.body,new Date(x.schedule.at).getTime()])");return r
  R={};order=['Sydney','Delhi','Mumbai','London','New York']
  for n in order:pick(n);R[n]=read()
  for n in order:
    r=R[n];z=Z(CITY[n][2]);day=NOW.astimezone(z).date();e=parts(n,day);row=dict((a,b) for a,b in reversed(r['rows']))
    ok(n+': name and local date on the page',r['place']==n and str(day.day)+' ' in r['date'] and n in r['note'],(r['place'],r['date'],r['note']))
    for k in('Sunrise','Sunset'):ok(f'{n}: {k} {r[k]}',near(times(r[k])[0],mins(e[k])),e[k].strftime('%H:%M:%S'))
    for k in('Rahu Kaal','Yamaganda','Gulika Kaal'):v=r.get(k) or row[k];t=times(v);ok(f'{n}: {k} {v}',len(t)==2 and all(near(a,mins(b)) for a,b in zip(t,e[k])),[x.strftime('%H:%M:%S') for x in e[k]])
    t=tend(NOW);ok(f"{n}: tithi until {re.search('until (.*)',r['hero']).group(1)}",near(times(r['hero'])[0],mins(t.astimezone(z))),t.astimezone(z).strftime('%d %H:%M:%S'))
    ok(f'{n}: 8 choghadiya parts, sunrise to sunset',len(r['chog'])==8 and near(times(r['chog'][0])[0],mins(e['Sunrise'])) and near(times(r['chog'][-1])[-1],mins(e['Sunset'])),r['chog'])
    ek=[x for x in r['sched'] if 'Ekadashi' in x[0] or 'Fast on' in x[1]];ok(f'{n}: 12 Ekadashi reminders name this place',len(ek)==12 and all(x[1].endswith(n) for x in ek),ek[:2])
    d=re.search(r'Break the fast\s+(.*)',r['sheet'],re.S).group(1).split('\n')[0];ok(f'{n}: first reminder says the same time as the page: {d}',d.replace('\u202f',' ') in ek[0][1].replace('\u202f',' '),ek[0])
  print('\n'.join(f"{n}: "+' | '.join([R[n]['Sunrise'],R[n]['Sunset'],R[n]['Rahu Kaal'],R[n]['hero'].split(chr(10))[1]]+[a+' '+b.replace(chr(10),' ') for a,b in R[n]['rows'][:1]]+[R[n]['sched'][0][1]]) for n in order))
  ok('every place has its own times',len({R[n]['Rahu Kaal'] for n in order})==5 and len({R[n]['Sunrise'] for n in order})==5)
  pub={'Sunrise':['5:46 am'],'Sunset':['8:09 pm'],'Rahu Kaal':['12:57 pm','2:45 pm'],'hero':['6:07 pm']}
  for k,v in pub.items():ok('Sydney as published: '+k,all(near(a,T(b),1.1) for a,b in zip(times(R['Sydney'][k]),v)),R['Sydney'][k])
  pick('Sydney');q=read()
  for k in q:ok('back in Sydney, the same as at first: '+k,q[k]==R['Sydney'][k],(str(q[k])[:300],str(R['Sydney'][k])[:300]))
  wd=[json.dumps(R[n]['widget'],sort_keys=True) for n in order];ok('widget data follows the place',len(set(wd))>1);ok('no errors',not er,er)
print('ALL PASSED' if not bad else f'{bad} FAILED')
