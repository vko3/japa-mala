const fs=require('fs');global.window={};require('../app/cities.js');const P=require('../app/panchang.js');const C=window.CITIES;let r=7;const rnd=()=>(r=r*16807%2147483647)/2147483647;const out=[];
for(let i=0;i<150;i++){const c=C[Math.floor(rnd()*C.length)],k=P.addDays('2026-01-01',Math.floor(rnd()*1460)),d=P.day(k,c);if(!d){console.log('null',c.name,k);continue}
 if(P.localKey(d.rise,c.tz)!==k||P.localKey(d.set,c.tz)!==k)console.log('wrong date',c.name,k);
 out.push({n:c.name,k,lat:c.lat,lon:c.lon,rise:d.rise,set:d.set,t:[d.tithi[0].i,d.tithi[0].end],nk:[d.nakshatra[0].i,d.nakshatra[0].end],y:[d.yoga[0].i,d.yoga[0].end]})}
fs.writeFileSync('acc.json',JSON.stringify(out));
let bad=0,n=0;for(const c of C){let t=Date.UTC(2026,11,25);const e=[];while(t<Date.UTC(2028,0,1)){const l=P.lunation(t,c);e.push(...l.items.filter(x=>x.kind==='ekadashi'));t=l.next}
 const s=new Set(e.map(x=>x.smarta));n+=e.length;if(e.length<24||e.length>28||s.size!==e.length){bad++;console.log('ek',c.name,e.length,s.size)}for(const x of e)if(x.pSmarta.end&&x.pSmarta.end<=x.pSmarta.start){bad++;console.log('parana',c.name,x.name)}}
console.log('ekadashi windows',n,'bad',bad);
