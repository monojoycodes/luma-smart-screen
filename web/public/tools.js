var idleTimer,panelTimer,draftId='',recognition;
function remember(){
 try{localStorage.setItem('savedWeather',JSON.stringify({place:data.place,weather:data.weather,failed:{},until:0}))}catch(e){}
}
function restore(){
 if(data)return;
 try{data=JSON.parse(localStorage.getItem('savedWeather'));if(data)zone=data.place.timezone}catch(e){}
}
function wake(){
 document.body.classList.remove('idle');clearTimeout(idleTimer);clearTimeout(panelTimer);
 idleTimer=setTimeout(function(){
 document.body.classList.add('idle');
 if(!mode&&document.activeElement.tagName==='BUTTON')document.activeElement.blur()
 },4500);
 panelTimer=setTimeout(function(){if(mode&&mode!=='pair'&&!(mode==='prefs'&&(pendingPair||document.getElementById('googleSetup').open)))closePanel()},120000)
}
['keydown','pointermove','mousemove','touchstart','click','wheel','input'].forEach(function(name){document.addEventListener(name,wake,true)});wake();
function presence(){
 put('reveal',data.until>lumaNow()?'Hide details now':'Show details for 10 min');
 put('privacy','Applies to all paired displays. Event names, task titles and VIP addresses stay hidden otherwise.')
}
function settingsForm(){
 explainMode();googleStatus();
 $('clientSetup').hidden=!!data.clientReady;
 $('advancedGoogle').open=false;
 put('singleStatus',data.clientReady?'Choose the services you want to share on Google’s consent screen.':'One-time setup required before you can sign in.');
 put('unified',data.google.length?'Reconnect Google account':'Sign in with Google');presence();$('travel').value=data.travel||0;$('vip').value=data.vip||'';
 $('disconnect').hidden=!data.google.length;
 put('connection',data.google.some(function(key){return data.failed[key]})?'Sync delayed. Check API access or reconnect if the problem persists.':data.google.length?'Connected · '+data.google.join(', '):'Optional · choose only the services you use.');
 ['tasks','mail','googleCalendar'].forEach(function(k){$(k).checked=data.google.includes(k)});
 $('due').value=iso(lumaNow());$('dueTime').value='';$('command').value='';clearDraft()
}

$('briefing').onclick=function(){openPanel('brief')};
$('reveal').onclick=function(){
 api('presence',{show:!(data.until>lumaNow())}).then(refresh).then(presence).catch(function(){put('message','Could not change privacy settings.')})
};
$('connect').onclick=async function(){
 try{
 var file=$('credentials').files[0],client=file?JSON.parse(await file.text()):null;
 if(!file&&!data.clientReady)return put('loginMessage','Google sign-in has not been configured on this host.');
 if(file&&!client.installed)return put('loginMessage','This is not a Desktop app credential. Choose Desktop app under Clients.');
 if(!$('tasks').checked&&!$('mail').checked&&!$('googleCalendar').checked)return put('loginMessage','Choose at least one service.');
 put('loginMessage','Opening Google sign-in…');
 var result=await api('authorize',{client:client,tasks:$('tasks').checked,mail:$('mail').checked,googleCalendar:$('googleCalendar').checked});
 location.assign(result.url)
 }catch(e){put('loginMessage',e instanceof SyntaxError?'This file is not valid JSON. Download it again from Clients.':'Could not start sign-in. Verify the Desktop app file and open Luma at http://127.0.0.1:4317 on the PC.')}
};
$('disconnect').onclick=function(){
 if(window.confirm('Disconnect Google services from Luma?'))api('disconnect',{}).then(refresh).then(settingsForm)
};
function clearDraft(){
 draftId='';$('confirm').hidden=$('cancel').hidden=true;put('preview','');
 if(recognition){recognition.abort();recognition=null}
}
function convertClock(s){
 var m=s.match(/^(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?$/i);
 if(!m||+m[1]>12||+m[1]<1||+m[2]>59)throw Error();
 return ('0'+(+m[1]%12+(m[3].toLowerCase()==='p'?12:0))).slice(-2)+':'+(m[2]||'00')
}
$('review').onclick=async function(){
 clearDraft();
 try{
 var text=$('command').value.trim(),move=text.match(/^move (?:my )?(.+?) to (.+)$/i);
 var b=move?{type:'move',from:convertClock(move[1]),to:convertClock(move[2])}:{type:'task',title:text.replace(/^add (?:a )?task[ :]+/i,''),day:$('due').value,time:$('dueTime').value};
 var proposal=await api('propose',b);
 if(mode!=='prefs')return;
 draftId=proposal.id;put('preview',proposal.preview);$('confirm').hidden=$('cancel').hidden=false
 }catch(e){put('preview','Check the date and command. Moves need visible details and one eligible, non-conflicting personal event today.')}
};
$('cancel').onclick=clearDraft;
['command','due','dueTime'].forEach(function(id){$(id).oninput=clearDraft});
$('confirm').onclick=async function(){
 var id=draftId;clearDraft();
 try{await api('confirm',{id:id});$('command').value='';put('preview','Saved.');refresh()}
 catch(e){put('preview','Could not verify the change. Check the source before trying again.')}
};
$('mic').onclick=function(){
 clearDraft();var Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech)return put('preview','Speech unavailable. Type the command above.');
 recognition=new Speech();recognition.lang='en-IN';
 recognition.onresult=function(e){$('command').value=e.results[0][0].transcript;put('preview','Check the command, then select Review action.')};
 recognition.onerror=function(e){if(e.error!=='aborted')put('preview','Speech unavailable. Type the command above.')};
 recognition.start();put('preview','Listening…')
};

