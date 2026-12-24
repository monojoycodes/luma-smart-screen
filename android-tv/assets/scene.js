'use strict';
var currentPage='home',seconds=180,elapsed=0,busyMoving=false,phraseIndex=0,phraseElapsed=0,paused=false;
var reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
try{var savedPace=localStorage.getItem('lumaPace');if(['0','90','180','300','600'].includes(savedPace))seconds=Number(savedPace)}catch(e){}
$('interval').value=String(seconds);
var person='Friend',program='mix',greetingIndex=0,helloElapsed=0,lastGreeting='',lastPeriod='',greetingTimer;
try{
 person=localStorage.getItem('lumaPerson')||person;
 var storedProgram=localStorage.getItem('lumaProgram');
 if(['mix','clock','hello','duet'].includes(storedProgram))program=storedProgram
}catch(e){}
$('person').value=person;$('program').value=program;
var quoteTheme='calm',quoteIndex=0,quoteOverride=false,textSeconds=60;
var sayings={
 calm:[
 ['Leave a little room','for the unexpected.'],
 ['The sky changes colour','without making a sound.'],
 ['Let the afternoon','take its time.'],
 ['A quiet minute','can be a whole garden.'],
 ['There’s still light','at the edge of the day.'],
 ['You can put tomorrow down','for a little while.']
 ],
 focus:[
 ['Choose one thing.','Give it your whole hour.'],
 ['A small beginning','still changes the page.'],
 ['Make the next step','small enough to take.'],
 ['Let the first draft','be a first draft.'],
 ['One careful hour','can change the week.'],
 ['Finish the thought','before opening another tab.']
 ],
 curiosity:[
 ['Follow the question','that keeps coming back.'],
 ['Look again.','The light has moved.'],
 ['Leave a margin','for the better idea.'],
 ['Try the idea','you nearly crossed out.'],
 ['The familiar gets interesting','when you slow down.'],
 ['Take the long way','through a good question.']
 ]
};
// All decks contain original copy or puzzle data. Save only item numbers and time buckets.
var spark=(function(){
 var storeKey='luma.variety.1',memory={};
 try{memory=JSON.parse(localStorage.getItem(storeKey))||{}}catch(e){}
 function save(){try{localStorage.setItem(storeKey,JSON.stringify(memory))}catch(e){}}
 function pick(key,items){
  var deck=memory[key];
  if(!deck||deck.size!==items.length)deck=memory[key]={size:items.length,left:[],last:-1};
  if(!deck.left.length){
   deck.left=items.map(function(_,i){return i});
   for(var i=items.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),v=deck.left[j];deck.left[j]=deck.left[i];deck.left[i]=v}
   if(items.length>1&&deck.left[0]===deck.last)deck.left.push(deck.left.shift())
  }
  deck.last=deck.left.shift();save();return items[deck.last]
 }
 function rows(lines){return lines.map(function(x){return x.split('|')})}
 sayings.calm=sayings.calm.concat(rows([
 'A cup goes cold.|A conversation gets good.','The long way home|has better windows.','An empty chair in the sun|is practically an invitation.','The rain stopped.|The leaves kept going.','Leave one evening|without a plan.','At the end of the street,|a whole sky.','Even the busiest station|has a last train.','The kettle can wait.|The rainbow won’t.','The minute before a song|belongs to the room.','Sit where the breeze|can find you.','Some days the good part|is the walk back.','Nobody schedules|the first firefly.','The balcony is small.|The view isn’t.','A shadow on the wall|is a sundial without numbers.','A mango tastes better|over the sink.','The dishes can soak.|Go see the moon.','Some evenings arrive|one window at a time.','There’s a quiet seat|somewhere in this hour.'
 ]));
 sayings.focus=sayings.focus.concat(rows([
 'The cursor is patient.|Write the awkward version.','One fewer tab.|One clearer thought.','Name the problem|in seven words.','Before the big plan,|a small experiment.','The second page|needs a first page.','A question in the margin|can save a chapter.','If the list feels endless,|give it an ending.','Test the smallest part|that could prove you wrong.','Draw it badly.|Then explain the drawing.','Let the easy win|pay for a hard start.','Put the phone down|for the length of one song.','The draft can be untidy.|The idea needs room.','Call one thing finished|while it’s still daylight.','Give the next ten minutes|a single job.','Try the pencil|before the spreadsheet.','A useful pause starts|with a saved file.','What would count as done|before your next cup of tea?','Leave a note|for tomorrow’s first minute.'
 ]));
 sayings.curiosity=sayings.curiosity.concat(rows([
 'Every shortcut hides|a street you’ve never seen.','What would a map|of your favourite sounds show?','The ceiling fan has seen|every version of this room.','A window at night|switches sides.','Turn the map upside down.|Notice what gets bigger.','There’s a first time|for the second opinion.','Give an ordinary object|a wildly wrong job title.','Who named the street|you know by heart?','A tiny typo can invent|an excellent planet.','Ask someone about|their oldest bookmark.','Somebody once had to|invent the umbrella handle.','Every recipe contains|a small family argument.','Imagine the room|from a sparrow’s height.','Which colour needs|a better name?','The most interesting door|is often marked Staff Only.','A train window turns|a field into a film.','How many hands made|the chair you’re sitting on?','The back of a photograph|sometimes tells the story.'
 ]));
 var prompts=rows([
 'Quick question|Which snack is impossible to eat quietly?','Hear me out|Your fridge gets one line of dialogue. What does it say?','A tiny mystery|What disappeared from your house and was never found?','Roll credits|Who’s playing you in the film of today?','Name that tune|What song would give your walk to the kitchen more drama?','A local legend|Which street food deserves its own public holiday?','Plot twist|Your last photo is the cover of your autobiography. Title?','A small rebellion|What breakfast food makes an excellent dinner?','Sound check|What’s the furthest sound you can hear from here?','Choose wisely|You get one unlimited refill for life. What’s in the glass?','Be honest|Which app would be the most annoying flatmate?','Look around|Which thing in this room would survive a hundred years?','Time travel|Which smell takes you straight back to primary school?','No wrong answers|What is the correct number of biscuits for one cup of chai?','One for the group|Who here would be the worst person to share a secret with?','Casting call|Which animal would make a surprisingly competent mayor?','Small victories|What used to feel difficult that you barely think about now?','Try this|Name three things that are better on the second day.','Three words|How would you explain a traffic jam to someone from the Moon?','A quick vote|Does the corner piece of a brownie win or lose?','Imagine this|You can borrow one skill from a friend. Whose do you pick?','Take your pick|An extra hour today, or one hour back from last year?','You’re the DJ|Which song gets the whole room singing by the second line?','A little nostalgia|Which game did you play until someone called you in for dinner?','House rules|What’s the most ridiculous rule you’d introduce as landlord?','Dinner plans|One fictional place can deliver food here. Where are you ordering from?','A tiny challenge|Find something in the room that has travelled further than you.','Good question|What’s something you could give a ten-minute talk about right now?','Quick sketch|Could you draw your childhood bedroom from memory?','Pick a side|A window seat on a train or the front seat on a bus?','An odd thought|Which household appliance would win a talent show?','Just curious|If your week were a cricket match, what would the commentator say?','Picture this|What would you put on a postcard from your neighbourhood?','Time capsule|Which ordinary thing from today will look bizarre in thirty years?','A free ticket|Where would you go if the journey took just ten seconds?','Two minutes|Could you list ten things that make a better sound in the rain?','Remember when|What was the first thing you saved up to buy?','One little upgrade|What would make this room ten percent more fun?','For the record|What’s a very small hill you’re willing to die on?','Your turn|Give today a completely unnecessary sequel title.'
 ]);
 var scenes=['a monsoon train ride','a rooftop cricket match','a power cut at midnight','your first day of school','a wedding with no music','a road trip with no map','a Sunday market','a town with only one street','a summer without fans','the world’s last video store','the busiest tea stall in town','an airport at 3 AM','a neighbourhood full of cats','a café with no clocks','a city built on boats','a library after closing'];
 var sparks=[];
 scenes.forEach(function(scene,i){
  sparks.push(['Soundtrack time','What song belongs in a film about '+scene+'?']);
  sparks.push(['One shot','You have one photo to capture '+scene+'. What’s in the frame?']);
  sparks.push(['Story starter','Give me the first line of a mystery set in '+scene+'.']);
  sparks.push(['A postcard','Describe '+scene+' in exactly five words.']);
 });
 var pairs=rows([
 'What gets shorter the longer it works?|A pencil. A candle works too.','What has keys, space and an escape, but no door?|A keyboard.','I travel around the world while staying in a corner. What am I?|A stamp on an envelope.','Which five-letter word gets shorter when you add two letters?|Short + er.','What can you hold with your right hand but never with your left?|Your left elbow.','Two fathers and two sons share three tickets. Everyone gets one. How?|A grandfather, his son and his grandson.','I fill the room without taking up floor space. What am I?|Light. Sound works too.','What goes up a chimney down, but won’t go down a chimney up?|An umbrella.','I’m in a minute once, a moment twice and a day never. What am I?|The letter M.','The more you take away from me, the bigger I get. What am I?|A hole.','What gets wetter as it dries?|A towel.','What starts with E, ends with E and usually has one letter inside?|An envelope.','What can be cracked, told and played?|A joke.','What disappears the moment you say its name aloud?|Silence.','I have a ring and no fingers. I wake you up. What am I?|An alarm clock.','You pass the runner in second place. What place are you in?|Second. You took their spot.','I have cities without people and rivers without water. What am I?|A map.','What has thirteen hearts and no lungs?|A suit of hearts in a deck of cards.','What word sounds the same after you remove its last four letters?|Queue. Just Q is enough.','What belongs to you but is usually spoken by other people?|Your name.'
 ]);
 var words=rows(['SILENT|LISTEN|Pay attention','EARTH|HEART|It beats','NIGHT|THING|An object','DUSTY|STUDY|A room for reading','ELBOW|BELOW|Underneath','ANGEL|ANGLE|Measured in degrees','LEMON|MELON|A bigger fruit','BRAG|GRAB|Take quickly','INCH|CHIN|Below your mouth','SCARE|ACRES|A measure of land','PEACH|CHEAP|A bargain','RACES|CARES|Looks after','SAVE|VASE|Holds flowers','CIDER|CRIED|Shed tears','STRESSED|DESSERTS|Save room for these','TEACH|CHEAT|Break the rules','REACT|CRATE|A packing box','NAMES|MEANS|Signifies','BELOW|ELBOW|A joint','GLEAN|ANGEL|A heavenly visitor','CLOUD|COULD|Past tense of can','COAST|TACOS|A folded feast','RESCUE|SECURE|Make safe','SPARE|PEARS|Orchard fruit','NOTES|STONE|A small rock','SHEET|THESE|The opposite of those','SALT|LAST|At the end','RAT|ART|A gallery might hold it','POST|STOP|A red light says it','PALE|LEAP|Jump','TEAM|MEAT|A butcher sells it','EAST|SEAT|Sit here']);
 var dilemmas=rows([
 'Pause time for ten minutes a day|or rewind one minute, once a day?','Free train travel forever|or a free flight every year?','Speak every language|or understand every animal?','A kitchen that cleans itself|or laundry that folds itself?','A home above a bakery|or a bookshop by the sea?','Only crunchy food for a week|or only food you can eat with a spoon?','Know how every film ends|or forget your favourite film and watch it anew?','A tiny elephant as a pet|or a cat the size of a car?','An extra Sunday each month|or a shorter Monday every week?','Win every argument|or always know when to walk away?','One perfect photograph a day|or a replay of any five minutes?','Always find a parking spot|or always pick the fastest queue?','A secret garden on the roof|or a cinema in the basement?','A week without headphones|or a week without a pillow?','The perfect comeback on time|or the perfect gift every time?','Your own theme song on entry|or a laugh track when you tell a joke?','Walk through any locked door|or skip any queue with a smile?','Breakfast in the mountains|or dinner by the sea?','Read your pet’s thoughts|or let your pet read yours?','A year of free mangoes|or a lifetime of perfect chai?'
 ]);
 var roles=['a retired magician','a sleepy astronaut','a detective who hates clues','a fiercely competitive grandmother','a talking pigeon','a wedding photographer','a very polite ghost','a time-travelling chef','a nervous superhero','a runaway chess champion','a radio host who lost their voice','a courier from the future'];
 var missions=['has to steal back the moon','must win a dance contest','finds tomorrow’s newspaper','accidentally buys a railway station','gets trapped in a family group chat','opens a café on Mars','wakes up in a different decade','is elected mayor by mistake','finds a door at the back of a fridge','has to save the last mango on Earth','discovers a city under the sofa','invents a machine that translates dreams'];
 var plots=[],numbers=[];
 roles.forEach(function(r,i){missions.forEach(function(m,j){plots.push([r,m]);numbers.push([i+2,j+2])})});
 var live=null,revealed=false,quote=null,history=[],cursor=-1,lastToken='',held=null,cycle=0;
 function fresh(){
  var k=pick('genres',['word','vote','puzzle','film','math']),v;
  if(k==='word'){v=pick('words',words);return ['Letter shuffle',v[0],v[2],v[1]]}
  if(k==='vote'){v=pick('votes',dilemmas);return ['Pick a side',v[0],v[1]]}
  if(k==='puzzle'){v=pick('riddles',pairs);return ['Riddle me this',v[0],'',v[1]]}
  if(k==='film'){v=pick('plots',plots);return ['Pitch a movie',v[0][0].toUpperCase()+v[0].slice(1)+' '+v[1]+'.','What’s the title?']}
  v=pick('numbers',numbers);
  var a=v[0],b=v[1],x=a*2+b;
  if((a+b)%2)return ['Quick maths','I double a number and add '+b+'. I get '+x+'.','What was my number?',a+'   ·   ('+x+' − '+b+') ÷ 2'];
  return ['At the café',a+' cups of chai cost ₹'+(a*(b+8))+'.','What would '+(a+1)+' cups cost at the same price?','₹'+((a+1)*(b+8))+'   ·   ₹'+(b+8)+' per cup']
 }
 function greeting(lines){
  var token=iso(lumaNow())+'|'+lastPeriod+'|'+greetingIndex+'|'+currentPage;
  if(currentPage!=='hello'&&currentPage!=='home')return lines[0];
  if(held&&token===lastToken){
   var same=lines.find(function(x){return x.lead===held.lead});
   if(!held.context||same)return same&&held.context?same:held;
  }
  lastToken=token;
  var now=lumaNow(),seen=memory.context||(memory.context={});
  var freshLines=lines.filter(function(x){var key=x.lead.replace(/^Around .+$/, 'Around');return !seen[key]||now-seen[key]>5400000});
  var chosen=freshLines.find(function(x){return x.priority});
  if(!chosen&&(!held||cycle%3===0))chosen=freshLines[0];
  if(chosen){seen[chosen.lead.replace(/^Around .+$/, 'Around')]=now;save();held={lead:chosen.lead,detail:chosen.detail,context:true}}
  else{var row=(memory.turn=(memory.turn||0)+1)%3===0?pick('scenes',sparks):pick('prompts',prompts);held={lead:row[0],detail:row[1]}}
  cycle++;return held
 }
 function nextLine(delta){
  if(delta<0&&cursor>0)cursor--;
  else if(delta>0&&cursor<history.length-1)cursor++;
  else if(delta>0||cursor<0){history.push(pick('quotes-'+quoteTheme,sayings[quoteTheme]));if(history.length>100)history.shift();cursor=history.length-1}
  quote=history[cursor]
 }
 function show(){
  if(!live){live=fresh();revealed=false}
  var answer=live[3];
  var auto=seconds&&textSeconds&&screens().length>1&&!paused&&sceneMode!=='alert';
  if(answer&&auto&&elapsed>=Math.min(45,seconds*.5))revealed=true;
  setLine('kicker',live[0]);setLine('headline',live[1]);setLine('caption',revealed?answer:live[2]);
  setLine('forecast',location.hostname==='luma.local'?(answer&&!revealed&&auto?'Answer in a moment':''):answer&&!revealed?(auto?'OK or click to reveal   ·   Answer in a moment':'OK or click to reveal'):'');
  document.body.classList.toggle('answered',revealed);
  document.body.dataset.game=live[0];
 }
 function reveal(){
  if(currentPage!=='play'||mode||busyMoving||!live||!live[3]||revealed)return false;
  revealed=true;show();return true
 }
 var bannerUntil=0,bannerKey='';
 function banner(note){
  if(!note||note.score!==84)return note;
  var now=lumaNow(),key=iso(now)+' '+note.text.split(' · ')[0];
  if(memory.rain!==key||now-memory.rainAt>=1800000){
   memory.rain=key;memory.rainAt=now;bannerUntil=now+40000;bannerKey=key;save()
  }
  return key===bannerKey&&now<bannerUntil?note:null
 }
 return {banner:banner,greeting:greeting,show:show,reveal:reveal,leave:function(){live=null;document.body.classList.remove('answered')},
  resetQuotes:function(){quote=null;cursor=-1;history=[]},
  line:function(delta){if(!quote||delta)nextLine(delta||1);return quote},
  enabled:function(){return memory.play!==false},
  toggle:function(){memory.play=!this.enabled();save()}
 }
})();

