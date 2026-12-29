// stand-ins for the phone's own features
window.PREF=JSON.parse(sessionStorage.getItem('pref')||'{}');window.N={sched:{},log:[],perm:'prompt',grant:true,back:null,min:0,shared:[],awake:0,geo:{latitude:-37.81,longitude:144.96}};
window.capacitorExports={registerPlugin:n=>({
 Preferences:{get:async({key})=>({value:PREF[key]??null}),set:async({key,value})=>{PREF[key]=value;sessionStorage.setItem('pref',JSON.stringify(PREF))}},
 LocalNotifications:{checkPermissions:async()=>({display:N.perm}),requestPermissions:async()=>(N.perm=N.grant?'granted':'denied',{display:N.perm}),createChannel:async c=>{(N.ch||={})[c.id]=c},cancel:async({notifications:l})=>l.forEach(x=>delete N.sched[x.id]),schedule:async({notifications:l})=>{l.forEach(x=>{if(N.sched[x.id])throw 'dup';N.sched[x.id]=JSON.parse(JSON.stringify(x))})},checkExactNotificationSetting:async()=>({exact_alarm:'granted'})},
 Geolocation:{getCurrentPosition:async()=>{if(!N.geo)throw 0;return{coords:N.geo}}},Filesystem:{writeFile:async o=>{N.file=o;return{uri:'file:///cache/'+o.path}}},Share:{share:async o=>{if(N.cancel)throw new Error('Share canceled');N.shared.push(o)}},
 App:{addListener:(e,f)=>{if(e=='backButton')N.back=f},minimizeApp:()=>N.min++},KeepAwake:{keepAwake:async()=>{N.awake=1},allowSleep:async()=>{N.awake=0}}})[n]};
