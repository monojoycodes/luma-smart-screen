'use strict';
var offsetMs=0;function lumaNow(){return new Date().getTime()+offsetMs}
var $=function(id){return document.getElementById(id)},put=function(id,t){$(id).textContent=t};
var data,offline=false,zone='Asia/Kolkata',mode='',options=[],lastFocus,phase='Daylight',kind='clear',entries=[],hours=[],nextSun='',summary='',fmtCache={};
function format(ms,opts,lang){
 var key=zone+JSON.stringify(opts)+lang;
 if(!fmtCache[key])fmtCache[key]=new Intl.DateTimeFormat(lang||'en-GB',Object.assign({timeZone:zone},opts));
 return fmtCache[key].format(new Date(ms))
}
function iso(ms){return format(ms,{year:'numeric',month:'2-digit',day:'2-digit'},'sv-SE')}
function hm(ms){return format(ms,{hour:'2-digit',minute:'2-digit',hour12:false},'en-GB')}
function stamp(s){
 var h=+s.slice(0,2);return (h%12||12)+s.slice(2,5)+(h>=12?' PM':' AM')
}
function mins(s){return Number(s.slice(0,2))*60+Number(s.slice(3,5))}
function temp(n){return n==null?'—':Math.round(n)+'°'}
function description(n){
 return n==null?'Unavailable':n===0?'Clear skies':n===1?'Mostly clear':n===2?'Partly cloudy':n===3?'Overcast':n<=48?'Fog':n<=57?'Drizzle':n<=67?(n===61?'Light rain':'Rain'):n<=77?'Snow':n<=82?'Showers':n<=86?'Snow showers':'Thunderstorms'
}
function dayName(value,today){
 if(value===today)return 'Today';
 if(value===iso(lumaNow()+86400000))return 'Tomorrow';
 return new Date(value+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'})
}
function eventTime(e){
 var day=dayName(e.day||iso(e.start),iso(lumaNow()));
 return e.day?day+' · All day':e.start<=lumaNow()?'Now · Until '+stamp(hm(e.end)):day+' · '+stamp(hm(e.start))
}
function add(title,text){
 var box=document.createElement('div'),sub=document.createElement('small');box.className='entry';sub.textContent=title;
 box.appendChild(sub);box.appendChild(document.createTextNode(text));$('content').appendChild(box)
}
function details(){
 var w=data.weather;
 $('content').textContent='';
 if(mode==='weather'){
 if(!w)return add('Weather','Waiting for the next weather update.');
 var c=w.current,i=Math.max(0,w.daily.time.indexOf(iso(lumaNow())));
 add(data.place.name+' · '+description(c.weather_code),'Feels like '+temp(c.apparent_temperature)+'   ·   High '+temp(w.daily.temperature_2m_max[i])+'   ·   Low '+temp(w.daily.temperature_2m_min[i]));
 add(nextSun,c.relative_humidity_2m+'% humidity   ·   Wind '+Math.round(c.wind_speed_10m)+' km/h');
 if(data.air){var air=data.air.current;add('Regional estimate · CAMS via Open-Meteo'+(offline||lumaNow()-data.air.at>7200000?' · Last known':''),'US AQI '+Math.round(air.us_aqi)+'  ·  PM2.5 '+Math.round(air.pm2_5)+' µg/m³')}
 hours.forEach(function(x){add(x.at+'   ·   '+x.temp,x.sky+'   ·   '+(x.chance==null?'—':x.chance+'%')+' precipitation')})
 }else if(mode==='events'){

 brief.forEach(function(line){add('Briefing',line)})
 }else if(mode==='brief'){
 brief.forEach(function(line){add('Today',line)});
 }else if(mode==='status'){
 add('Display',phase+' · '+data.place.name+' · '+zone);
 add('Weather',w?'Updated '+stamp(hm(w.at))+' · Every 15 min':'Waiting for weather');
 add('Google Calendar',data.connected?data.failed.calendar?'Retrying':data.calendar?'Updated '+stamp(hm(data.calendar.at))+' · Every 5 min':'Syncing':'Disconnected');
 add('TV controls','Use the arrows to move, OK to select and Back to close.');
 add('Weather data','');var credit=document.createElement('a');credit.href='https://open-meteo.com/';credit.textContent='Weather data by Open-Meteo';credit.target='_blank';credit.rel='noreferrer';$('content').lastChild.appendChild(credit)
 }
}
function openPanel(type){
 if(!mode)lastFocus=document.activeElement;
 $('simpleApps').hidden=true;$('inboxKey').value=$('icalOnly').value='';mode=type;$('tvBack').hidden=!data||data.local||['remote','pair'].includes(type);$('modeMenu').hidden=true;$('quotesMenu').hidden=true;put('holdPC',paused?'Resume rotation':'Hold this screen');$('remoteMenu').hidden=true;$('panel').dataset.panel=type;
 $('panel').hidden=false;$('screen').inert=true;$('panel').scrollTop=0;
 put('message','');put('content','');
 put('heading',({brief:'Daily briefing',prefs:'Settings',events:'Your calendar',weather:'Local forecast',status:'Display status',pair:'Pair your TV'})[type]);
 $('prefs').hidden=type!=='prefs';$('pairForm').hidden=type!=='pair';$('close').hidden=type==='pair';
 $('displayConfig').hidden=type!=='prefs';$('tvManager').hidden=type!=='prefs';$('tools').hidden=type!=='prefs'&&type!=='status';$('view').value=override;$('reveal').hidden=$('privacy').hidden=$('commands').hidden=!data||!data.local;if(type==='prefs'){
 settingsForm();$('query').value=data.place.name;$('feed').value='';$('hide').checked=data.hide;
 $('remove').checked=$('revoke').checked=false;$('unlink').hidden=!data.connected;
 $('places').hidden=true;options=[];
 $('feed').placeholder=data.feedSet?'Connected · leave blank to keep':'Secret address in iCal format';
 showTVs()
 }else if(type!=='pair')details();
 if(type==='pair')$('pad').firstChild.focus();else $('close').focus()
}
function closePanel(){
 if(mode==='pair')return;
 $('inboxKey').value=$('icalOnly').value='';$('panel').hidden=true;$('screen').inert=false;mode='';$('feed').value='';
 if(lastFocus&&lastFocus.focus&&data&&data.local)lastFocus.focus();clearDraft()
}
function api(path,body){
 return fetch('/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'}).then(function(r){if(!r.ok)throw Error(r.status);return r.json()})
}
var latestRefresh=0;function refresh(){var sequence=++latestRefresh;
 return api('state').then(function(s){if(sequence!==latestRefresh)return;
 offline=false;
 if(s.setupRequired&&location.hash!=='#google'&&!window.registrationGuide||s.pair&&location.hash!=='#pin'){location.replace('/setup');return}
 if(location.hash==='#google')window.registrationGuide=true;
 if(s.pair){agendaOpen=false;agendaKey='';put('agendaEvents','');put('agendaTasks','');nextEvent=null;tasks=[];brief=[];cards=[];currentDetail='';put('contextLine','');put('subline','');$('code').value=mode==='pair'?$('code').value:'';try{localStorage.removeItem('savedWeather')}catch(e){}data=null;entries=[];$('screen').hidden=true;document.querySelectorAll('footer strong').forEach(function(el){el.textContent=''});if(mode!=='pair')openPanel('pair');return}
 if(mode==='pair'){mode='';closePanel();$('code').value=''}
 if(!data||!data.weather&&s.weather)greetKey='';if(!data||data.place.timezone!==s.place.timezone)greetKey='';data=s;document.body.classList.toggle('television',!s.local);zone=s.place.timezone;$('screen').hidden=false;
 if(s.serverNow)offsetMs=s.serverNow-(s.received||new Date().getTime());if(window.syncDisplays)syncDisplays(s);
 if(mode==='prefs'){showTVs();googleStatus();simpleStatus()}goShortcut();
 if(s.local&&location.hash==='#pair'&&window.beginPair){history.replaceState(null,'',location.pathname);openPanel('prefs');beginPair()}
 render();remember();if(!s.weather&&!s.failed.weather)setTimeout(refresh,2500)
 }).catch(function(){if(sequence===latestRefresh){offline=true;restore();if(mode!=='pair')$('screen').hidden=false;render()}})
}
$('find').onclick=function(){
 put('message','Finding cities…');
 api('search',{city:$('query').value}).then(function(list){
 options=list;$('places').textContent='';$('places').hidden=!list.length;
 list.forEach(function(p){$('places').add(new Option([p.name,p.admin1,p.country].filter(Boolean).join(', ')))});
 put('message',list.length?'Choose a match and save.':'No match. Try a nearby town.')
 }).catch(function(){put('message','Search failed. Try again.')})
};
$('query').oninput=function(){options=[];$('places').hidden=true};
$('prefs').onsubmit=function(e){
 e.preventDefault();
 if($('query').value!==data.place.name&&!options.length){$('find').click();return}
 put('message','Saving…');
 api('save',{travel:$('travel').value,vip:$('vip').value,place:options[$('places').selectedIndex],feed:$('feed').value.trim(),hide:$('hide').checked,remove:$('remove').checked,revoke:$('revoke').checked}).then(function(){closePanel();refresh()}).catch(function(){put('message','Could not save. Check your Google Calendar iCal address and connection.')})
};
$('pairForm').onsubmit=function(e){e.preventDefault();if($('code').value.length!==6){put('message','Enter all six digits.');return}
 api('pair',{code:$('code').value.trim()}).then(refresh).catch(function(e){$('code').value='';$('pad').firstChild.focus();put('message',e.message==='429'?'Wait one minute and retry.':'Check the code in Luma settings.')})};
