# Counting by voice, from teaching to counting, with made-up chants played into the microphone. Run after build-www.py.
import json,os,threading,http.server,functools
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R+'/app'));threading.Thread(target=s.serve_forever,daemon=True).start()
# each chant is a buzz passed through two moving filters, like a mouth changing vowels
MIC="""(()=>{const V={a:[750,1200],i:[300,2300],u:[320,800],e:[450,1900],o:[480,900]},W={vasu:'oaoaaeaueaa',shiva:'oaaiaa',odd:'iuiuiu'};let c,d;
navigator.mediaDevices.getUserMedia=async()=>{c=new AudioContext({sampleRate:16000});d=c.createMediaStreamDestination();const n=c.createBufferSource(),b=c.createBuffer(1,16000,16000),x=b.getChannelData(0);for(let i=0;i<16000;i++)x[i]=(Math.random()-.5)*.001;n.buffer=b;n.loop=true;n.connect(d);n.start();return d.stream};
window.chant=(w,k=1)=>new Promise(r=>{const t=c.currentTime+.05,o=c.createOscillator(),g=c.createGain(),L=.16*k,s=[...W[w]];o.type='sawtooth';o.frequency.value=125+Math.random()*10;g.gain.value=0;g.connect(d);for(const j of [0,1]){const f=c.createBiquadFilter();f.type='bandpass';f.Q.value=7;s.forEach((v,i)=>f.frequency.setTargetAtTime(V[v][j],t+i*L,.025));o.connect(f);f.connect(g)}g.gain.setTargetAtTime(.5,t,.01);g.gain.setTargetAtTime(0,t+s.length*L-.03,.01);o.start(t);o.stop(t+s.length*L+.1);o.onended=()=>setTimeout(r,250)})})()"""
I=lambda i,n:{'id':i,'n':1,'name':n}
D={'v':1,'days':{},'meta':{'at':1,'cur':'s','set':{'ui':'en'},'mantras':[{'id':'s','name':'Mine','goal':1,'target':0,'carry':0,'items':[I('a','ॐ नमः शिवाय'),I('b','ॐ नमो भगवते वासुदेवाय'),I('c','राधे राधे')]},{'id':'one','name':'ॐ नमः शिवाय','goal':1,'target':0,'carry':0}]}}
STUB="(()=>{window.D="+json.dumps(D)+";const mk=()=>({exists:true,data:()=>JSON.parse(JSON.stringify(D)),metadata:{fromCache:false,hasPendingWrites:false}});const doc={get:async()=>mk(),set:async v=>{window.D=v},onSnapshot:f=>{setTimeout(()=>f(mk()),50);return()=>{}}};window.claude={use:async n=>({db:{doc:()=>doc},user:{id:async()=>'u1'}})[n]||null}})()"
HOOK="\n;window.X=s=>eval(s);}" # lets this test look inside the app
bad=[]
def ok(n,x,note=''):
  print('PASS' if x else 'FAIL',n,note);x or bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox','--autoplay-policy=no-user-gesture-required']);c=b.new_context(viewport={'width':412,'height':820});c.add_init_script(MIC);c.add_init_script(STUB);g=c.new_page();c.route('**/app.js*',lambda r:r.fulfill(content_type='text/javascript',body=open(R+'/app/app.js').read().rstrip()[:-1]+HOOK));er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.wait_for_timeout(900)
  X=lambda e:g.evaluate('e=>X(e)',e)
  n=lambda i:X(f"get('{i}',today())")
  def teach(words):
    g.click('#vt-b');g.wait_for_timeout(500)
    for i,w in enumerate(words):g.evaluate("([w,k])=>chant(w,k)",[w,[1,1.1,.92,1.05][i%4]]);g.click('#vt-b')
    g.wait_for_timeout(200)
  g.click('#voice');ok('nothing taught yet: straight to the lesson for this mantra',X("!!$('vt-b')") and g.locator('#sbox [data-i]').count()==0)
  X("closeSheet();chosen={d:today(),id:'b'};renderAll()");g.click('#voice');teach(['vasu','vasu','odd','vasu'])
  ok('one odd chant does not spoil the lesson',g.locator('#sbox [data-go]').count()==1 and g.locator('#sbox [data-i]').count()==1,g.inner_text('#sbox .msg'))
  g.screenshot(path='/tmp/voice1.png')
  g.click('#sbox [data-go="1"]');g.wait_for_timeout(600);ok('listening with one mantra of three',X("!$('ear').hidden&&act().id==='b'"),g.inner_text('#earmsg'))
  g.screenshot(path='/tmp/voice2.png')
  for k in (1,1.1,.9,1,1.05):g.evaluate("k=>chant('vasu',k)",k)
  g.wait_for_timeout(400);ok('5 chants count 5',n('b')==5,n('b'))
  g.click('#earstop');g.click('#voice');g.click('#sbox [data-go="1"]');g.wait_for_timeout(300);g.evaluate("(async()=>{for(let i=0;i<6;i++){chant('vasu',[1,1.1,.9][i%3]);await new Promise(r=>setTimeout(r,1760*[1,1.1,.9][i%3]+30))}})()");g.wait_for_timeout(700)
  ok('chanting at once, with no gaps, counts every one',n('b')==11,n('b'));X("add('b',today(),-6);renderAll()")
  g.evaluate("chant('odd')");g.wait_for_timeout(900);ok('another sound does not count',n('b')==5,n('b'))
  g.click('#tap');ok('a tap counts while listening',n('b')==6)
  g.evaluate("for(let i=6;i<108;i++)document.querySelector('#tap').click()");g.wait_for_timeout(1900)
  ok('after the mala it stays on the taught mantra',n('b')==108 and X("act().id==='b'&&!!ear"),g.inner_text('#earmsg'))
  g.evaluate("chant('vasu')");g.wait_for_timeout(900);ok('and keeps counting',n('b')==109,n('b'))
  g.click('#earstop');g.click('#voice');g.click('#vs-m');g.click('#sbox [data-i="0"]');teach(['shiva']*4);ok('a second one can be taught later',g.locator('#sbox [data-go]').count()==2)
  g.click('#sbox [data-go="0"]');g.wait_for_timeout(500);g.evaluate("for(let i=0;i<108;i++)document.querySelector('#tap').click()");g.wait_for_timeout(1900);ok('then it moves between the taught ones',X("act().id==='b'||act().id==='a'") and n('a')==108,X("act().id"))
  g.click('#earstop');g.click('#voice');g.click('#vs-m');g.click('#sbox [data-i="2"]');teach(['odd','vasu','shiva','vasu','odd'])
  ok('mixed chants ask for more, not a restart',X("!!$('vt-b')"),g.inner_text('#vt-m'))
  X("closeSheet();setMeta(m=>m.cur='one');renderAll()");g.click('#voice');ok('a single taught mantra shows Start and its chants',g.locator('#vl-l .it').count()==1 and g.input_value('#vl-l input')=='ॐ नमः शिवाय',g.inner_text('#sbox'))
  g.click('#vl-add');g.fill('#vt-n','Guru mantra');teach(['vasu']*4);ok('a second chant under the same mantra',g.locator('#vl-l .it').count()==2 and g.input_value('#vl-l [data-n="1"]')=='Guru mantra')
  g.click('#vl-add');teach(['odd']*4);ok('a third, without a name',g.locator('#vl-l .it').count()==3);g.screenshot(path='/tmp/voice3.png')
  g.click('#vl-l [data-a=up][data-i="1"]');ok('the guru mantra moves to the top',g.input_value('#vl-l [data-n="0"]')=='Guru mantra');g.fill('#vl-l [data-n="2"]','Third');g.keyboard.press('Tab');g.select_option('#vl-q','30')
  keep="JSON.parse(localStorage['japa.voice'])['+ॐ नमः शिवाय'].map(x=>x.main?'main':x.n).join()";ok('order and names are kept',g.evaluate(keep)=='Guru mantra,main,Third',g.evaluate(keep))
  c0=n('one');g.click('#vl-go');g.wait_for_timeout(600);ok('listening',X("!$('ear').hidden"))
  ok('it says which chant comes first',g.inner_text('#earnow').startswith('Guru mantra') and 'Chant 1 of 3' in g.inner_text('#earnow') and '0 of 108' in g.inner_text('#earnow'),g.inner_text('#earnow'))
  seq=['shiva','vasu','odd','vasu','shiva','odd','odd','vasu','shiva']
  for w in seq:g.evaluate("w=>chant(w)",w)
  g.wait_for_timeout(700);ok('each of the three counts once for the one mantra',n('one')-c0==len(seq),n('one')-c0)
  # one mala of each, in order, and following the person when they change it
  X("(()=>{for(const k in S.base)if(k.startsWith('v.'))delete S.base[k];for(const k in S.delta)if(k.startsWith('v.'))delete S.delta[k];window.BELLS=0;window.T0=tone;ear.f.go(0);ear.l.want=0;ear.say()})()");c0=n('one')-len(seq)
  tal=lambda:X("ear.vs.map(x=>get(vid(cur(),x),today()))");b0=n('one')
  r=X("(()=>{const o=[];for(let i=1;i<=108;i++){count(true,i%9?0:2);if(ear.rang>=0)o.push(i)}return o})()");ok('the bell comes at 108 of the first chant, though some sounded like another',r==[108] and tal()==[108,0,0],[r,tal()])
  ok('and the next chant is up','Mala done' in g.inner_text('#earnow') and 'Chant 2 of 3' in g.inner_text('#earnow'),g.inner_text('#earnow'));ok('the full mala on the screen is the one of that chant',g.text_content('#cnt')=='108',g.text_content('#cnt'));g.wait_for_timeout(1700);ok('then it starts again for the next',g.text_content('#cnt')=='0',g.text_content('#cnt'));g.screenshot(path='/tmp/voice4.png')
  X("(()=>{for(let i=0;i<10;i++)count(true,2)})()");ok('another chant than expected: the count follows and moves with it',tal()==[108,0,10] and X("ear.f.at")==2,tal())
  r=X("(()=>{const o=[];for(let i=11;i<=108;i++){count(true,2);if(ear.rang>=0)o.push(i)}return o})()");ok('its own bell, then back to the one left out',r==[108] and X("ear.f.at")==1 and tal()==[108,0,108],[r,tal()])
  X("unhold();$('undo').click()");ok('undo with nothing in this chant takes only from the total',tal()==[108,0,108]);X("count(true,1);$('undo').click()");ok('undo takes from the chant too',tal()==[108,0,108],tal())
  ok('the mantra has all of them once',n('one')-b0==215,n('one')-b0);ok('chant counts are in no total',X("life(cur())")==n('one'),X("life(cur())"))
  g.click('#earstop');g.click('#voice');ok('each chant shows its malas',g.inner_text('#vl-l').count('Today: 1 mala')==2 and '1 mala in all' in g.inner_text('#vl-l'),g.inner_text('#vl-l'));g.screenshot(path='/tmp/voice5.png')
  bk=X("backup()");ok('the backup holds the taught chants',len(json.loads(bk)['voice'])>=2 and json.loads(bk)['app']=='japa-mala',len(bk));ok('the short one does not','"voice"' not in X("backup(true)"))
  old=X("JSON.stringify(Object.keys(prints))");X("(()=>{for(const k in prints)delete prints[k];savePrints()})()");ok('nothing taught',X("printsOf(cur()).length")==0)
  g.evaluate("t=>{window.BK=t}",bk);X("restored(window.BK)");ok('a restore brings every chant back in order',X("voices(cur()).map(x=>x.main?'main':x.n).join()")=='Guru mantra,main,Third' and X("JSON.stringify(Object.keys(prints).sort())===JSON.stringify(JSON.parse(%s).sort())"%json.dumps(old)),X("voices(cur()).map(x=>x.main?'main':x.n).join()"))
  X("restored(window.BK)");ok('a second restore adds nothing',X("voices(cur()).length")==3 and n('one')-b0==215,n('one')-b0)
  X("(()=>{const b=JSON.parse(window.BK);delete b.voice;restored(JSON.stringify(b));b.voice={'+x':5,'y':{v:2,mid:9},'+ॐ नमः शिवाय':[{id:'q',n:'bad',p:{v:2,mid:5,l:3}},null]};restored(JSON.stringify(b))})()");ok('an old backup and a broken one leave the chants alone',X("voices(cur()).length")==3)
  X("add('one',today(),%d-get('one',today()));closeSheet();renderAll();listen()"%b0);g.wait_for_timeout(500)
  g.click('#earstop');g.click('#voice');g.click('#vl-l [data-a=x][data-i="2"]');ok('remove asks first',g.locator('#vl-l .it').count()==3);g.click('#vl-l [data-a=x][data-i="2"]');ok('then removes, counts stay',g.locator('#vl-l .it').count()==2 and n('one')-c0==len(seq))
  g.click('#vl-go');g.wait_for_timeout(500);g.evaluate("chant('odd')");g.wait_for_timeout(900);ok('a removed chant no longer counts',n('one')-c0==len(seq),n('one')-c0);g.click('#earstop')
  ok('a lesson from the version before still works alone',X("(()=>{const k={...prints};delete prints['+ॐ नमः शिवाय'];const r=printsOf(cur()).length;Object.assign(prints,k);return r})()")==1)
  ok('no errors',not er,er);b.close()
print('ALL PASSED' if not bad else 'FAILED '+str(bad));raise SystemExit(bool(bad))
