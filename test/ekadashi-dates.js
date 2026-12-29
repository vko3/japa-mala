const P=require('../app/panchang.js');const I={lat:28.6139,lon:77.209,tz:'Asia/Kolkata'},S={lat:-33.8688,lon:151.2093,tz:'Australia/Sydney'},L={lat:34.6868,lon:-118.1542,tz:'America/Los_Angeles'};
const f=(ms,c)=>ms?P.localKey(ms,c.tz).slice(5)+' '+new Date(ms).toLocaleTimeString('en-GB',{timeZone:c.tz}).slice(0,5):'-';
const list=(c,a,b)=>{let t=a,e=[];while(t<b){const l=P.lunation(t,c);e.push(...l.items.filter(x=>x.kind=='ekadashi'));t=l.next}return e};
const D=list(I,Date.UTC(2026,11,25),Date.UTC(2028,0,1)).filter(x=>x.smarta.startsWith('2027'));
const ref='01-03 01-18 02-02 02-17 03-04 03-18 04-02 04-17 05-02 05-16 06-01 06-14 06-30 07-14 07-29 08-12 08-28 09-11 09-26 10-11 10-25 11-10 11-24 12-09 12-23'.split(' ');
console.log('Delhi 2027 vs published:',D.length,D.filter((x,i)=>x.smarta.slice(5)!==ref[i]).map(x=>x.name+x.smarta));
for(const x of list(I,Date.UTC(2026,0,5),Date.UTC(2026,11,25)))console.log(x.smarta,x.name,f(x.pSmarta.start,I),f(x.pSmarta.end,I));
console.log('LAN',list(L,Date.UTC(2026,11,25),Date.UTC(2028,0,1)).map(x=>x.smarta.slice(5)).join(' '));
console.log('SYD',list(S,Date.UTC(2026,11,25),Date.UTC(2028,0,1)).map(x=>x.smarta.slice(5)+(x.vaish!=x.smarta?'/'+x.vaish.slice(8):'')+' '+f(x.pSmarta.start,S)+'-'+f(x.pSmarta.end,S)).join('\n'));