$('close').onclick=closePanel;
$('settings').onclick=function(){if(data){if(data.local)openPanel('prefs');else tvMenu()}};
['events','outlook','status'].forEach(function(id,i){$(id).onclick=function(){if(cards[i])openPanel(cards[i].type)}});
$('weather').onclick=function(){if(data)openPanel('weather')};
$('expand').onclick=function(){
 if(document.fullscreenElement)document.exitFullscreen();
 else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(function(){put('stale','Use TV full screen')});
 else put('stale','Use TV full screen')
};
document.addEventListener('keydown',function(e){
 var key=e.key||'',active=document.activeElement;
 if(mode==='pair'&&key==='Enter'&&active===$('code')){e.preventDefault();$('pairForm').querySelector('button').click();return}
 if(!mode&&sceneMode!=='away'&&['ArrowRight','ArrowLeft',' '].includes(key)){
 e.preventDefault();if(key===' ')togglePlayback();else changePage(key==='ArrowRight'?1:-1);return
 }
 if(key==='Escape'||key==='GoBack'||e.keyCode===10009||key==='Backspace'&&active.tagName!=='INPUT'){if(mode){e.preventDefault();closePanel()}return}
 if(key==='Enter'&&active===document.body&&!mode){e.preventDefault();if(sceneMode==='away')$('settings').click();else openPanel(currentPage==='brief'?'brief':'weather');return}
 if(key.indexOf('Arrow')!==0||active.tagName==='SELECT'||active.tagName==='INPUT'&&/Left|Right/.test(key))return;
 e.preventDefault();
 var step=/Right|Down/.test(key)?1:-1;
 if(mode&&/weather|events|brief/.test(mode)&&/Up|Down/.test(key)){$('panel').scrollTop+=step*innerHeight*.32;return}
 var nodes=Array.from(document.querySelectorAll(mode?'aside button,aside input,aside select,aside summary':'main button')).filter(function(n){return n.offsetWidth});
 if(nodes.length)nodes[(nodes.indexOf(active)+step+nodes.length)%nodes.length].focus()
});
document.addEventListener('visibilitychange',function(){if(!document.hidden)refresh()});