function quotePanel(){
 labelPlay();
 openPanel('quotes');put('heading','Quotes');$('quotesMenu').hidden=false;
 $('quotesMenu').querySelector('[data-theme="'+quoteTheme+'"]').focus()
}
function showQuote(){
 var row=spark.line(0);
 setLine('quoteTop',row[0]);setLine('quoteBottom',row[1])
}
function nextQuote(delta){
 if(busyMoving)return;
 phraseElapsed=0;var el=$('quotation');el.classList.add('fading');
 setTimeout(function(){
 spark.line(delta);
 showQuote();el.classList.remove('fading')
 },reduceMotion?0:650)
}
function chooseQuotes(theme){
 closePanel();agendaOpen=false;quoteOverride=!!theme;
 if(theme){if(['away','art'].includes(override))override='';quoteTheme=theme;spark.resetQuotes();showQuote()}
 else {quoteTheme=data.display&&data.display.theme||'calm';spark.resetQuotes()}
 lastGreeting='';elapsed=helloElapsed=phraseElapsed=0;
 currentPage=screens()[0];document.body.dataset.page=currentPage;
 render()
}
Array.from($('quotesMenu').querySelectorAll('button')).forEach(function(btn){btn.onclick=function(){chooseQuotes(btn.dataset.theme)}});
$('quotesTV').onclick=quotePanel;
$('quotesPC').onclick=quotePanel;
$('holdPC').onclick=function(){togglePlayback();closePanel()};


