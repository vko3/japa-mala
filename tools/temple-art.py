# Gives the drawn temples and places of temples.js, temples2.js, scenes.js and wallpapers.js the look of the owner's pictures:
# painted sky, light on the stone, glowing lamps, carved gold arch, and the temple above the mala instead of behind it.
# python3 tools/temple-art.py frame.png outdir id[:zoom:dx:dy] ...   frame.png is the flat Ram picture (1536 wide), for the arch
import sys,os,io,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter as gf,zoom,median_filter
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));W,H=1536,1500
def arch(path):
  m=Image.open(path).convert('RGB').crop((0,0,W,H));p=[(0,0),(397,0),(362,45),(310,48),(262,75),(232,122),(185,135),(150,165),(133,215),(133,258),(100,262),(98,350),(80,400),(80,740),(97,800),(97,890),(115,890),(115,1500),(0,1500)]
  k=Image.new('L',(W,H));ImageDraw.Draw(k).polygon(p,fill=255);k=np.asarray(k.filter(ImageFilter.GaussianBlur(1.2)),np.float32)/255;a=np.asarray(m,np.float32)/255;L=W//2
  return np.concatenate([a[:,:L],a[:,:L][:,::-1]],1),np.concatenate([k[:,:L],k[:,:L][:,::-1]],1)[...,None]
def noise(seed,sx,sy,n=5):
  r=np.random.default_rng(seed);o=0;A=1;T=0
  for i in range(n):
    q=2**i;g=r.random((int(sy*q)+3,int(sx*q)+3));z=zoom(g,(H/(g.shape[0]-2),W/(g.shape[1]-2)),order=3)[:H,:W];o=o+A*z;T+=A;A*=.52
  o/=T;return (o-o.min())/(o.max()-o.min())
def quant(a,k):
  i=Image.fromarray((a.clip(0,1)*255).astype(np.uint8));return np.asarray(i.quantize(k,method=Image.Quantize.MEDIANCUT,dither=0).convert('RGB'),np.float32)/255
S=lambda a,b:1-(1-a)*(1-b)
# a sky of its own where the drawing's sky has the colour of the temple
SKY={'ayodhya':[np.array(v) for v in ((.20,.12,.36),(.34,.17,.44),(.58,.27,.46),(.84,.42,.42),(.98,.62,.42))]}
def melt(a,dark):
  # the ground goes into the dark as a soft bowl: no straight edge beside the pillars below the temple (owner's phone, 2 Jan 2027)
  y=np.linspace(0,1,H)[:,None];x=np.linspace(0,1,W)[None];s=lambda v:np.clip(v,0,1)**2*(3-2*np.clip(v,0,1))
  e=np.hypot((x-.5)/.5,np.clip(y-.5,0,1)/.27);k=s((e-.72)/.34)*s((y-.52)/.1);t=np.maximum(k,s((y-.6)/.16))[...,None];return a*(1-t)+np.asarray(dark)*t
