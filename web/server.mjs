import {setup} from './setup.mjs';
import {inboxSession} from './inbox.mjs';
const inbox=inboxSession();
import {account} from './google.mjs';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {agenda} from './calendar.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const port=Number(process.env.PORT)||4317, file='.private/settings.json';
fs.mkdirSync('.private',{recursive:true,mode:0o700});
let cfg=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)): {name:'',place:{name:'Mumbai',latitude:19.0760,longitude:72.8777,timezone:'Asia/Kolkata'},devices:[]};
function save(){fs.writeFileSync(file,JSON.stringify(cfg),{mode:0o600})}
const ips=Object.entries(os.networkInterfaces()).sort(([a],[b])=>Number(/virtual|vethernet|docker|vpn/i.test(a))-Number(/virtual|vethernet|docker|vpn/i.test(b))).flatMap(([,v])=>v).filter(x=>x.family==='IPv4'&&!x.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address)).map(x=>x.address);
let pin='',validUntil=0;
const online=new Map();
let attempts=[],weather,calendar,failed={},busy={};
let air=null,airNext=0,airBusy=false;
async function updateAir(){
 if(airBusy||Date.now()<airNext)return;
 const p=cfg.place;airBusy=true;
 try{
 const q=new URLSearchParams({latitude:p.latitude,longitude:p.longitude,timezone:p.timezone,current:'us_aqi,pm2_5',hourly:'us_aqi',forecast_days:2});
 const result=await (await remote('https://air-quality-api.open-meteo.com/v1/air-quality?'+q)).json();
 if(!Number.isFinite(result.current?.us_aqi))throw Error();
 if(p===cfg.place){air={...result,at:Date.now()};airNext=Date.now()+3600000}
 }catch{if(p===cfg.place)airNext=Date.now()+600000}
 finally{airBusy=false;if(p!==cfg.place)updateAir()}
}
let localClient;
try{
 const client=JSON.parse(fs.readFileSync('.private/google-client.json','utf8')).installed;
 if(client?.client_id?.endsWith('.apps.googleusercontent.com')&&client.client_secret)localClient=client
}catch{}
const accountApi=account(cfg,save,localClient),sources=['tasks','mail','googleCalendar'];
const onboarding=setup(cfg,save,accountApi,ips,port);
 const allowed=onboarding.allowed;
 let oauthIssue='',issues={},until=0,draft,cache={},retry={},generation=0;