var playToggle=document.createElement('button'),playNow=document.createElement('button');
playToggle.className=playNow.className='playControl';
function labelPlay(){
 playToggle.textContent='Play in full rotation  ·  '+(spark.enabled()?'On':'Off');
 playNow.hidden=program!=='mix'||!!override||!spark.enabled()||quoteOverride;
 playNow.textContent='Play a round now';
}
$('quotesMenu').appendChild(playNow);$('quotesMenu').appendChild(playToggle);
playToggle.onclick=function(){spark.toggle();labelPlay();render()};
playNow.onclick=function(){closePanel();agendaOpen=false;if(currentPage==='play'){spark.leave();elapsed=0;spark.show()}else changePage(1,'play')};
$('screen').addEventListener('click',function(e){
 if(!e.target.closest('button,a,input,select')&&spark.reveal()){e.stopImmediatePropagation();e.preventDefault()}
},true);

const modes=[
 ['','Automatic','Follow local time and upcoming plans.'],
 ['morningBrief','Morning briefing','Start with a greeting, then weather and the day ahead.'],
 ['focus','Focus','Quiet clock with a 25-minute focus timer.'],
 ['desk','Desk','Keep the clock, weather and next item visible.'],
 ['guest','Guests','Show weather, scenery and quotes. Hide names and personal items.'],
 ['wind','Wind down','Alternate the horizon and quiet quotes at a slower pace.'],
 ['art','Art gallery','Full-screen artwork without text. Use left or right to change the scene.'],
 ['away','Away','Only the clock, with a dim background.'],
 ['night','Night','A warm, low-light clock with the next sunrise.']
];
var localMode=false,focusStart=0;
function explainMode(){
 var choice=modes.find(function(m){return m[0]===$('view').value});
 put('modeHint',choice?choice[2]:'');
}
$('view').onchange=explainMode;
modes.forEach(function(m){
 $('view').add(new Option(m[1],m[0]));
 var btn=document.createElement('button');btn.textContent=m[1];btn.dataset.choice=m[0];
 btn.onclick=function(){
 agendaOpen=false;localMode=true;override=m[0];quoteOverride=false;focusStart=lumaNow();paused=false;
 sceneMode=override||'auto';elapsed=helloElapsed=phraseElapsed=0;
 currentPage=screens()[0];document.body.dataset.page=currentPage;closePanel();render()
 };
 $('modeMenu').appendChild(btn)
});
$('modesTV').onclick=function(){
 openPanel('modes');put('heading','Display modes');$('modeMenu').hidden=false;
 var buttons=Array.from($('modeMenu').children);
 (buttons.find(function(x){return x.dataset.choice===override})||buttons[0]).focus()
};
function modeAppearance(){
 document.body.dataset.preset=override||'auto';
 if(override==='focus'){
 var remaining=Math.ceil((focusStart+1500000-lumaNow())/60000);
 put('modeLine',remaining>0?'Focus   ·   '+remaining+' min left':'Session complete   ·   Take a break')
 }else if(override==='night')put('modeLine',nextSun||'');
 else put('modeLine','')
}
function googleStatus(){
 if(!data||!data.local)return;
 put('setupLink',data.pairRequests&&data.pairRequests.length?'Review TV pairing request ↗':'Setup & sharing ↗');var labels={mail:'Gmail',tasks:'Google Tasks',googleCalendar:'Calendar'};
 var box=$('serviceStatus');box.textContent='';
 Object.keys(labels).forEach(function(k){
 var row=document.createElement('div'),enabled=data.google.includes(k),ic=k==='googleCalendar'&&data.feedSet;
 var status=enabled?data.issues&&data.issues[k]?data.issues[k]:data.failed[k]?'Sync delayed':data.loaded&&data.loaded[k]?'Connected':'Syncing…':ic?data.failed.calendar?'Check iCal link':'Read only · iCal':'Not connected';
 if(k==='mail'&&data.inboxStatus==='connected')status='Connected · unread count only';if(enabled&&data.sharing&&!data.sharing[k]&&!(k==='mail'&&data.sharing.important))status='Hidden in Setup & sharing';if(!enabled&&data.declined&&data.declined.includes(k)&&status==='Not connected')status='Not granted · reconnect to add';row.textContent=labels[k]+'  ·  '+status;box.appendChild(row)
 })
}
function goGoogle(){
 if(!data||!data.local)return;
 if(mode!=='prefs')openPanel('prefs');
 $('googleSetup').open=true;googleStatus();
 $('googleSetup').scrollIntoView({block:'start'})
}
$('googleShortcut').onclick=function(){location.assign('/setup#connect')};
$('readOnly').onclick=function(){
 $('feed').focus();$('feed').scrollIntoView({block:'center'})
};
function goShortcut(){
 if(!data||!data.local)return;
 var hash=location.hash;
 if(!['#agenda','#apps','#google','#modes','#google-ok','#google-error'].includes(hash))return;
 history.replaceState(null,'',location.pathname);openPanel('prefs');
 if(hash==='#agenda'){if(agendaAllowed())openAgenda();else put('heading','Private mode · switch to Automatic');return}
 if(hash==='#apps'){showSimple();return}
 if(hash==='#modes'){$('view').focus();$('view').scrollIntoView({block:'center'});return}
 goGoogle();
 if(hash==='#google-error')put('connection',data.oauthIssue||'Google did not complete sign-in. Try again.');
 if(hash==='#google-ok')put('connection',data.declined&&data.declined.length?'Connected the services you approved. Reconnect to add more.':'Sign-in complete. Syncing your services.')
}

