import threading,http.server,functools
from playwright.sync_api import sync_playwright
import flat
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',8124),functools.partial(H,directory='app'));threading.Thread(target=s.serve_forever,daemon=True).start()
STUB='''(()=>{let D={v:1,days:{m1:{'2026-12-27':648,'2026-12-28':648,'2026-12-29':756}},meta:{at:5,cur:'m1',mantras:[{id:'m1',name:'ॐ नमः पार्वती पतये हर हर महादेव',goal:7,target:125000,carry:58428}],set:{}}},cb;window.calls=[];let files=[];
const snap=()=>({exists:true,data:()=>D,metadata:{fromCache:false,hasPendingWrites:false}});
const doc={get:async()=>snap(),set:async d=>{D=JSON.parse(JSON.stringify(d));window.D=D;cb(snap())},onSnapshot:f=>{cb=f;setTimeout(()=>f(snap()),1500)}};
const mcp={callTool:async(a,t,i)=>{calls.push([a,t,i]);if(t=='create_file'){files.push(i);return{payload:{id:'f1'}}}if(t=='search_files')return{payload:{files:[{id:'f1',title:files[0].title}]}};if(t=='download_file_content')return{payload:{content:btoa(unescape(encodeURIComponent(files[0].textContent)))}};return{payload:{}}}};
window.claude={use:async n=>({db:{doc:()=>doc},user:{id:async()=>'u1'},mcp})[n]||null}})()'''
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']);c=b.new_context(viewport={'width':390,'height':800},timezone_id='Australia/Sydney');c.add_init_script(STUB)
  g=c.new_page();g.on('pageerror',lambda e:print('ERR',e));g.goto('http://127.0.0.1:8124/index.html',wait_until='domcontentloaded')
  for i in range(3):g.evaluate("document.querySelector('#tap').click()")
  g.wait_for_timeout(3500);n=lambda:g.inner_text('#nums').replace('\n',' ');print('756+3:',n(),g.evaluate("D.days.m1"));g.screenshot(path='/tmp/a.png')
  g.click('nav [data-v=settings]');g.click('#bksw');g.click('#bksw');g.wait_for_timeout(200);print(g.inner_text('#bmsg'))
  g.click('nav [data-v=japa]');[g.click('#undo') for _ in range(3)];print(n());g.wait_for_timeout(1500);print(g.evaluate("D.days.m1"))
  g.click('nav [data-v=settings]');g.click('#bkres');g.wait_for_timeout(300);print(g.inner_text('#bmsg'));g.click('#rday');g.wait_for_timeout(100);g.click('#rek');g.wait_for_timeout(300);print(g.inner_text('#rmsg'));print(g.evaluate("calls.filter(c=>c[1]=='create_event').map(c=>[c[2].summary,c[2].startTime,c[2].endTime])"))
  g.click('nav [data-v=panchang]');g.wait_for_timeout(300);g.screenshot(path='/tmp/b.png');g.click('nav [data-v=history]');g.screenshot(path='/tmp/c.png')
