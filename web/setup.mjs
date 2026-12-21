import fs from 'node:fs';
import crypto from 'node:crypto';
import QRCode from 'qrcode';

const folder='.private/slides';
const picker='https://photospicker.googleapis.com/v1/';
const cleanName=v=>typeof v==='string'?v.trim().replace(/\s+/g,' ').slice(0,20):'';
const secret=()=>crypto.randomBytes(24).toString('hex');
export function setup(cfg,save,google,ips,port){
 const pending=new Map();
 let starts=[],checks=[],session,revision=0;
 const fresh=!cfg.setup&&!cfg.display&&!cfg.devices.length&&!cfg.feed&&!cfg.google&&!cfg.localTasks?.length;
 const preferences=()=>cfg.sharing||{tasks:!!cfg.localTasks?.length||!!google.enabled('tasks'),googleCalendar:!!cfg.feed||!!google.enabled('googleCalendar'),mail:!!google.enabled('mail'),important:false,photos:false};
 const allowed=k=>!!preferences()[k];
 const photos=()=>allowed('photos')&&google.enabled('photos')?cfg.slides||[]:[];
 function clearPhotos(){
  revision++;session=null;cfg.slides=[];
  fs.rmSync(folder,{recursive:true,force:true});
 }
 function info(){
  return {configured:!!cfg.setup,name:cfg.display?.person||'',sharing:preferences(),email:cfg.identity?.email,photos:photos().length,
    setupRequired:fresh&&!cfg.setup,pairRequests:[...pending.values()].filter(p=>p.requested&&!p.ok&&p.until>Date.now()).map(p=>p.code)}
 }
 function saveChoices(b){
  const person=cleanName(b.name);if(!person)throw Error();
  const sharing={};
  for(const key of ['mail','important','photos','googleCalendar','tasks'])sharing[key]=b.sharing?.[key]===true;
  if(!sharing.photos)clearPhotos();
  cfg.sharing=sharing;
  cfg.display={program:'mix',seconds:180,textSeconds:60,view:'',theme:'calm',includeQuotes:true,...cfg.display,person,started:Date.now()};
  cfg.setup=true;save()
 }
 async function route(path,b,local,res,send){
  const now=Date.now();
  for(const [key,p] of pending)if(now>=p.until)pending.delete(key);
  if(path==='/setup/start'){
   starts=starts.filter(t=>t>now-60000);if(starts.length>=15)return send({},429);
   starts.push(now);
   const key=secret();let code;
   do{code=String(crypto.randomInt(100000,1000000))}while([...pending.values()].some(p=>p.code===code));
   pending.set(key,{code,name:cleanName(b.name),until:now+600000});
   const url='http://'+(ips[0]||'127.0.0.1')+':'+port+'/setup#link='+code;
   return send({key,code,qr:await QRCode.toDataURL(url,{width:320,margin:3})})
  }
  if(path==='/setup/wait'){
   const p=pending.get(b.key);if(!p)return send({expired:true});
   if(!p.ok)return send({waiting:true});
   pending.delete(b.key);
   const id=secret();cfg.devices.push(id);save();
   res.setHeader('Set-Cookie','luma='+id+'; Max-Age=31536000; HttpOnly; SameSite=Strict; Path=/');
   return send({paired:true})
  }
  if(path==='/setup/request'||path==='/setup/check'||path==='/setup/approve'){
   if(path!=='/setup/request'&&!local)return send({},403);
   checks=checks.filter(t=>t>now-60000);if(checks.length>=12)return send({},429);
   const p=[...pending.values()].find(p=>p.code===b.code&&!p.ok);
   if(!p){checks.push(now);return send({},404)}
   if(path==='/setup/request'){p.requested=true;return send({ok:true})}
   if(path==='/setup/approve'){if(!cfg.setup)return send({},409);p.ok=true}
   return send({name:p.name})
  }
  if(!local)return send({},403);
  if(path==='/setup/preferences'){saveChoices(b);return send({ok:true})}
  if(!allowed('photos')||!google.enabled('photos'))return send({},403);
  if(path==='/setup/pick'){
   const v=++revision;
   const r=await google.request(picker+'sessions','POST',{pickingConfig:{maxItemCount:'12'}});
   if(v!==revision||!r.id||!r.pickerUri?.startsWith('https://'))throw Error();
   session=r;
   return send({url:r.pickerUri+'/autoclose',wait:delay(r)})
  }
  if(path==='/setup/import'&&session){
   const v=revision,id=session.id;
   const r=await google.request(picker+'sessions/'+encodeURIComponent(id));
   if(!r.mediaItemsSet)return send({wait:delay(r)});
   const items=await google.request(picker+'mediaItems?'+new URLSearchParams({sessionId:id,pageSize:100}));
   const buffers=[];
   for(const item of (items.mediaItems||[]).slice(0,12)){
    if(v!==revision)throw Error();
    if(item.type!=='PHOTO')continue;
    const url=new URL(item.mediaFile.baseUrl);
    if(url.protocol!=='https:'||!url.hostname.endsWith('.googleusercontent.com'))continue;
    const response=await fetch(url.href+'=w1920-h1080',{redirect:'error',signal:AbortSignal.timeout(20000),headers:{Authorization:'Bearer '+await google.access()}});
    const mime=response.headers.get('content-type')?.split(';')[0];
    if(!response.ok||!['image/jpeg','image/webp','image/png'].includes(mime))continue;
    const bytes=Buffer.from(await response.arrayBuffer());
    if(bytes.length<8000000)buffers.push({bytes,mime})
   }
   if(v!==revision||!buffers.length)throw Error();
   clearPhotos();fs.mkdirSync(folder,{recursive:true,mode:0o700});
   cfg.slides=buffers.map(({bytes,mime})=>{
    const id=secret();fs.writeFileSync(folder+'/'+id,bytes,{mode:0o600});return {id,mime}
   });save();
   google.request(picker+'sessions/'+encodeURIComponent(id),'DELETE').catch(()=>{});
   return send({count:photos().length})
  }
  return send({},404)
 }
 function delay(r){return Math.max(3000,1000*parseFloat(r.pollingConfig?.pollInterval||'5s'))}
 function slide(path,res,send){
  const item=photos().find(x=>'/slide/'+x.id===path);
  if(!item||['guest','art','away'].includes(cfg.display?.view))return send({},404);
  const body=fs.readFileSync(folder+'/'+item.id);
  res.writeHead(200,{'Content-Type':item.mime,'X-Content-Type-Options':'nosniff'});res.end(body)
 }
 return {revoke:()=>pending.clear(),info,allowed,route,slide,clearPhotos,photos}
}
