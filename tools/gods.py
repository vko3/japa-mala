# How app/gods/*.webp was made from the flat pictures (kept in the project files, not here): python3 tools/gods.py shiva. Paths are those of the machine it ran on
import numpy as np,base64,io,sys
from PIL import Image,ImageFilter,ImageEnhance
from scipy.ndimage import gaussian_filter as gf
n=sys.argv[1];im=Image.open(f'/tmp/w/flat-{n}.png').convert('RGB');W=1000;H=round(W*im.height/im.width);im=im.resize((W,H),Image.LANCZOS)
a=np.asarray(im,np.float32)/255;PX,PT,PB=145,210,60
e=np.pad(a,((PT,PB),(PX,PX),(0,0)),mode='edge' if n in('allap','lnlap','bllap','kalilap') else 'reflect')
if n in('glap','mlap','hlap','dlap','klap','kkap','avlap','bvlap','pmlap','rmlap','krlap','lxlap','svlap','rdlap','arlap','allap','rdblap','rklap','lnlap','bllap','lnblap','kalilap') or n[:2]=='t-': # the crown almost touches the top edge: no mirrored tip above it
  c=PX+round(W*.5);k=np.linspace(0,1,120)[None,:,None];e[:PT,c-60:c+60]=e[:PT,c-61:c-60]*(1-k)+e[:PT,c+60:c+61]*k
h,w=e.shape[:2];y=np.arange(h)[:,None];x=np.arange(w)[None]
d=np.maximum(np.maximum(PX-x,x-(PX+W-1)),np.maximum(PT-y,y-(PT+H-1))).astype(np.float32);s=np.clip(d/26,0,1)[...,None]
e=e*(1-s)+np.stack([gf(e[...,i],9) for i in range(3)],-1)*s
f=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1))
al=f(np.minimum(x,w-1-x)/(PX*.9))*f(y/(PT*.6))*f((h-1-y)/(PB+(.04 if n in("vwide","vlap","slap","mlap","glap","llap","hlap","dlap","klap","kkap","splap","avlap","bvlap","pmlap","rmlap","krlap","lxlap","svlap","rdlap","arlap","allap","rdblap","rklap","lnlap","bllap","lnblap","kalilap") or n[:2]=="t-" else .16)*H))
Image.fromarray((np.dstack([e,np.broadcast_to(al,(h,w))]).clip(0,1)*255).astype(np.uint8),'RGBA').save(f'/home/user/vko3/jm-new/app/gods/{n}.webp',quality=82,method=6)
g=ImageEnhance.Brightness(im.resize((40,60)).filter(ImageFilter.GaussianBlur(7))).enhance(.7).resize((60,130),Image.BICUBIC);b=io.BytesIO();g.save(b,'WEBP',quality=70)
open(f'/tmp/w/bd-{n}.txt','w').write(f'{H} '+base64.b64encode(b.getvalue()).decode())
