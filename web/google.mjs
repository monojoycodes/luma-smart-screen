import crypto from 'node:crypto';
const base='https://www.googleapis.com/auth/',redirect_uri='http://127.0.0.1:'+(Number(process.env.PORT)||4317)+'/oauth';
const services={tasks:'tasks',mail:'gmail.metadata',googleCalendar:'calendar.events.owned'};
const displayScopes={tasks:'tasks.readonly',mail:'gmail.metadata',googleCalendar:'calendar.events.readonly'};
const tasksUrl='https://tasks.googleapis.com/tasks/v1/lists/@default/tasks';
const calUrl='https://www.googleapis.com/calendar/v3/calendars/primary/events';
const inbox='https://gmail.googleapis.com/gmail/v1/users/me/';
async function json(url,init={}){
 const r=await fetch(url,{...init,redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!r.ok){
 const report=await r.json().catch(()=>({}));
 const reason=report.error;
 if(['invalid_grant','invalid_client'].includes(reason))throw Error(reason);
 if(reason?.details?.some?.(d=>d.reason==='SERVICE_DISABLED'))throw Error('disabled');
 throw Error(String(r.status))
 }
 return r.json()
}
export function account(cfg,save,localClient=null){
 let pending,token,renewal,version=0;
 const enabled=key=>cfg.google?.keys.includes(key);
 const writable=key=>enabled(key)&&key!=='mail'&&!cfg.google.readOnly;
 function authorize(b){
 const identity=b.flow==='identity',select=b.flow==='select';
 const readOnly=select||b.displayOnly===true;
 const scopes=readOnly?displayScopes:services;
 const keys=identity?[]:Object.keys(scopes).filter(k=>select?b[k]:readOnly||b[k]);
 if(select&&b.photos)keys.push('photos');
 const requested=keys.map(k=>base+(k==='photos'?'photospicker.mediaitems.readonly':scopes[k]));
 if(identity||select)requested.unshift('openid','email');
 const {client_id,client_secret}=b.client?.installed||cfg.identity||cfg.google||localClient||{};
 if(!requested.length||!client_id?.endsWith('.apps.googleusercontent.com')||!client_secret)throw Error();
 const state=crypto.randomBytes(24).toString('hex'),verifier=crypto.randomBytes(40).toString('base64url');
 pending={identity,select,state,verifier,client_id,client_secret,keys,readOnly,scopes,until:Date.now()+300000};
 return 'https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id,redirect_uri,state,response_type:'code',scope:requested.join(' '),prompt:identity?'select_account':'consent',access_type:identity?'online':'offline',...(select&&cfg.identity?{login_hint:cfg.identity.email}:{}),code_challenge_method:'S256',code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url')})
 }
 function exchange(params){
 return json('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams(params)})
 }
 async function callback(params){
 if(!pending||pending.until<Date.now()||pending.state!==params.get('state')||!params.get('code'))throw Error();
 const {identity,select,client_id,client_secret,keys,verifier,readOnly,scopes}=pending;pending=null;
 const r=await exchange({client_id,client_secret,code:params.get('code'),code_verifier:verifier,redirect_uri,grant_type:'authorization_code'});
 if(identity||select){
  const user=await json('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+r.access_token}});
  if(!user.sub||!user.email||!user.email_verified||select&&user.sub!==cfg.identity?.sub)throw Error('identity');
  if(identity){
   if(cfg.google&&cfg.identity?.sub!==user.sub)disconnect();
   cfg.identity={client_id,client_secret,email:user.email,sub:user.sub};save();return
  }
 }
 if(!r.refresh_token)throw Error('refresh');
 const accepted=new Set((r.scope||'').split(' '));
 const granted=keys.filter(k=>accepted.has(base+(k==='photos'?'photospicker.mediaitems.readonly':scopes[k])));
 if(!granted.length)throw Error('permissions');
 if(!select)delete cfg.identity;version++;cfg.google={client_id,client_secret,keys:granted,readOnly,declined:keys.filter(k=>!granted.includes(k)),refresh_token:r.refresh_token};token=null;renewal=null;save()
 }
 async function access(){
 if(token?.until>Date.now())return token.value;
 const {client_id,client_secret,refresh_token}=cfg.google,v=version;
 if(!renewal)renewal=exchange({client_id,client_secret,refresh_token,grant_type:'refresh_token'}).then(r=>{
 if(v!==version)throw Error();
 token={until:Date.now()+(r.expires_in-90)*1000,value:r.access_token};return token.value
 }).finally(()=>{renewal=null});
 return renewal
 }
 async function request(url,method='GET',payload,etag){
 const v=version,key=await access();
 try{
 const result=await json(url,{method,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json',...(etag?{'If-Match':etag}:{})},body:payload?JSON.stringify(payload):undefined});
 if(v!==version)throw Error();return result
 }catch(e){if(e.message==='401')token=null;throw e}
 }
 async function load(key){
 if(!enabled(key))throw Error();
 if(key==='tasks'){
 let items=[],pageToken='';
 do{
 const r=await request(tasksUrl+'?'+new URLSearchParams({showCompleted:false,showHidden:false,maxResults:100,fields:'nextPageToken,items(title,due)',pageToken}));
 items.push(...(r.items||[]).filter(t=>t.due).map(t=>({title:t.title,day:t.due.slice(0,10),deadline:/hackathon/i.test(t.title)})));pageToken=r.nextPageToken
 }while(pageToken&&items.length<500);
 return items
 }
 if(key==='googleCalendar'){
 const query=new URLSearchParams({singleEvents:true,orderBy:'startTime',timeMin:new Date().toISOString(),timeMax:new Date(Date.now()+8*86400000).toISOString(),maxResults:500,fields:'items(id,etag,visibility,summary,start,end,location,attendees,organizer,recurringEventId,eventType,hangoutLink)'});
 const r=await request(calUrl+'?'+query);
 return {at:Date.now(),items:(r.items||[]).map(e=>({
 id:e.id,etag:e.etag,title:e.visibility==='private'?'Busy':e.summary||'Event',
 day:e.start.date,until:e.end.date,start:Date.parse(e.start.dateTime||e.start.date),end:Date.parse(e.end.dateTime||e.end.date),
 physical:!!e.location&&!e.hangoutLink&&!/https?:|zoom|teams|online/i.test(e.location),
 movable:writable('googleCalendar')&&!!e.organizer?.self&&!e.recurringEventId&&!e.start.date&&!e.attendees?.length&&e.eventType==='default'&&e.visibility!=='private'
 }))}
 }
 if(key==='mail'){
 const label=await request(inbox+'labels/INBOX?fields=messagesUnread');
 const count=label.messagesUnread||0,vip=new Set();let important=0;
 if(count){
 const r=await request(inbox+'messages?labelIds=INBOX&labelIds=UNREAD&maxResults=10&fields=messages(id)');
 for(const m of r.messages||[]){
 const meta=await request(inbox+'messages/'+encodeURIComponent(m.id)+'?format=metadata&metadataHeaders=From&fields=labelIds,payload(headers)');
 if(meta.labelIds?.includes('IMPORTANT'))important++;
 const from=meta.payload?.headers?.find(x=>x.name.toLowerCase()==='from')?.value||'';
 const addr=(from.match(/<([^<>]+)>\s*$/)?.[1]||from).trim().toLowerCase();
 if((cfg.vip||[]).includes(addr))vip.add(addr)
 }
 }
 return {count,important,vip:[...vip]}
 }
 }
 async function apply(action){
 if(action.type==='task'&&writable('tasks'))return request(tasksUrl,'POST',{title:action.title,due:action.day+'T00:00:00Z'});
 if(action.type==='move'&&writable('googleCalendar'))return request(calUrl+'/'+encodeURIComponent(action.id),'PATCH',{start:{dateTime:new Date(action.start).toISOString()},end:{dateTime:new Date(action.end).toISOString()}},action.etag);
 throw Error()
 }
 function disconnect(){version++;pending=token=renewal=null;delete cfg.identity;delete cfg.google;save()}
 return {request,access,setupFlow:()=>pending?.select?'select':pending?.identity?'identity':'',authorize,callback,load,apply,disconnect,enabled,writable}
}