var displaySignature='',pendingPair=false;
function syncDisplays(s){
 var d=s.display;if(d&&!d.theme)d=Object.assign({},d,{theme:'calm',seconds:180,textSeconds:60});
 if(!d&&!s.local)d={person:'Friend',program:'mix',seconds:180,view:'',theme:'calm',textSeconds:60};
 if(!d||JSON.stringify(d)===displaySignature)return;
 displaySignature=JSON.stringify(d);
 agendaOpen=false;quoteOverride=false;quoteTheme=d.theme;textSeconds=d.textSeconds;spark.resetQuotes();
 $('theme').value=d.theme;$('textPace').value=d.textSeconds;$('includeQuotes').checked=d.includeQuotes!==false;
 person=d.person;program=d.program;seconds=d.seconds;override=d.view;sceneMode=override||'auto';focusStart=d.started||lumaNow();localMode=false;explainMode();
 $('person').value=person;$('program').value=program;$('interval').value=seconds;$('view').value=override;
 paused=false;lastGreeting='';elapsed=helloElapsed=phraseElapsed=0;greetingIndex=0;
 var age=d.started?Math.max(0,(lumaNow()-d.started)/1000):0;
 var lineup=screens();
 if(d.view!=='away'&&seconds&&lineup.length>1){
 elapsed=age%seconds;currentPage=lineup[Math.floor(age/seconds)%lineup.length];document.body.dataset.page=currentPage;
 }else{currentPage=lineup[0];document.body.dataset.page=currentPage}
 if(textSeconds){helloElapsed=phraseElapsed=(lineup.length>1&&seconds?elapsed:age)%textSeconds;greetingIndex=Math.floor(age/textSeconds)}

 if(!busyMoving&&(!screens().includes(currentPage)||override==='away')){currentPage=override==='away'?'home':screens()[0];document.body.dataset.page=currentPage}
}
$('push').onclick=async function(){
 var d={person:$('person').value.trim().replace(/\s+/g,' ')||'Friend',program:$('program').value,seconds:Number($('interval').value),textSeconds:Number($('textPace').value),theme:$('theme').value,includeQuotes:$('includeQuotes').checked,view:$('view').value};
 try{
 $('push').disabled=true;
 var result=await api('display',d);
 displaySignature='';syncDisplays({display:result});render();
 put('syncInfo','Saved. Paired TVs update within five seconds.');
 await refresh()
 }catch(e){put('syncInfo','Could not save. Check your connection.')}
 finally{$('push').disabled=false}
};
function showTVs(){
 if(!data||!data.local)return;
 put('tvCount',data.paired+' paired · '+data.online+' online');
 put('tvAddress',data.ips.length?'http://'+data.ips[0]+':4317':'Connect this PC to Wi-Fi');
 var valid=data.pin&&data.validUntil>lumaNow();
 $('instructions').hidden=!valid;
 put('pinDigits',valid?data.pin:'');
 put('pairTV',valid?'New code':'Pair TV');
 if(valid){
 pendingPair=true;
 put('expires','Expires in '+Math.ceil((data.validUntil-lumaNow())/60000)+' min. Keep this code private.')
 }else if(pendingPair){
 pendingPair=false;put('syncInfo',data.validUntil?'Code expired. Select Pair TV to try again.':'TV paired. Choose your settings and apply them below.')
 }
}
async function beginPair(){
 if(!data||!data.local)return;
 try{
 $('pairTV').disabled=true;put('message','');
 var result=await api('pairing',{});data.pin=result.pin;data.validUntil=result.validUntil;showTVs();$('panel').scrollTop=0
 }catch(e){put('message','Unable to create a code. Please retry.')}
 finally{$('pairTV').disabled=false}
}
$('pairTV').onclick=beginPair;

var agendaOpen=false,agendaKey='',offsets=[0,0],lastAgendaTurn=0;
function agendaAllowed(){return !['away','guest','art'].includes(override)}
function openAgenda(){
 if(!data||!agendaAllowed())return;
 if(mode)closePanel();
 agendaOpen=true;currentPage='agenda';document.body.dataset.page='agenda';
 offsets=[0,0];elapsed=phraseElapsed=0;lastAgendaTurn=lumaNow();render()
}
function exitAgenda(){
 agendaOpen=false;currentPage=screens()[0];document.body.dataset.page=currentPage;
 elapsed=phraseElapsed=helloElapsed=0;render()
}
function listTime(x,today){
 if(!x.day)return eventTime(x);
 return dayName(x.day<today?today:x.day,today)+' · All day'
}
function agendaRows(){
 var now=lumaNow(),today=iso(now),clock=hm(now);
 var visible=data.until>now&&!offline&&agendaAllowed();
 var events=entries.map(function(e){
 var overlap=!e.day&&entries.some(function(y){return y!==e&&!y.day&&y.start<e.end&&y.end>e.start});
 var label=listTime(e,today);
 if(!e.day&&e.start>now&&e.start-now<=3600000)label+=' · In '+countdown((e.start-now)/60000);
 if(overlap)label+=' · Overlap';
 return [label,visible&&!data.hide?e.title:'Busy']
 });
 var todo=tasks.map(function(t){
 var label=t.day<today?'Overdue · '+dayName(t.day,today):dayName(t.day,today);
 if(t.time)label+=' · '+stamp(t.time);
 if(t.day===today&&t.time&&t.time<clock)label+=' · Past due';
 return [label,visible?t.title:'Private task']
 });
 return [events,todo]
}
function renderAgenda(){
 if(currentPage!=='agenda'||!agendaAllowed()){
  if(agendaKey){$('agendaEvents').textContent='';$('agendaTasks').textContent='';agendaKey=''}
  return
 }
 var lists=agendaRows(),now=lumaNow();
 if(!lastAgendaTurn)lastAgendaTurn=now;
 if(!paused&&!mode&&textSeconds&&now-lastAgendaTurn>=Math.max(60,textSeconds)*1000){
 lists.forEach(function(rows,k){offsets[k]=(offsets[k]+1)%Math.max(1,Math.ceil(rows.length/4))});lastAgendaTurn=now
 }
 var key=JSON.stringify([lists,offsets,data.until>now,offline,!!data.local,data.hide]);
 if(agendaKey===key)return;
 agendaKey=key;
 put('agendaDate',format(now,{weekday:'long',day:'numeric',month:'long'}));
 lists.forEach(function(rows,k){
 var dest=$(k?'agendaTasks':'agendaEvents'),pages=Math.max(1,Math.ceil(rows.length/4));
 offsets[k]%=pages;dest.textContent='';
 var turn=$(k?'moreTasks':'moreEvents');turn.hidden=pages===1;
 turn.textContent=(offsets[k]+1)+' / '+pages+'   ›';
 if(!rows.length){
 var empty=document.createElement('p');empty.className='agendaEmpty';
 empty.textContent=k?'No upcoming tasks':'No upcoming events';dest.appendChild(empty)
 }
 rows.slice(offsets[k]*4,offsets[k]*4+4).forEach(function(row){
 var li=document.createElement('li'),time=document.createElement('small'),title=document.createElement('div');
 time.textContent=row[0];title.textContent=row[1];li.appendChild(time);li.appendChild(title);dest.appendChild(li)
 })
 });
 $('agendaReveal').hidden=!data.local||offline||(!lists[0].length&&!lists[1].length);
 put('agendaReveal',data.until>now?'Hide details':'Show details for 10 min');
 put('agendaPrivacy',offline?'Offline · saved schedule':(lists[0].length||lists[1].length)&&data.until<=now?'Titles hidden · private mode':'')
}
$('agendaReveal').onclick=function(){api('presence',{show:!(data.until>lumaNow())}).then(refresh).catch(function(){put('agendaPrivacy','Connection unavailable')})};
$('agendaClose').onclick=exitAgenda;
$('agendaPC').onclick=$('agendaTV').onclick=openAgenda;
['moreEvents','moreTasks'].forEach(function(id,i){$(id).onclick=function(){offsets[i]++;lastAgendaTurn=lumaNow();renderAgenda()}});