function clearGoogle(){
 if(accountApi.enabled('mail'))inbox.disconnect();
 generation++;draft=null;issues={};oauthIssue='';until=0;cache={};
 for(const k of sources){delete retry[k];delete failed[k]}
}
function activeCalendar(){return accountApi.enabled('googleCalendar')?cache.googleCalendar:calendar}
function state(local){
 const visible=until>Date.now()&&!['away','guest','art'].includes(cfg.display?.view),cal=allowed('googleCalendar')?activeCalendar():null;
 const items=cal?.items.map(({start,end,day,until,physical,title})=>({start,end,day,until,physical,title:visible&&!cfg.hide?title:'Event'}));
 const tasks=[...(allowed('tasks')?[...(cache.tasks||[]),...(cfg.localTasks||[])]:[])].map(({title,day,deadline,time})=>({day,deadline,time,title:visible?title:'Task'}));
 const mail=accountApi.enabled('mail')?cache.mail:inbox.mail;
 return {local,slides:!['away','art','guest'].includes(cfg.display?.view)?onboarding.photos().map(x=>x.id):[],important:allowed('important')?mail?.important||0:0,serverNow:Date.now(),air,display:cfg.display||null,place:cfg.place,weather,failed,until,travel:cfg.travel||0,connected:!!cfg.feed||accountApi.enabled('googleCalendar'),calendar:cal&&{at:cal.at,items},tasks,mail:allowed('mail')&&mail&&{...mail,important:0,vip:visible?mail.vip:[]},...(local?{...onboarding.info(),clientReady:!!(localClient||cfg.google||cfg.identity),readOnlyGoogle:!!cfg.google?.readOnly,declined:cfg.google?.declined||[],inboxStatus:inbox.status,issues,oauthIssue,loaded:Object.fromEntries(sources.map(k=>[k,!!cache[k]])),hide:cfg.hide,pin:Date.now()<validUntil?pin:'',validUntil,paired:cfg.devices.length,online:cfg.devices.filter(k=>online.get(k)>Date.now()-30000).length,ips,feedSet:!!cfg.feed,google:cfg.google?.keys||[],vip:(cfg.vip||[]).join(', ')}:{})}
}
function localDate(ms){
 const timezone=cfg.place.timezone;
 return new Intl.DateTimeFormat('sv-SE',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(ms).replace(' ','T')
}
function propose(b){
 const now=Date.now(),today=localDate(now).slice(0,10);
 let action,preview;
 if(b.type==='task'){
 const title=String(b.title||'').trim().slice(0,150),day=b.day||today,time=b.time||'';
 if(!title||!/^\d{4}-\d\d-\d\d$/.test(day)||day<today||time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error();
 const local=!accountApi.writable('tasks')||!!time;
 action={type:'task',title,day,time,deadline:/hackathon/i.test(title),local};
 preview='Add “'+title+'” to '+(local?'Luma':'Google Tasks')+' for '+day+' '+time+'?'
 }else if(b.type==='move'){
 if(until<=now||cfg.hide||failed.googleCalendar)throw Error();
 const match=cache.googleCalendar?.items.filter(e=>localDate(e.start)===today+'T'+b.from);
 if(match?.length!==1||!match[0].movable||!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.to))throw Error();
 const e=match[0],start=e.start+Date.parse(today+'T'+b.to+'Z')-Date.parse(today+'T'+b.from+'Z'),end=start+e.end-e.start;
 if(start<=now||localDate(start)!==today+'T'+b.to||cache.googleCalendar.items.some(x=>x!==e&&!x.day&&x.start<end&&x.end>start))throw Error();
 action={type:'move',id:e.id,etag:e.etag,start,end};
 preview='Move “'+e.title+'” today from '+b.from+' to '+b.to+'?'
 }else throw Error();
 const id=crypto.randomUUID();draft={id,action,expires:now+60000};return {id,preview}
}
async function confirmDraft(id){
 if(!draft||draft.id!==id||draft.expires<Date.now())throw Error();
 const {action}=draft;draft=null;
 if(action.local){cfg.localTasks=[...(cfg.localTasks||[]).filter(x=>x.day>=localDate(Date.now()).slice(0,10)),action];save()}
 else{
 if(action.type==='move'&&until<=Date.now())throw Error();
 await accountApi.apply(action);
 const key=action.type==='move'?'googleCalendar':'tasks';
 retry[key]=0;await refresh(key)
 }
}

async function remote(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(18000),redirect:'error'});
 if(!r.ok)throw Error();return r
}
async function getCalendar(url){
 if(!/^https:\/\/calendar\.google\.com\/calendar\/ical\/[^/?#]+\/(private-[a-zA-Z0-9_-]+|public)\/basic\.ics$/.test(url))throw Error();
 return {items:agenda(await (await remote(url)).text()),at:Date.now()}
}
async function refresh(key){
 let p=cfg.place,url=cfg.feed;
 if(busy[key]||key==='calendar'&&!url)return;
 busy[key]=true;const version=generation;
 try{
 if(sources.includes(key)){
 const result=await accountApi.load(key);if(version!==generation)return;
 delete issues[key];cache[key]=result;retry[key]=Date.now()+300000;
 }else if(key==='weather'){
  let q=new URLSearchParams({latitude:p.latitude,longitude:p.longitude,timezone:p.timezone,current:'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m,cloud_cover',daily:'sunrise,sunset,temperature_2m_max,temperature_2m_min,precipitation_probability_max',hourly:'cloud_cover,wind_speed_10m,weather_code,temperature_2m,precipitation_probability',forecast_days:2});
  let data=await (await remote('https://api.open-meteo.com/v1/forecast?'+q)).json();
  if(!data.current||!data.daily||!data.hourly)throw Error();
  if(p===cfg.place){weather={...data,at:Date.now()};fs.writeFileSync(".private/weather.json",JSON.stringify({place:p,weather}))}
 }else{let next=await getCalendar(url);if(url===cfg.feed)calendar=next}
 failed[key]=false;busy[key+"Retries"]=0
 }catch(error){if(version===generation){if(sources.includes(key))issues[key]=({invalid_grant:'Reauthorize Google access',invalid_client:'Check the Desktop client file',disabled:'Enable this API in Google Cloud',401:'Sign in again',403:'Check API access and granted permissions',429:'Rate limited · retrying'})[error.message]||'Temporarily unavailable · retrying';failed[key]=true;retry[key]=Date.now()+Math.min(1800000,60000*2**(busy[key+'Retries']||0));busy[key+'Retries']=Math.min(5,(busy[key+'Retries']||0)+1)}}finally{busy[key]=false;if(key==='weather'&&p!==cfg.place)refresh(key)}
}
try{const saved=JSON.parse(fs.readFileSync('.private/weather.json'));if(JSON.stringify(cfg.place)===JSON.stringify(saved.place))weather=saved.weather}catch{}
function poll(){
 if(allowed('mail')&&!accountApi.enabled('mail'))inbox.update();
 updateAir();
 for(const key of sources)if((allowed(key)||key==='mail'&&allowed('important'))&&accountApi.enabled(key)&&!(retry[key]>Date.now()))refresh(key);
 if(!(retry.weather>Date.now())&&(!weather||Date.now()-weather.at>=900000))refresh('weather');
 if(allowed('googleCalendar')&&!accountApi.enabled('googleCalendar')&&!(retry.calendar>Date.now())&&(!calendar||Date.now()-calendar.at>=300000))refresh('calendar')
}
poll();setInterval(poll,60000);
const assets={'/scene.js':['scene.js','text/javascript'],'/engine.js':['engine.js','text/javascript'],'/tools.js':['tools.js','text/javascript'],'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css']};
Object.assign(assets,{'/setup':['setup.html','text/html'],'/setup.js':['setup.js','text/javascript'],'/setup.css':['setup.css','text/css']});
http.createServer(async(req,res)=>{
 const host=req.headers.host,local=['127.0.0.1:'+port,'localhost:'+port].includes(host)&&req.socket.remoteAddress==='127.0.0.1';
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
 const send=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))};
 if(!local&&!ips.some(ip=>host===ip+':'+port))return send({},403);
 const path=req.url;
 if(local&&path.startsWith('/oauth?')){
 const wizard=accountApi.setupFlow(),previous=cfg.identity?.sub;
 try{await accountApi.callback(new URL(path,'http://127.0.0.1').searchParams);if(wizard==='identity'&&previous!==cfg.identity?.sub){cfg.sharing={tasks:!!cfg.localTasks?.length&&allowed('tasks'),googleCalendar:!!cfg.feed&&allowed('googleCalendar'),mail:false,important:false,photos:false};save()}
 if(previous!==cfg.identity?.sub||!accountApi.enabled('photos')){onboarding.clearPhotos();save()}
 clearGoogle();poll();res.writeHead(303,{Location:wizard==='select'?'/setup#finish':wizard?'/setup#access':'/#google-ok'});return res.end()}catch(error){
 oauthIssue=path.includes('error=access_denied')?'Access declined. Check the Google test user and approve the selected services.':({identity:'Use the same verified Google account for both steps.',invalid_client:'Choose a valid Desktop client file.',invalid_grant:'Sign-in expired. Start again.',permissions:'Google did not grant access to any selected service. Choose at least one.',refresh:'Google did not grant offline access. Reconnect with consent.'})[error.message]||'Sign-in expired or interrupted. Retry in the same desktop browser.';
 res.writeHead(303,{Location:wizard?'/setup#error':'/#google-error'});return res.end()}
 }
 if(Object.hasOwn(assets,path)){let [name,type]=assets[path];res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});return res.end(fs.readFileSync('public/'+name))}
 const device=cfg.devices.find(id=>(req.headers.cookie||'').split('; ').includes('luma='+id));
 try{
 if(path.startsWith('/slide/')&&(local||device))return onboarding.slide(path,res,send);
 if(req.method==='POST'){
 if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return send({},403);
 let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>4096)return send({},413)}
 const b=JSON.parse(raw);
 if(path.startsWith('/setup/')){
  await onboarding.route(path,b,local,res,send);
  if(path==='/setup/preferences'&&local){
    until=0;draft=null;generation++;
    for(const k of sources)if(!allowed(k)&&!(k==='mail'&&allowed('important'))){delete cache[k];delete failed[k];delete retry[k];delete issues[k]}
    poll()
   }
  return
 }
 if(path==='/pair'){
 attempts=attempts.filter(x=>x>Date.now()-60000);
 if(attempts.length>=8)return send({},429);
 attempts.push(Date.now());if(!pin||Date.now()>=validUntil||b.code!==pin)return send({},403);
 let id=crypto.randomBytes(32).toString('hex');cfg.devices.push(id);save();
 res.setHeader('Set-Cookie','luma='+id+'; Max-Age=31536000; HttpOnly; SameSite=Strict; Path=/');
 pin='';validUntil=0;return send({ok:true})
 }
 if(!local)return send({},403);
 if(path==='/inbox'){
 if(accountApi.enabled('mail'))return send({},409);
 return send({status:await inbox.update({user:b.user,pass:b.pass})})
 }
 if(path==='/inbox-off'){inbox.disconnect();return send({ok:true})}
 if(path==='/calendar-feed'){
 if(b.remove){delete cfg.feed;calendar=null}
 else{const next=await getCalendar(b.feed);cfg.feed=b.feed;calendar=next}
 failed.calendar=false;retry.calendar=0;save();return send({ok:true})
 }
 if(path==='/pairing'){
 pin=String(crypto.randomInt(100000,1000000));validUntil=Date.now()+600000;
 return send({pin,validUntil})
 }
 if(path==='/display'){
 if(typeof b.person!=='string'||!b.person.trim()||b.person.length>20||!['clock','mix','duet','hello','quotes'].includes(b.program)||![0,90,180,300,600].includes(b.seconds)||![0,60,120,300].includes(b.textSeconds)||!['calm','focus','curiosity'].includes(b.theme)||!['','night','away','focus','morningBrief','wind','guest','desk','art'].includes(b.view))return send({},400);
 if(['away','art','guest'].includes(b.view))until=0;cfg.display={started:Date.now(),person:b.person.trim(),program:b.program,seconds:b.seconds,textSeconds:b.textSeconds,theme:b.theme,view:b.view,includeQuotes:!!b.includeQuotes};save();return send(cfg.display)
 }
 if(path==='/presence'){until=b.show?Date.now()+600000:0;return send({ok:true})}
 if(path==='/authorize'){
  if(b.displayOnly||b.flow==='select'&&!cfg.identity)return send({},400);
  if(b.flow==='select'&&(b.mail&&!allowed('mail')&&!allowed('important')||b.googleCalendar&&!allowed('googleCalendar')||b.tasks&&!allowed('tasks')||b.photos&&!allowed('photos')))return send({},400);
  return send({url:accountApi.authorize(b)})
 }
 if(path==='/disconnect'){onboarding.clearPhotos();accountApi.disconnect();clearGoogle();poll();return send({ok:true})}
 if(path==='/propose')return send(propose(b));
 if(path==='/confirm'){await confirmDraft(b.id);return send({ok:true})}
 if(path==='/search'){
 const q=new URLSearchParams({name:String(b.city).trim(),count:7,language:'en'});
 const data=await (await remote('https://geocoding-api.open-meteo.com/v1/search?'+q)).json();
 return send((data.results||[]).filter(x=>x.timezone).map(({name,latitude,longitude,timezone,admin1,country})=>({name,latitude,longitude,timezone,admin1,country})))
 }
 if(path==='/save'){
 if(b.feed){const next=await getCalendar(b.feed);cfg.feed=b.feed;calendar=next;failed.calendar=false}
 else if(b.remove){delete cfg.feed;calendar=null;failed.calendar=false}
 if(b.place){new Intl.DateTimeFormat('en',{timeZone:b.place.timezone});cfg.place=b.place;weather=null;air=null;airNext=0;updateAir();refresh('weather')}
 cfg.travel=Math.min(240,Math.max(0,Number(b.travel)||0));cfg.vip=String(b.vip||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean);if(cache.mail)cache.mail.vip=[];cfg.hide=!!b.hide;if(b.revoke){onboarding.revoke();cfg.devices=[];until=0;pin='';validUntil=0}save();return send({ok:true})
 }
 }
 if(path==='/state'){
 if(!local&&!device)return send({pair:true});
 if(device)online.set(device,Date.now());
 return send(state(local))
 }
 send({},404)
 }catch{send({},400)}
}).listen(port,'0.0.0.0',()=>console.log('Luma: http://127.0.0.1:'+port))
