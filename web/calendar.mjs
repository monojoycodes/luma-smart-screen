import ICAL from 'ical.js';
export function agenda(body,now=Date.now()){
 const cal=new ICAL.Component(ICAL.parse(body));
 if(cal.name!=='vcalendar')throw Error();
 const events=cal.getAllSubcomponents('vevent'),result=[],end=now+8*86400000;
 const exceptions=new Map();
 for(const c of events)if(c.hasProperty('recurrence-id')){
  const id=c.getFirstPropertyValue('uid');
  if(!exceptions.has(id))exceptions.set(id,[]);
  exceptions.get(id).push(c)
 }
 for(const c of events){
  if(c.hasProperty('recurrence-id')||c.getFirstPropertyValue('status')==='CANCELLED'||!c.hasProperty('dtstart'))continue;
  const e=new ICAL.Event(c,{exceptions:exceptions.get(c.getFirstPropertyValue('uid'))||[]});
  function add(start,finish,item){
   if(item.component.getFirstPropertyValue('status')==='CANCELLED')return;
   let s=+start.toJSDate(),f=+finish.toJSDate();
   if(s>end||Math.max(f,s+60000)<now-86400000)return;
   const location=String(item.component.getFirstPropertyValue('location')||'');result.push({physical:!!location&&!/https?:|zoom|teams|online/i.test(location),title:item.component.getFirstPropertyValue('class')==='PRIVATE'?'Busy':String(item.summary||'Busy').slice(0,120),start:s,end:f,day:start.isDate?start.toString():null,until:start.isDate?finish.toString():null});
  }
  if(!e.isRecurring())add(e.startDate,e.endDate,e);
  else{
   let it=e.iterator(),d;
   for(let i=0;i<50000&&(d=it.next())&&+d.toJSDate()<end;i++){
    const x=e.getOccurrenceDetails(d);
    add(x.startDate,x.endDate,x.item)
   }
  }
 }
 return result.sort((a,b)=>a.start-b.start)
}