var guideStep=0;
function stepTo(n){
 guideStep=Math.max(0,Math.min(4,n));
 Array.from(document.querySelectorAll('.guideStep')).forEach(function(el,i){el.hidden=i!==guideStep});
 put('stepLabel','STEP '+(guideStep+1)+' OF 5');
 $('stepBack').disabled=guideStep===0;
 $('stepNext').hidden=guideStep===4;
 try{localStorage.setItem('googleGuide',String(guideStep))}catch(e){}
 if($('googleSetup').open)$('walkthrough').scrollIntoView({block:'start'})
}
$('stepBack').onclick=function(){stepTo(guideStep-1)};
$('stepNext').onclick=function(){stepTo(guideStep+1)};
$('skipGuide').onclick=function(){stepTo(4)};
try{guideStep=Number(localStorage.getItem('googleGuide'))||0}catch(e){}
stepTo(guideStep);



function simpleStatus(){
 if(!data||!data.local)return;
 $('dropCal').hidden=!data.feedSet;
 $('saveCal').textContent=data.feedSet?'Replace calendar':'Connect calendar';
 $('dropInbox').hidden=!['connected','unavailable'].includes(data.inboxStatus);
 $('mailSetup').hidden=data.google.includes('mail')||!$('dropInbox').hidden;
 put('inboxStatus',data.google.includes('mail')?'Using Google sign-in.':data.inboxStatus==='connected'&&!data.mail?'Hidden in Setup & sharing':data.inboxStatus==='connected'?'Connected · '+data.mail.count+' unread · updates every five minutes':data.inboxStatus==='unavailable'?'Using last count. Retrying automatically.':data.inboxStatus==='denied'?'Connection expired. Create a new app password.':'Disconnected');
}
function showSimple(){
 if(!data||!data.local)return;
 if(mode!=='prefs')openPanel('prefs');
 $('simpleApps').hidden=false;simpleStatus();
 $('simpleApps').scrollIntoView({block:'start'});
}
$('appsShortcut').onclick=showSimple;
$('classicSetup').onclick=function(){goGoogle()};
$('goLocal').onclick=function(){$('commands').open=true;$('command').focus()};
$('countLogin').onsubmit=async function(e){
 e.preventDefault();
 var key=$('inboxKey').value.replace(/\s+/g,'');$('inboxKey').value='';
 if(!/^[a-z]{16}$/i.test(key))return put('inboxResult','Use the 16-letter password generated by Google for Luma TV.');
 $('useInbox').disabled=true;put('inboxResult','Checking Gmail…');
 try{
 var result=await api('inbox',{user:$('inboxUser').value.trim(),pass:key});
 put('inboxResult',({connected:'Connected for this session.',denied:'Gmail declined the connection. Check the account and its app password.',busy:'A connection is in progress.',format:'Check the address and app password.',unavailable:'Could not reach Gmail. Please try later.'})[result.status]||'Connection cancelled.');
 await refresh();
 }catch(e){put('inboxResult','Could not connect. Use the local PC setup page.')}
 finally{$('useInbox').disabled=false;key=''}
};
$('dropInbox').onclick=async function(){
 await api('inbox-off',{});$('inboxUser').value='';put('inboxResult','Disconnected. Revoke the Luma TV app password in your Google Account.');await refresh()
};
async function linkCalendar(remove){
 var feed=$('icalOnly').value.trim();$('icalOnly').value='';
 if(!remove&&!feed)return put('calResult','Paste the secret address from Google Calendar first.');
 put('calResult','Checking…');
 try{await api('calendar-feed',{remove:remove,feed:remove?'':feed});put('calResult',remove?'Disconnected.':'Connected. Luma checks every five minutes.');await refresh()}
 catch(e){put('calResult','Could not open the feed. Check the secret iCal link and your connection.')}
}
$('saveCal').onclick=function(){linkCalendar(false)};
$('dropCal').onclick=function(){if(confirm('Disconnect the read-only calendar from Luma?'))linkCalendar(true)};


$('googleSetup').insertBefore($('disconnect'),$('advancedGoogle'));
$('noCloud').onclick=showSimple;
$('showSetup').onclick=function(){$('advancedGoogle').open=true;stepTo(0)};
$('unified').onclick=async function(){
 const button=$('unified');button.disabled=true;
 try{
 const result=await api("authorize",{flow:"identity"});location.assign(result.url)
 }catch(e){put('singleStatus','Could not start Google sign-in. Check that the host has enabled Google sign-in.')}
 finally{button.disabled=false}
};