function contextualLines(){
 var now=lumaNow(),clock=hm(now),hour=+clock.slice(0,2),date=iso(now);
 var period=hour<5?'late':hour<12?'morning':hour<17?'afternoon':hour<22?'evening':'night';
 if(period!==lastPeriod){lastPeriod=period;greetingIndex=0}
 var opening={late:'Still up',morning:'Good morning',afternoon:'Good afternoon',evening:'Good evening',night:'Good night'}[period];
 var day=format(now,{weekday:'long'}),weather=data&&data.weather;
 var fresh=weather&&!offline&&!data.failed.weather&&now-weather.at<1800000;
 var current=fresh&&weather.current,visible=data&&data.until>now&&!offline&&override!=='away';
 var pool=[],urgent=[];
 function add(lead,detail,priority){(priority?urgent:pool).push({lead:lead,detail:detail,priority:!!priority})}
 var todayText=format(now,{weekday:'long',day:'numeric',month:'long'});
 add(opening,current?'It’s '+temp(current.temperature_2m)+' and '+description(current.weather_code).toLowerCase()+' in '+data.place.name+'.':todayText);
 if(!data)return pool;
 var rainy=fresh&&hours.slice(0,5).find(function(x){return x.chance>=55||['storm','rain'].includes(x.kind)});
 if(fresh){
 if(kind==='storm'||kind==='rain')add('Stay dry',description(current.weather_code)+' in '+data.place.name+'. Take an umbrella if you head out.',true);
 else if(rainy)add('Heading out?', 'Rain is likely around '+rainy.at+'. Take an umbrella.',rainy.lag<=60);
 else if(hour<12&&hour>=5)add('Rise and shine','Today’s high is '+temp(weather.daily.temperature_2m_max[Math.max(0,weather.daily.time.indexOf(date))])+'.');
 else if(hour>=17||hour<5)add('Time to unwind',nextSun.replace('Sunrise at','The sun rises at').replace('Sunset at','The sun sets at')+'.');
 else add('This afternoon','It feels like '+temp(current.apparent_temperature)+' outside.')
 }
 add('Happy '+day, fresh&&hours.length?'At '+hours[0].at+', expect '+hours[0].temp+' and '+hours[0].sky.toLowerCase()+'.':todayText);
 if(current&&hour>=17&&hour<22&&hours.length>1){
 var later=hours[1],delta=parseInt(later.temp)-Math.round(current.temperature_2m);
 if(delta<=-2)pool.push({lead:'A cooler evening',detail:'It’ll be '+later.temp+' by '+later.at+'.'})
 }
 var trend=airTrend();
 if(trend)pool.push({lead:'Around '+data.place.name,detail:trend});
 if(fresh&&hour>=6&&hour<18){
 var slot=hours.slice(0,5).find(function(x){
 var at=now+x.lag*60000;
 return +hm(at).slice(0,2)<18&&x.chance!=null&&x.chance<25&&parseInt(x.temp)<=current.temperature_2m-2&&['clear','cloud'].includes(x.kind)&&!entries.some(function(e){return !e.day&&e.start<at+1800000&&e.end>at})
 });
 if(slot)pool.push({lead:'A cooler window',detail:'Expect '+slot.temp+' around '+slot.at+' with a '+slot.chance+'% chance of rain.'})
 }
 var minute=mins(clock),seed=Math.floor(Date.parse(date)/86400000);
 function choose(options){return options[(seed+Math.floor(hour/4))%options.length]}
 if(fresh){
 var d=weather.daily,idx=d.time.indexOf(date);
 if(idx>=0){
 var rise=mins(d.sunrise[idx].slice(11)),set=mins(d.sunset[idx].slice(11));
 if(set>minute&&set-minute<=50)add('Look west','Sunset is '+(set-minute)+' minutes away. '+(current.cloud_cover>75?'The clouds may keep it a secret.':'Watch the light change.'));
 if(minute>=rise&&minute-rise<45)add('First light','The sun came up at '+stamp(d.sunrise[idx].slice(11))+'. What will you start today?');
 if(hour>=18&&d.sunrise[idx+1])add('A thought for tomorrow','Sunrise is at '+stamp(d.sunrise[idx+1].slice(11))+'. Coffee before or after?');
 if(minute>rise&&minute<set&&set-minute>60)add('There’s time yet',Math.floor((set-minute)/60)+'h '+((set-minute)%60)+'m of daylight left in '+data.place.name+'.');
 }
 if(kind==='rain')add('Listen for a moment',choose(['Let the rain take the next verse.','How many different sounds is the rain making?','A little weather music, right outside.']));
 if(kind==='clear'&&hour>=19)add('Look up','Clear skies over '+data.place.name+'. Can you spot three stars?');
 }
 if((hour%12||12)===minute%60)add('Make a wish','The hour and minute match. This one is yours.');
 if(day==='Friday'&&hour>=16)add('Nearly the weekend','What song should open the weekend?');
 if(day==='Sunday'&&hour<12)add('Slow Sunday','What would you do with an hour all to yourself?');
 add(choose(['One small idea','A little pause','Just for fun','Try this']),choose(hour<12?
 ['Pick a song for the day ahead.','What would make today a good story?','Notice the first sound beyond this room.','Give today a title before it gets going.','What are you looking forward to?']:
 hour<18?['Find three shades of the same colour nearby.','What would you photograph from where you sit?','Take a minute to look at the farthest thing you can see.','What song fits the light right now?','Who would smile at a message from you?']:
 ['What was the best five minutes of today?','Give today a title in three words.','Which moment would you like to replay?','Name one tiny thing that went right.','What surprised you today?']));
 if(pool.length>2){var tail=pool.splice(1),shift=seed%tail.length;pool.push.apply(pool,tail.slice(shift).concat(tail.slice(0,shift)))}
 if(urgent.length)pool.splice.apply(pool,[0,0].concat(urgent));
 return pool
}
function airTrend(){
 if(!data.air||offline||lumaNow()-data.air.at>7200000)return '';
 var a=data.air,current=Math.round(a.current.us_aqi),hourly=a.hourly;
 var now=iso(lumaNow())+'T'+hm(lumaNow());
 var j=hourly.time.findIndex(function(x){return x>now});
 var later=j>=0&&hourly.us_aqi[j+2],phrase='Regional air quality is estimated at '+current+' US AQI.';
 if(later&&Math.abs(later-current)>=12)phrase='US AQI is about '+current+' now, forecast to '+(later<current?'fall':'rise')+' to '+Math.round(later)+' by '+stamp(hourly.time[j+2].slice(11))+'.';
 return phrase
}
var currentDetail='';
function salutation(){
 var lines=contextualLines(),item=data?spark.greeting(lines):lines[0];
 currentDetail=item.detail;
 return item.lead
}

function paintGreeting(){
 var lead=salutation(),line=lead.replace(/\?$/,'')+', '+person+(lead.endsWith('?')?'?':'.');
 setLine('contextLine',currentDetail);
 if(currentPage==='home')setLine('subline',currentDetail);
 if(lastGreeting===line)return;
 lastGreeting=line;
 var clock=$('greeting');clock.textContent=line;
 clock.style.fontSize='4.25vw';
 var ratio=window.innerWidth*.635/Math.max(1,clock.scrollWidth);
 if(ratio<1)clock.style.fontSize=(4.25*ratio)+'vw';
 var intro=$('salute'),name=$('signature');
 intro.textContent='';name.textContent=person+(lead.endsWith('?')?'?':'.');
 lead.split(' ').forEach(function(word,i,parts){
 var el=document.createElement('span');
 el.textContent=word.replace(/\?$/,'')+(i===parts.length-1?',':'');
 el.style.animationDelay=(i*.095)+'s';
 intro.appendChild(el);
 if(i<parts.length-1)intro.appendChild(document.createTextNode(' '))
 });
 name.style.fontSize='11vw';
 var size=window.innerWidth*.84/Math.max(1,name.scrollWidth);
 if(size<1)name.style.fontSize=11*size+'vw';
 $('welcome').classList.remove('bloom');clock.classList.remove('bloom');
 void clock.offsetWidth;
 $('welcome').classList.add('bloom');clock.classList.add('bloom')
}
function rotateWords(direction){
 var block=$(currentPage==='hello'?'welcome':'greeting');
 block.classList.add('recede');if(currentPage==='home')$('subline').classList.add('switching');
 clearTimeout(greetingTimer);
 greetingTimer=setTimeout(function(){
 block.classList.remove('recede');$('subline').classList.remove('switching');
 if(!mode){greetingIndex=(greetingIndex+(direction===-1?-1:1)+contextualLines().length)%contextualLines().length;paintGreeting()}
 },reduceMotion?0:610)
}
window.addEventListener('resize',function(){lastGreeting='';paintGreeting()});

