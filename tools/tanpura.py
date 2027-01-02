# Makes app/puja/tanpura.mp3, the soft sound of the puja page: a real 8-string tambura in E flat with one long Om, sung by a man on its Pa, twice in each round.
# tambura: freesound.org/s/506312 (CC0, free without credit). Om: freesound.org/s/522687 by CarlosCarty, CC BY 4.0, credited in About and credits.
# The file holds the round with a little of its own end before it and its own start after it, so puja.js can loop it without a seam: loopStart .5, loopEnd .5 + LEN
import numpy as np,subprocess,sys,os
from scipy.signal import butter,sosfiltfilt
os.chdir(os.path.dirname(os.path.abspath(__file__)));SR=44100;LEN=48;X=5
def read(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(float)
t=read('sound/tambura-506312.mp3');at=float(sys.argv[1]) if len(sys.argv)>1 else 40
seg=t[int(at*SR):int((at+LEN+X)*SR)];r=np.linspace(0,1,X*SR)[:,None];loop=seg[:LEN*SR].copy();loop[:X*SR]=loop[:X*SR]*np.sqrt(r)+seg[LEN*SR:]*np.sqrt(1-r)
db=lambda a:20*np.log10(np.sqrt((a**2).mean()))
loop=sosfiltfilt(butter(2,[55,6500],'band',fs=SR,output='sos'),np.concatenate([loop]*3),axis=0)[LEN*SR:2*LEN*SR];loop*=10**((-25-db(loop))/20)
o=read('sound/om-522687.mp3');e=np.abs(o).max(1);on=np.where(e>.02)[0];o=o[max(0,on[0]-SR//10):on[-1]];n=len(o);f=np.ones(n);a,b=int(.8*SR),int(4*SR);f[:a]=np.linspace(0,1,a)**2;f[-b:]=np.linspace(1,0,b)**2;o=sosfiltfilt(butter(2,[80,4000],'band',fs=SR,output='sos'),o*f[:,None],axis=0);o*=10**((-27-db(o))/20)
for s in(2,26):i=np.arange(s*SR,s*SR+n)%len(loop);np.add.at(loop,i,o)
print('om',round(n/SR,1),'s; loop rms',round(db(loop),1),'peak',round(float(np.abs(loop).max()),2),'by 6 s',[round(db(loop[k*6*SR:(k+1)*6*SR]),1) for k in range(8)],'seam',round(float(np.abs(loop[0]-loop[-1]).max()),4))
h=SR;w=np.concatenate([loop[-h:],loop,loop[:h]]).astype(np.float32)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a','96k','-map_metadata','-1','../app/puja/tanpura.mp3'],input=w.tobytes(),check=True);print(os.path.getsize('../app/puja/tanpura.mp3')//1024,'KB')
