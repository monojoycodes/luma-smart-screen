var sky={sun:.3,cover:.5,wind:5,rain:0,snow:0,storm:0},cards=[],brief=[],tasks=[],nextEvent,sceneMode,override='',greetKey='',used={},briefKey='';
function clamp(x){return Math.min(1,Math.max(0,x))}
function weatherKind(n){return n>=95?'storm':n>=85||n>=71&&n<80?'snow':n>=51?'rain':n>=45?'fog':n>=2?'cloud':'clear'}
function solar(now,min){
 var lat=(data?data.place.latitude:19.076)*Math.PI/180;
 var day=(Date.parse(iso(now))-Date.parse(iso(now).slice(0,4)+'-01-01'))/86400000;
 var tilt=.409*Math.sin(2*Math.PI*(day-80)/365);
 return Math.sin(lat)*Math.sin(tilt)+Math.cos(lat)*Math.cos(tilt)*Math.cos(Math.PI*(min-720)/720)
}
function forecast(w,now,date,clock){
 var d=w&&w.daily,c=w&&w.current,i=d?Math.max(0,d.time.indexOf(date)):0,min=mins(clock);
 var rise=d&&d.sunrise[i]?d.sunrise[i].slice(11):'06:00',set=d&&d.sunset[i]?d.sunset[i].slice(11):'18:00';
 phase=Math.abs(min-mins(rise))<45?'Dawn':Math.abs(min-mins(set))<50?'Dusk':min<mins(rise)||min>mins(set)?'Night':'Daylight';
 kind=weatherKind(c?c.weather_code:0);
 nextSun=min<mins(rise)?'Sunrise at '+stamp(rise):min<mins(set)?'Sunset at '+stamp(set):'Sunrise at '+stamp(d&&d.sunrise[i+1]?d.sunrise[i+1].slice(11):rise);
 hours=[];
 if(w){
 var a=w.hourly,j=a.time.findIndex(function(s){return s>date+'T'+clock});
 if(j>=0)for(var k=j;k<Math.min(j+12,a.time.length);k++){
 var at=a.time[k],lag=(Date.parse(at+'Z')-Date.parse(date+'T'+clock+'Z'))/60000;
 hours.push({at:stamp(at.slice(11)),lag:lag,chance:a.precipitation_probability[k],temp:temp(a.temperature_2m[k]),sky:description(a.weather_code[k]),kind:weatherKind(a.weather_code[k]),cloud:a.cloud_cover&&a.cloud_cover[k],wind:a.wind_speed_10m&&a.wind_speed_10m[k]})
 }
 }
 var coming=hours[0],ease=coming?clamp(1-coming.lag/45)*.85:0;
 function transition(n){return (kind===n?1:0)*(1-ease)+(coming&&coming.kind===n?ease:0)}
 var cloud=c&&c.cloud_cover!=null?c.cloud_cover:kind==='clear'?10:95;
 sky.sun=solar(now,min+720-(mins(rise)+mins(set))/2);
 sky.cover=clamp((cloud+(coming&&coming.cloud!=null?(coming.cloud-cloud)*ease:0))/100);
 sky.wind=(c?c.wind_speed_10m:5)*(1-ease)+(coming?coming.wind||0:0)*ease;
 sky.rain=transition('rain')+transition('storm');sky.snow=transition('snow');sky.storm=transition('storm');
 return i
}
function countdown(minutes){
 var m=Math.max(0,Math.ceil(minutes));
 return m<60?m+' min':m<1440?Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':''):Math.floor(m/1440)+'d '+Math.floor(m%1440/60)+'h'
}
function render(){
 var now=lumaNow(),date=iso(now),clock=hm(now),min=mins(clock),h=Math.floor(min/60);
 put('time',stamp(clock).split(' ')[0]);put('meridian',h>=12?'PM':'AM');
 put('date',format(now,{weekday:'long',day:'numeric',month:'long'}));
 if(!data){if(offline)put('stale','Offline');return;}
 var w=data.weather,c=w&&w.current,i=forecast(w,now,date,clock),stale=offline||data.failed.weather||!w||now-w.at>1800000;
 var privateView=data.until>now&&!offline&&!['away','guest','art'].includes(override);if(mode==='prefs')presence();
 if(!privateView){
 if(data.calendar)data.calendar.items.forEach(function(e){e.title='Event'});
 (data.tasks||[]).forEach(function(t){t.title='Task'});
 if(data.mail)data.mail.vip=[]
 }
 put('city',data.place.name);put('degrees',c?temp(c.temperature_2m):'—');
 put('conditions',c?description(c.weather_code):'');
 var delayed=Object.keys(data.failed).some(function(k){return data.failed[k]});
 put('stale',offline?'Offline · saved data':stale&&w?'Weather · last known':delayed?'Some data delayed':'');
 entries=data.calendar?data.calendar.items.filter(function(e){return e.day?e.until>date:Math.max(e.end,e.start+60000)>now}):[];
 if(override==='guest')entries=[];
 nextEvent=null;
 var candidates=[],lines=[];
 function card(type,score,label,text,expires){candidates.push({type:type,score:score,label:label,text:text,expires:expires||now+60000})}
 var wet=hours.slice(0,6).find(function(x){return x.chance>=55||['rain','storm'].includes(x.kind)});
 if(w&&stale)card('weather',20,'Last known','Feels like '+temp(c.apparent_temperature));
 if(w&&!stale){
 if(kind==='storm')card('weather',105,'Thunderstorms','Storms nearby');
 else if(wet)card('weather',wet.lag<=60?84:63,'Rain forecast',wet.at+(wet.chance==null?'':' · '+wet.chance+'%'),now+wet.lag*60000);
 else if(kind==='rain')card('weather',78,'Heading out','Take an umbrella');
 card('weather',48,'On the horizon',nextSun);
 card('weather',40,'Today','High '+temp(w.daily.temperature_2m_max[i])+'   Low '+temp(w.daily.temperature_2m_min[i]));
 if(hours.length)card('weather',34,'At '+hours[0].at,hours[0].temp+' · '+hours[0].sky);
 card('weather',30,'Outside',Math.round(c.wind_speed_10m)+' km/h wind');
 lines.push(description(c.weather_code)+' with a high of '+temp(w.daily.temperature_2m_max[i])+'. '+(wet?'Rain likely around '+wet.at+'.':nextSun+'.'))
 }
 tasks=override==='guest'?[]:(data.tasks||[]).filter(function(t){return t.day&&(!t.local||t.day>=date)}).sort(function(a,b){
 return (a.day+(a.time||'23:59')).localeCompare(b.day+(b.time||'23:59'))
 });
 if(!['guest','art','away'].includes(override)&&data.important){
 card('brief',86,'Important mail',data.important+' important unread');
 lines.push(data.important+' important in recent unread')
 }
 if(override!=='guest'&&data.mail&&data.mail.count){
 var mail=data.mail;card('brief',mail.vip.length?67:37,'Inbox',mail.vip.length?mail.vip.join(', '):mail.count+' unread');
 lines.push(mail.count+' unread'+(mail.vip.length?' · VIP: '+mail.vip.join(', '):'')+(mail.important?' · '+mail.important+' important in recent unread':''))
 }
 if(!lines.length)lines.push('Local time · '+data.place.name);
 var hash=JSON.stringify(lines);
 if(hash!==briefKey){brief=lines;briefKey=hash}
 candidates=candidates.filter(function(x){return x.expires>now}).sort(function(a,b){return b.score-a.score});
 var night=h>=22||h<6;
 sceneMode=override||(candidates.length&&candidates[0].score>=95?'alert':night?'night':h<12?'morning':h<17?'focus':'evening');
 var density={morningBrief:3,wind:1,desk:3,guest:1,art:0,away:0,night:1,focus:1,evening:2,morning:3,alert:2}[sceneMode];
 var urgent=candidates.filter(function(x){return x.score>=45}),quiet=candidates.filter(function(x){return x.score<45});
 cards=urgent.slice(0,density);
 if(quiet.length&&cards.length<density){var q=Math.floor(now/180000)%quiet.length;cards=cards.concat(quiet.slice(q).concat(quiet.slice(0,q)).slice(0,density-cards.length))}
 document.body.dataset.view=sceneMode;
 document.body.classList.toggle('dim',night||sceneMode==='night'||sceneMode==='away');
 var drift=Math.floor(now/180000);
 $('screen').style.transform='translate('+Math.round(6*Math.sin(drift*2))+'px,'+Math.round(5*Math.cos(drift*3))+'px)';
 ['events','outlook','status'].forEach(function(id,n){
 var b=$(id),x=cards[n];b.hidden=!x;
 b.querySelector('label').textContent=x?x.label:'';
 b.querySelector('strong').textContent=x?x.text:''
 });
 if(window.modeAppearance)modeAppearance();if(window.paintGreeting)paintGreeting();if(window.updateStory)updateStory();if(['weather','events','brief','status'].includes(mode))details()
}