function screens(){
 if(agendaOpen&&agendaAllowed())return ['agenda','home'];
 if(quoteOverride&&override!=='away')return ['quotes'];
 if(['focus','desk','night','away'].includes(override))return ['home'];
 if(override==='guest')return data&&data.weather?['weather','solar','quotes']:['quotes'];
 if(override==='art')return ['home','weather','solar'];
 if(override==='wind')return data&&data.weather?['solar','quotes']:['quotes'];
 if(override==='morningBrief')return data&&data.weather?['hello','weather','agenda']:['hello','agenda'];
 if(sceneMode!=='away'&&(quoteOverride||program==='quotes'))return ['quotes'];
 if(sceneMode==='away'||program==='clock')return ['home'];
 if(program==='hello')return ['hello'];
 var list=['home','hello'];if(program==='mix'&&(!data||!data.display||data.display.includeQuotes!==false))list.push('quotes');
 if(program==='duet')return list;
 if(data&&data.weather)list.push('weather');
 if(program==='mix'&&spark.enabled())list.push('play');
 if(data&&data.weather)list.push('solar');
 if(entries.length||tasks.length)list.push('agenda');
 if(data&&data.slides&&data.slides.length)list.push('photos');
 if(brief.some(function(x){return x.indexOf(' with a high of ')<0&&x.indexOf('Local time')!==0}))list.push('brief');
 return list
}
function togglePlayback(){
 paused=!paused;
 put('dots',paused?'Paused':'Playing');
 setTimeout(pagination,1500)
}
function pagination(){
 var list=screens();
 put('dots',list.map(function(x){return x===currentPage?'━':'·'}).join('  '))
}
function changePage(delta,requested){
 if(busyMoving||mode||sceneMode==='away')return;
 if(agendaOpen){exitAgenda();return}
 var list=screens(),target=requested||list[(list.indexOf(currentPage)+delta+list.length)%list.length];
 if(target===currentPage&&currentPage==='quotes'){nextQuote(delta);return}
 if(target===currentPage){if(delta&&screens().length===1){helloElapsed=0;rotateWords(delta)}return}
 busyMoving=true;helloElapsed=elapsed=phraseElapsed=phraseIndex=0;
 document.body.classList.add('leaving');
 setTimeout(function(){
 currentPage=sceneMode==='away'?'home':target;
 document.body.dataset.page=currentPage;
 if(currentPage==='quotes')spark.line(1);if(currentPage==='hello'||currentPage==='home'){greetingIndex++;lastGreeting='';paintGreeting()}
 updateStory();pagination();
 document.body.classList.remove('leaving');document.body.classList.add('arriving');
 setTimeout(function(){document.body.classList.remove('arriving');busyMoving=false},reduceMotion?0:1450)
 },reduceMotion?0:700)
}
$('nextPage').onclick=function(){changePage(1)};
$('backPage').onclick=function(){changePage(-1)};
function setLine(id,value){
 if($(id).textContent!==value)put(id,value)
}
function updateStory(){
 if(!agendaAllowed())agendaOpen=false;
 if(!data)return;
 if(!busyMoving&&!screens().includes(currentPage)){
 currentPage=screens()[0];document.body.dataset.page=currentPage;lastGreeting='';paintGreeting()
 }
 var now=lumaNow(),w=data.weather,c=w&&w.current,day=w?Math.max(0,w.daily.time.indexOf(iso(now))):0;
 var memory=$('memory'),slides=data.slides||[];
 memory.hidden=currentPage!=='photos'||!slides.length||!screens().includes('photos')||offline;
 if(memory.hidden)memory.removeAttribute('src');
 else{
 var src='/slide/'+slides[Math.floor(now/180000)%slides.length];
 if(memory.getAttribute('src')!==src)memory.src=src
 }
 renderAgenda();if(!busyMoving&&!paused)pagination();var note=cards.find(function(a){return a.score>=84});
 if(currentPage!=='agenda'&&currentPage!=='home'&&currentPage!=='play')note=spark.banner(note);else if(note&&note.score===84)note=null;
 setLine('notice',note&&currentPage!=='agenda'&&currentPage!=='home'&&sceneMode!=='away'?note.label+'   ·   '+note.text:'');
 setLine('miniTime',stamp(hm(now)));
 if(currentPage==='play'){$('headline').style.fontSize='';spark.show();return}
 spark.leave();
 var lines=[],heading='',name='',details='';if(currentPage==='quotes')showQuote();
 if(currentPage==='home'){
 lines=[currentDetail||$('date').textContent];
 }else if(currentPage==='weather'&&c){
 name=data.place.name;
 heading=temp(c.temperature_2m);
 lines=[description(c.weather_code),'Feels like '+temp(c.apparent_temperature),c.relative_humidity_2m+'% humidity',Math.round(c.wind_speed_10m)+' km/h wind'];
 details=hours.slice(0,4).map(function(x){return x.at+'   '+x.temp}).join('      ·      ')
 }else if(currentPage==='solar'&&w){
 var setting=nextSun.indexOf('Sunset')===0;
 name=setting?'Sunset':'Sunrise';heading=nextSun.split(' at ')[1]||'';
 var time=setting?w.daily.sunset[day]:[w.daily.sunrise[day],w.daily.sunrise[day+1]].find(function(x){return x&&x>iso(now)+'T'+hm(now)});
 if(time){var left=Math.round((Date.parse(time+'Z')-Date.parse(iso(now)+'T'+hm(now)+'Z'))/60000);
 if(left>0)lines.push('In '+countdown(left))}
 lines.push(data.place.name,format(now,{weekday:'long',day:'numeric',month:'long'}))
 }else if(currentPage==='brief'){
 var picks=cards.filter(function(x){return x.type!=='weather'});
 name=picks.length?picks[0].label:'Today';
 heading=picks.length?picks[0].text:'Your day';
 lines=brief.filter(function(x){return x.indexOf(' with a high of ')<0});
 if(!lines.length)lines=[nextSun]
 }
 setLine('kicker',name);setLine('headline',heading);
 setLine('forecast',details);
 setLine(currentPage==='home'?'subline':'caption',lines[phraseIndex%lines.length]||'');
 var text=$('headline');text.style.fontSize='';
 if(currentPage==='brief'&&heading.length>22)text.style.fontSize='4.8vw'
}
$('date').insertAdjacentHTML('afterend','<div id="subline"></div>');
var tickTime=performance.now();
setInterval(function(){
 var now=performance.now(),step=Math.min(1,(now-tickTime)/1000);tickTime=now;
 if(!data||agendaOpen||document.hidden||mode||paused||busyMoving||sceneMode==='away')return;
 elapsed+=step;phraseElapsed+=step;
 helloElapsed+=step;
 var auto=seconds&&screens().length>1&&sceneMode!=='alert';
 if(auto&&elapsed>=(override==='wind'?Math.max(300,seconds):seconds)&&sceneMode!=='alert'){changePage(1);return}
 if(['art','focus','night','desk'].includes(override))return;
 if(currentPage==='agenda'||currentPage==='play')return;
 if(currentPage==='quotes'){if(textSeconds&&phraseElapsed>=Math.max(180,textSeconds)&&(!auto||seconds-elapsed>15))nextQuote(1);return}
 if(!textSeconds)return;
 if((currentPage==='home'||currentPage==='hello')&&helloElapsed>=textSeconds&&(!auto||seconds-elapsed>15)){
 helloElapsed=0;rotateWords()
 }
 if(currentPage!=='hello'&&currentPage!=='home'&&phraseElapsed>=textSeconds&&(!auto||seconds-elapsed>15)){
 phraseElapsed=0;
 var el=$(currentPage==='home'?'subline':'caption');
 el.classList.add('switching');
 setTimeout(function(){
 phraseIndex++;updateStory();el.classList.remove('switching')
 },reduceMotion?0:470)
 }
},250);
pagination();updateStory();paintGreeting();

