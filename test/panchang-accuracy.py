import json,swisseph as s
s.set_sid_mode(s.SIDM_LAHIRI);fl=s.FLG_MOSEPH;J=lambda ms:ms/86400000+2440587.5
L=lambda b,j,sid:s.calc_ut(j,b,fl|(s.FLG_SIDEREAL if sid else 0))[0][0]
F={'t':(lambda j:(L(1,j,0)-L(0,j,0))%360,12),'nk':(lambda j:L(1,j,1),40/3),'y':(lambda j:(L(1,j,1)+L(0,j,1))%360,40/3)}
w={k:0 for k in('rise','set','t','nk','y')};idx=0
for x in json.load(open('acc.json')):
  g=(x['lon'],x['lat'],0)
  for k,f in(('rise',s.CALC_RISE),('set',s.CALC_SET)):
    a=s.rise_trans(J(x[k])-.2,s.SUN,f,g,1013.25,15,fl)[1][0];w[k]=max(w[k],abs(a-J(x[k]))*86400)
  for k,(f,z) in F.items():
    i,e=x[k];v=f(J(x['rise']));
    if int(v//z)!=i:idx+=1;print('idx',x['n'],x['k'],k)
    j=J(e);d=((i+1)*z-f(j)+180)%360-180;w[k]=max(w[k],abs(d)/({'t':12.2,'nk':13.2,'y':14.1}[k])*86400)
print('worst seconds off',{k:round(v) for k,v in w.items()},'wrong index',idx)