def main():
  if sys.argv[1]=='melt': # melt flat.png '#rrggbb' ...: only the ground of pictures already made
    for f,d in zip(sys.argv[2::2],sys.argv[3::2]):
      a=melt(np.asarray(Image.open(f).convert('RGB'),np.float32)/255,[int(d[i:i+2],16)/255 for i in(1,3,5)]);Image.fromarray((a.clip(0,1)*255).astype(np.uint8)).save(f)
    return
  fr,mk=arch(sys.argv[1]);out=sys.argv[2];y=np.linspace(0,1,H)[:,None];x=np.linspace(0,1,W)[None]
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--no-sandbox']);g=b.new_page(viewport={'width':400,'height':860},device_scale_factor=4);g.set_content('<style>body{margin:0;background:transparent}svg{width:400px;height:860px;display:block}</style><div id=x></div>')
    for f in ('wallpapers','temples','temples2','scenes','scenes2'):g.add_script_tag(path=f'{HERE}/../spare-wallpapers/{f}.js')
    for n,arg in enumerate(sys.argv[3:]):
      i,zm,dx,dy=(arg.split(':')+['','',''])[:4];zm=float(zm or .84);dx=float(dx or 0);dy=float(dy or 0)
      def shot(nosky):
        g.evaluate("""([i,n])=>{const d=document.querySelector('#x');d.innerHTML=WALLS.find(w=>w.id===i).svg();if(n)for(const e of [...d.querySelectorAll('rect[fill="url(#a)"],circle[fill="url(#g)"]')])e.remove()}""",[i,nosky]);return np.asarray(Image.open(io.BytesIO(g.screenshot(omit_background=True))).convert('RGBA'),np.float32)/255
      full=shot(False)[...,:3];T=shot(True)
      # the part from y 330 down, as wide as the space between the pillars
      q=W/400*zm/4;im=Image.fromarray((T*255).astype(np.uint8));im=im.resize((round(1600*q),round(3440*q)),Image.LANCZOS);lay=Image.new('RGBA',(W,H));ox=round((W-im.width)/2+dx*W/400);oy=round((-8-350*zm+dy)*W/400);lay.paste(im,(ox,oy));L=np.asarray(lay,np.float32)/255
      if ox>0: # carry the ground to both sides, behind the pillars
        L=L.copy();L[:,:ox+3]=L[:,ox+3:2*ox+6][:,::-1][:,:ox+3];e=ox+im.width-3;w=W-e;L[:,e:]=L[:,e-w:e][:,::-1]
      col,al=L[...,:3],L[...,3:]
      # sky: the colours of the drawing, with painted clouds
      c=[full[int(v*4),40:120].mean(0) for v in (60,230,330,420,500)];c=SKY.get(i,c);yy=np.clip(y*2.1,0,1)*(len(c)-1);j=np.clip(yy.astype(int),0,len(c)-2);f=yy-j;C=np.array(c);sky=C[j[:,0]]*(1-f)+C[j[:,0]+1]*f;sky=np.repeat(sky[:,None],W,1)
      lum=sky.mean();day=lum>.3;m=noise(n+3,1.3,9,6);band=np.floor(np.clip((m-.38)*2.2,0,.999)*6)/6;band=gf(band,1.5)[...,None]
      lit=np.array([1,.80,.60]) if c[2][0]>c[2][2] else np.array([.97,.96,.97]);hi=sky*.35+lit*.65 if day else sky*.6+np.array([.50,.46,.78])*.4;lo=sky*np.array([.66,.58,.74])
      if i in SKY:hi=sky*.72+np.array([1,.62,.52])*.28;lo=sky*.72
      up=np.clip(1.15-y*1.5,0,1)[...,None];sky=sky*(1-band*.75)+(hi*band+lo*(1-band))*band*.75;d=noise(n+40,1.6,11,6);dk=(np.floor(np.clip((d-.52)*3,0,.999)*4)/4)[...,None];sky=sky*(1-dk*.5*up)+lo*dk*.5*up
      sx,sy=.5,.17;r=np.hypot((x-sx),(y-sy)*H/W);sky=S(sky,np.exp(-(r/.2)**2)[...,None]*np.array([1,.74,.4])*.22)
      # light and weather on the stone
      tex=noise(n+80,26,26,4)-.5;big=noise(n+120,5,5,3)-.5;lg=col.mean(-1);edge=gf(lg,1)-gf(lg,7)
      col=col*(1.1+.16*tex+.22*big)[...,None];col=col+edge[...,None]*.55
      A=al[...,0];rim=np.clip(A-np.roll(np.roll(gf(A,2.5),5,0),0,1),0,1);col=S(col,(rim*.85)[...,None]*np.array([1,.8,.45]))
      # lit windows and lamps glow
      w=np.clip((full*0).sum(),0,0);br=np.clip((col[...,0]-.82)*5,0,1)*np.clip((col[...,0]-col[...,2]-.3)*4,0,1)*A;glow=sum(gf(br,s)*k for s,k in((6,1.2),(18,1.5),(48,1.4)))
      sky=sky**1.35*.9;col=col**1.2*np.array([1,.96,.9]);a=sky*(1-al)+col*al;a=S(a,np.clip(glow*.5,0,.6)[...,None]*np.array([1,.62,.22]))
      a=a*(1-np.clip((y-.5)*2.6,0,1)**1.4)[...,None] if False else a
      v=1-.2*np.clip(np.abs(x-.5)*2,0,1)**3;a=a*v[...,None];a=.46+(a-.5)*1.16;g1=a.mean(-1,keepdims=True);a=g1+(a-g1)*1.28
      a=np.stack([median_filter(a[...,k],5) for k in range(3)],-1);a=quant(a,110)
      a=a*(1-mk)+fr*mk
      dark=C[0]*.16;a=melt(a,dark)
      Image.fromarray((a.clip(0,1)*255).astype(np.uint8)).save(f'{out}/flat-t-{i}.png');print(i,'#%02x%02x%02x'%tuple(int(v*255) for v in dark),flush=True)
main()