/* Ambient prints. Draw at a fixed internal size even on 4K televisions. */
(function(){
 var canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
 var W=1440,H=810,PI=Math.PI,TAU=PI*2,seed=1879;
 canvas.width=W;canvas.height=H;
 function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
 var noise=document.createElement('canvas');noise.width=noise.height=300;
 var nc=noise.getContext('2d'),pixels=nc.createImageData(300,300);
 for(var p=0;p<pixels.data.length;p+=4){
 var a=random()*255;pixels.data[p]=pixels.data[p+1]=pixels.data[p+2]=a;pixels.data[p+3]=28
 }
 nc.putImageData(pixels,0,0);
 var grain=ctx.createPattern(noise,'repeat');
 var specks=Array.from({length:720},function(){return [random(),random(),random(),random()]});
 var old=document.createElement('canvas');old.width=W;old.height=H;
 var previous='home',last=0,t=0,mix=1,params={},loaded=false;
 function gradient(x,y,X,Y,colors){
 var g=ctx.createLinearGradient(x,y,X,Y);
 colors.forEach(function(c,i){g.addColorStop(i/(colors.length-1),c)});return g
 }
 function fill(color){ctx.fillStyle=color;ctx.fillRect(0,0,W,H)}
 function glow(x,y,r,color,alpha){
 var g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
 ctx.globalAlpha=alpha;fill(g);ctx.globalAlpha=1
 }
 function circle(x,y,r,color){
 ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=color;ctx.fill()
 }
 function ring(x,y,r,alpha,start,end){
 ctx.beginPath();ctx.arc(x,y,r,start||0,end||TAU);ctx.strokeStyle='rgba(255,240,219,'+alpha+')';ctx.lineWidth=1;ctx.stroke()
 }
 function stars(f){
 ctx.fillStyle='#fff9ee';
 for(var i=0;i<210;i++){var s=specks[i];ctx.globalAlpha=f*(.54+.42*Math.sin(t+s[2]*50));ctx.fillRect(s[0]*W,s[1]*H*.75,s[3]*1.85,s[3]*1.85)}
 ctx.globalAlpha=1
 }
 function hills(n,base,amplitude,top,bottom){
 var y=base,shift=t*.31+n*4;
 ctx.beginPath();ctx.moveTo(-10,H);
 for(var x=-10;x<=W+10;x+=3){
 var u=x/W;
 y=base+amplitude*(.62*Math.sin(u*5.5+n*1.75+.14*Math.cos(shift))+.36*Math.sin(u*9.4+n+.2*Math.sin(shift))+.035*Math.sin(u*30+n*13));
 ctx.lineTo(x,y)
 }
 ctx.lineTo(W+10,H);ctx.closePath();ctx.fillStyle=gradient(0,base-amplitude,0,base+amplitude*1.55,[top,bottom]);ctx.fill();
 }
 function valley(){
 var night=params.sun<-.18,day=params.sun>.32,wet=params.rain>.3;
 var x=1060+Math.sin(t*.3)*24,y=342-params.sun*80+10*Math.cos(t*.4),r=137;
 fill(gradient(0,0,0,H,night?['#070a20','#29265b','#875a92','#14142b']:day?['#154874','#70afb2','#ffcc97','#383343']:['#241937','#95405a','#fd9864','#432545']));
 glow(x,y+70,585,wet?'#75a4b8':night?'#aba4ff':'#ffb353',.85);
 stars(night?.95:.38);
 ring(x,y,185,.28);ring(x,y,235,.19);ring(x,y,315,.16);
 var angle=t*.16-2.2;circle(x+235*Math.cos(angle),y+235*Math.sin(angle),4,'#fff4d6');
 glow(x,y,235,night?'#a3bbfc':'#fff6ab',.87);
 circle(x,y,r,gradient(0,y-r,0,y+r,night?['#f6f7ea','#929ee8']:['#fffbd8','#ffdb91','#ff9461']));
 if(night)circle(x+53,y-25,r*.96,gradient(0,y-r,0,y+r,['#44416c','#866091']));
 if(params.cover>.1){
 ctx.save();ctx.globalAlpha=params.cover*.4;
 for(var k=0;k<9;k++){
 var sx=790+Math.sin(k*30+t*.25)*125,sy=y+27+k*8;
 ctx.fillStyle=gradient(sx,sy,sx+650,sy,['transparent',night?'#534676':'#e78465','transparent']);
 ctx.fillRect(sx,sy,650,3+k*.8)
 }ctx.restore()
 }
 var palette=night?['#75659b','#4c4979','#32305c','#211c41','#111630','#080b1c']:day?['#c2957a','#8a7774','#536474','#294156','#112a3b','#081929']:['#ee9566','#bc5551','#913955','#572641','#291831','#0c0c22'];
 for(var l=0;l<5;l++)hills(l+1,432+l*62,74+l*11,palette[l],palette[l+1]);
 fill(gradient(0,0,1050,0,['#0c0c26c9','#140d2e73','transparent']))
 }
 function weatherArt(){
 fill(gradient(0,0,W,H,['#08172a','#173547','#0a1b2d']));
 var x=1055,y=415,wet=params.rain>.12,light=wet?'#60a2ff':params.cover>.55?'#b6ddd9':'#ffe19b';
 glow(x,y,710,wet?'#3f7bf3':'#39aaa2',.7);
 for(var j=0;j<9;j++){
 var rad=303-j*21;
 var xx=x+Math.cos(t*.5+j*.37)*j*8,yy=y+Math.sin(t*.52+j*.37)*j*8;
 var angle=t*.28+j*.56;
 var a=Math.cos(angle)*rad,b=Math.sin(angle)*rad;
 circle(xx,yy,rad,gradient(xx-a,yy-b,xx+a,yy+b,[light+'ab','#609eaa26','#10284ba6']));
 ring(xx,yy,rad,.27,angle+PI*.55,angle+PI*1.48)
 }
 glow(x-66,y-38,254,light,.35);
 fill(gradient(0,0,770,0,['#040f20b3','transparent']))
 }
 function sea(){
 var night=params.sun<-.18;
 var horizon=543,center=W/2;
 fill(gradient(0,0,0,horizon,night?['#090d20','#222044','#614478','#ee9a86']:['#231939','#723353','#e07858','#ffc37e']));
 glow(center,horizon,505,night?'#bc88da':'#ffbf62',.54);
 stars(.66);
 circle(center,horizon+4,92,gradient(0,450,0,horizon,['#fffbe4','#ffcf9e']));
 ring(center,horizon,167,.2);ring(center,horizon,231,.15);
 ctx.fillStyle=gradient(0,horizon,0,H,['#a95b63','#482447','#111126','#070c21']);ctx.fillRect(0,horizon,W,H-horizon);
 for(var j=0;j<720;j++){
 var s=specks[j],d=s[1],yy=horizon+2+d*d*266,xx=center+(s[0]-.5)*(200+250*d)+Math.sin(t*2+j)*20;
 ctx.fillStyle='rgba(255,209,152,'+(.42*(1-d)*(.54+.45*Math.sin(t*2+s[3]*10)))+')';
 ctx.fillRect(xx,yy,s[2]*46+4,1+d*1.7)
 }
 ctx.fillStyle=gradient(0,0,0,540,['#100d2766','#21152f77','transparent']);ctx.fillRect(0,0,W,450)
 }
 function agendaArt(){
 fill('#151026');glow(1260,470,790,'#b84958',.92);
 for(var i=0;i<38;i++){
 ctx.save();ctx.translate(1220,394);ctx.rotate(i*.072+t*.12);
 ctx.beginPath();ctx.ellipse(0,0,198,367,0,0,TAU);
 ctx.strokeStyle='rgba(255,203,146,.41)';ctx.lineWidth=1.2;ctx.stroke();ctx.restore()
 }
 }
 function welcomeArt(){
 var dark=params.sun<-.18,cool=params.rain>.25||params.snow>.2;
 var x=W*.5+Math.sin(t*.22)*26,y=H*.52+Math.cos(t*.3)*13;
 var accent=cool?'#5ac4da':dark?'#866de8':params.sun>.32?'#ffa561':'#fb815e';
 fill(gradient(0,0,W,H,cool?['#071a31','#173749','#101338']:dark?['#040719','#19133d','#080b26']:['#291733','#662640','#211630']));
 glow(x-365,y+204,555,accent,.72);
 glow(x+382,y-205,545,cool?'#6482ea':dark?'#368fab':'#ed9d72',.63);
 var radius=H*.435+Math.cos(t*.5)*9;
 glow(x,y,radius*1.43,accent,.9);
 circle(x,y,radius,gradient(x+radius*.7,y-radius,x-radius*.6,y+radius,[cool?'#173456':dark?'#272556':'#692336','#171329','#100f24']));
 ctx.save();ctx.beginPath();ctx.arc(x,y,radius,0,TAU);ctx.clip();
 glow(x-radius*.85,y+radius*.78,330,accent,.72);
 glow(x+radius*.87,y-radius*.85,315,cool?'#94dfff':'#ffce98',.52);ctx.restore();
 ring(x,y,radius,.34);
 ring(x,y,radius+42,.13);
 ring(x,y,radius+108,.075);
 stars(.45);
 var a=-.68+t*.08;
 for(var k=0;k<2;k++){
 var b=a+k*PI,r=radius+42;
 var px=x+r*Math.cos(b),py=y+r*Math.sin(b);
 glow(px,py,42,'#ffddac',.5);
 circle(px,py,k?2.5:4.5,'#fff2d6')
 }
 }

  function playArt(){
  var type=document.body.dataset.game;
  var colors=type==='Pitch a movie'?['#180f26','#63223e','#fc8159']:type==='Pick a side'?['#081925','#125367','#57d9be']:type==='Letter shuffle'?['#110f28','#3e2761','#b688ed']:['#09132c','#263868','#ef9771'];
  fill(gradient(110,600,1570,300,colors));
  var x=1160+24*Math.sin(t*.57),y=404+26*Math.cos(t*.42);
  glow(x,y,515,colors[2],.41);stars(.37);
  ctx.save();ctx.translate(x,y);ctx.rotate(-.42+.08*Math.sin(t*.35));
  for(var j=0;j<5;j++)ring(0,0,193+j*28,.21-j*.022);
  var planet=ctx.createLinearGradient(-60,-155,10,170);
  planet.addColorStop(0,'#fff6ce');planet.addColorStop(.27,'#ffb97f');planet.addColorStop(.61,colors[2]);planet.addColorStop(1,colors[1]);
  circle(0,0,155,planet);
  ctx.save();ctx.beginPath();ctx.arc(0,0,155,0,TAU);ctx.clip();
  for(var k=0;k<15;k++){
   ctx.beginPath();ctx.moveTo(-180,26+k*10);ctx.bezierCurveTo(-48,-67+k*15,72,116+k*6,180,-25+k*11);
   ctx.strokeStyle='rgba(36,13,58,'+(.08+k*.025)+')';ctx.lineWidth=2+k*.45;ctx.stroke()
  }
  ctx.restore();
  ctx.save();ctx.scale(1,.23);ring(0,0,278,.8,0,PI);ring(0,0,260,.42,0,PI);ctx.restore();
  for(var i=0;i<3;i++){var a=t*.13+i*2.05,r=193+i*56;circle(r*Math.cos(a),r*Math.sin(a),i===1?11:5,'#fff2cf')}
  ctx.restore()
 }


 function draw(ms){
 requestAnimationFrame(draw);
 if(document.hidden||ms-last<(reduceMotion?1200:75))return;
 var dt=Math.min(.17,(ms-last)/1000);last=ms;
 Object.keys(sky).forEach(function(key){params[key]=loaded?params[key]+(sky[key]-params[key])*dt*.24:sky[key]});
 loaded=!!(data&&data.weather);
 if(!reduceMotion&&!paused)t+=dt*(.12+Math.min(36,params.wind)*.009);
 if(previous!==currentPage){old.getContext('2d').drawImage(canvas,0,0);previous=currentPage;mix=reduceMotion?1:0}
 ctx.globalAlpha=1;
 if(currentPage==='play')playArt();else if(currentPage==='quotes'){fill(gradient(0,0,W,H,['#080e25','#272140','#141325']));glow(1200,640,800,quoteTheme==='calm'?'#af6755':quoteTheme==='focus'?'#346b9b':'#8c5197',.69);stars(.55);for(var r=0;r<8;r++)ring(1200,860,260+43*r+14*Math.sin(t+r*.22),.1)}else if(currentPage==='hello')welcomeArt();else if(currentPage==='weather')weatherArt();else if(currentPage==='solar')sea();else if(currentPage==='agenda'){fill(gradient(0,0,W,H,['#0d182b','#18243a','#121228']));glow(1230,670,750,'#78425a',.45);glow(110,180,540,'#276779',.40);stars(.18)}else if(currentPage==='brief')agendaArt();else valley();
 ctx.globalAlpha=params.cover*.18;fill('#293850');ctx.globalAlpha=1;
 if(params.rain>.02||params.snow>.02){
 ctx.globalAlpha=Math.max(params.rain,params.snow)*.55;ctx.strokeStyle='#def6ff';
 for(var i=0;i<150;i++){
 var s=specks[i],v=(s[1]*870+t*(params.rain>.1?580+s[2]*800:83))%870-40,u=(s[0]*1600+1600-v*.14)%1600;
 if(params.snow>params.rain)circle(u,v,1+s[2]*2,'#ffffff');else{ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u-2,v+15);ctx.stroke()}
 }ctx.globalAlpha=1
 }
 ctx.globalCompositeOperation='overlay';fill(grain);ctx.globalCompositeOperation='source-over';
 if(mix<1){mix=Math.min(1,mix+dt/1.65);ctx.globalAlpha=1-mix*mix*(3-2*mix);ctx.drawImage(old,0,0);ctx.globalAlpha=1}
 }
 requestAnimationFrame(draw)
})();


