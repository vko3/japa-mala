# Makes app/thumbs.js: a small picture of every wallpaper for the gallery in Settings, so that phones do not have to draw 49 detailed scenes at once.
# Run it after changing or adding a wallpaper: python3 tools/thumbs.py
import base64,io,os
from PIL import Image
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/../app')
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--no-sandbox']);g=b.new_page(viewport={'width':234,'height':416});g.goto('file://'+os.getcwd()+'/mic.js');g.set_content('<style>body{margin:0}body{overflow:hidden}svg{width:234px;height:503px;margin-top:-42px;display:block}</style><div id=x></div>')
  for f in ('wallpapers','scenes3','places'):g.add_script_tag(path=f+'.js')
  o=[]
  for i in g.evaluate('WALLS.map(w=>w.id)'):
    g.evaluate("i=>{document.querySelector('#x').innerHTML=WALLS.find(w=>w.id===i).svg();const f=document.querySelector('[data-lap]'),l=f?f.dataset.lap.split(' '):[];if(l[4]){const q=f.querySelector('image');q.setAttribute('href','gods/'+l[4]+'.webp');q.setAttribute('height',(+l[5]+270)*.4);f.querySelector('[data-over]').style.display='none';f.setAttribute('transform',`translate(${200-l[0]*1.15} ${120-l[3]*1.15}) scale(1.15)`)}}",i);g.evaluate("Promise.all([...document.querySelectorAll('image')].map(q=>{const i=new Image();i.src=q.href.baseVal;return i.decode()}))");g.wait_for_timeout(120 if i in('shivaji','kalima','venkateshwara','lakshminarayan','radhakrishna','ramdarbar','ashtalakshmi','ardhanari','radhaji','saraswatiji','lakshmiji','krishnaji','ramji','panchmukhiji','dashavatarbal','dashavatarji','shivparvati','shivlingji','mahakaalji','bhairavji','vishnuji','adishakti','ganeshji','hanumanji','hanumanvan') else 0);m=Image.open(io.BytesIO(g.screenshot())).convert('RGB');f=io.BytesIO();m.save(f,'WEBP',quality=74,method=6);o.append(f"  {i}: '{base64.b64encode(f.getvalue()).decode()}'")
open('thumbs.js','w').write('// Made by tools/thumbs.py from the wallpapers. Do not edit by hand\nwindow.THUMBS = {\n'+',\n'.join(o)+'\n};\n');print(len(o),'pictures',os.path.getsize('thumbs.js')//1024,'KB')