var remotePad=$('pad'),pinEntry=$('code');
function pressDigit(key){
 if(key==='Delete')pinEntry.value=pinEntry.value.slice(0,-1);
 else if(key==='Pair'){if(pinEntry.value.length===6)$('pairForm').requestSubmit?$('pairForm').requestSubmit():$('submitCode').click();else put('message','Enter all six digits.');return}
 else if(pinEntry.value.length<6)pinEntry.value+=key;
 put('message','');
 if(pinEntry.value.length===6)$('submitCode').focus()
}
['1','2','3','4','5','6','7','8','9','Delete','0','Pair'].forEach(function(key){
 var button=document.createElement('button');button.type=key==='Pair'?'submit':'button';button.textContent=key;
 if(key==='Pair')button.id='submitCode';else button.onclick=function(){pressDigit(key)};
 remotePad.appendChild(button)
});
// Cursor browsers often consume arrows before the page receives them.
$('screen').addEventListener('click',function(e){
 if(!data||data.local||mode||e.target.closest('button,a,input,select'))return;
 tvMenu()
});
$('tvBack').onclick=tvMenu;
$('prevTV').onclick=function(){closePanel();changePage(-1)};
$('nextTV').onclick=function(){closePanel();changePage(1)};
function tvMenu(){
 $('agendaTV').hidden=!agendaAllowed();
 openPanel('remote');put('heading','TV controls');
 $('remoteMenu').hidden=false;
 var canBrowse=screens().length>1||currentPage==='quotes'||(override!=='away'&&override!=='night'&&override!=='focus'&&currentPage==='home')||currentPage==='hello';
 $('prevTV').hidden=$('nextTV').hidden=!canBrowse;
 put('playTV',paused?'Resume rotation':'Hold this screen');
 $('playTV').focus()
}
$('playTV').onclick=function(){togglePlayback();closePanel()};
$('forecastTV').onclick=function(){openPanel('weather')};
$('briefTV').onclick=function(){openPanel('brief')};
$('fullTV').onclick=function(){closePanel();$('expand').click()};
$('exitTV').onclick=closePanel;
document.addEventListener('keydown',function(e){
 var code=e.keyCode,key=e.key||'',back=key==='GoBack'||key==='Escape'||code===10009||code===461||key==='Backspace';
 var enter=key==='Enter'||key==='OK'||code===13;
 function stop(){e.preventDefault();e.stopImmediatePropagation();wake()}
 if(mode==='pair'){
 var pad=Array.from(remotePad.children),n=Math.max(0,pad.indexOf(document.activeElement));
 var digit=/^[0-9]$/.test(key)?key:code>=48&&code<=57?String(code-48):code>=96&&code<=105?String(code-96):'';
 if(digit){stop();pressDigit(digit);return}
 if(back&&pinEntry.value){stop();pressDigit('Delete');return}
 if(enter){stop();pad[n].click();return}
 if(code>=37&&code<=40||key.indexOf('Arrow')===0){
 stop();var step=key==='ArrowLeft'||code===37?-1:key==='ArrowRight'||code===39?1:key==='ArrowUp'||code===38?-3:3;
 pad[(n+step+12)%12].focus()
 }
 return
 }
 if(mode==='quotes'&&data&&data.local&&back){stop();openPanel('prefs');return}
 if(!mode&&currentPage==='agenda'&&back){stop();exitAgenda();return}
 if(!mode&&enter&&!e.repeat&&spark.reveal()){stop();return}
 if(!data||data.local)return;
 if(!mode&&enter){stop();tvMenu();return}
 if(!mode&&[37,39].includes(code)){stop();changePage(code===39?1:-1);return}
 if(!mode&&[38,40].includes(code)){stop();tvMenu();return}
 if(mode==='remote'||mode==='quotes'||mode==='modes'){
 if(back){stop();if(mode==='quotes'||mode==='modes')tvMenu();else closePanel();return}
 if(enter){stop();document.activeElement.click();return}
 if(key.indexOf('Arrow')===0||code>=37&&code<=40){
 stop();var actions=Array.from($(mode==='quotes'?'quotesMenu':mode==='modes'?'modeMenu':'remoteMenu').querySelectorAll('button')).filter(function(button){return !button.hidden}),i=actions.indexOf(document.activeElement);
 var here=actions[i],sign=code===37||code===38?-1:1,vertical=code===38||code===40;
 if(!here){actions[0].focus();return}
 var best=null,score=Infinity;
 actions.forEach(function(btn){
 var dx=btn.offsetLeft-here.offsetLeft,dy=btn.offsetTop-here.offsetTop;
 var forward=sign*(vertical?dy:dx),across=Math.abs(vertical?dx:dy);
 if(forward>0&&forward+across*4<score){best=btn;score=forward+across*4}
 });
 if(best)best.focus()
 }
 }else if(mode&&back){stop();closePanel();tvMenu()}
},true);
window.addEventListener('hashchange',function(){if(location.hash)refresh()});
render();refresh();setInterval(refresh,5000);setInterval(render,3000);




window.tvPress=function(code){
 var key={13:'Enter',27:'Escape',32:' ',37:'ArrowLeft',38:'ArrowUp',39:'ArrowRight',40:'ArrowDown'}[code];
 var e=new KeyboardEvent('keydown',{key:key,bubbles:true,cancelable:true});
 Object.defineProperty(e,'keyCode',{get:function(){return code}});
 document.dispatchEvent(e);
};
$('fullTV').textContent='TV settings';
$('fullTV').onclick=function(){location.href='/preferences'};
