package studio.luma.ambient
import android.content.*
import android.graphics.*
import android.os.*
import android.view.*
import android.provider.CalendarContract
import org.json.*
import java.util.*
import java.text.SimpleDateFormat
import kotlin.math.*
import java.util.concurrent.*

class DisplayView(ctx:Context,val win:Window,val quit:()->Unit):View(ctx){
 val pref=ctx.prefs()
 val paint=Paint(Paint.ANTI_ALIAS_FLAG)
 val serif=Typeface.create("serif",Typeface.ITALIC)
 val thin=Typeface.create("sans-serif-thin",0)
 val plain=Typeface.create("sans-serif",0)
 val cream="FFF4E6"
 val mgr=ctx.getSystemService(Context.BATTERY_SERVICE) as BatteryManager
 val power=ctx.getSystemService(Context.POWER_SERVICE) as PowerManager
 val zone=TimeZone.getDefault()
 val fmts=mutableMapOf<String,SimpleDateFormat>()
 fun fmt(p:String,n:Long=System.currentTimeMillis())=fmts.getOrPut(p){SimpleDateFormat(p,Locale.ENGLISH)}.format(Date(n))
 var jobs:ScheduledExecutorService?=null
 var pc:JSONObject?=null
 var meteo=runCatching{JSONObject(pref.getString("weather","")!!)}.getOrNull()
 var events=listOf<Pair<String,String>>()
 var index=0
 var hold=false
 var turn=0L
 var entered=0L
 var direction=1
 var available=1
 val quotes=listOf("Even the sky takes its time changing colours.","The quieter you become, the more you can hear.","Every horizon starts where you are.","Some days are made for noticing.","Light travels a long way to reach your window.","There is room for a pause between plans.","Every evening is a different shade of home.")
 val gestures=GestureDetector(ctx,object:GestureDetector.SimpleOnGestureListener(){
 override fun onDown(e:MotionEvent)=true
 override fun onSingleTapConfirmed(e:MotionEvent):Boolean{hold=!hold;turn=SystemClock.elapsedRealtime();invalidate();return true}
 override fun onDoubleTap(e:MotionEvent):Boolean{quit();return true}
 override fun onFling(a:MotionEvent?,b:MotionEvent,x:Float,y:Float):Boolean{
 if(abs(x)>abs(y)){advance(if(x<0)1 else -1);invalidate()};return true}
 })
 override fun onTouchEvent(e:MotionEvent)=gestures.onTouchEvent(e)
 fun advance(step:Int){index=(index+available+step)%available;entered=SystemClock.elapsedRealtime();turn=entered;direction=step}
 // Apply only to this window. The dream host may attach after the first frame.
 private var dreamActive=false
 private val settleLight=Runnable{if(isAttachedToWindow)applyLight(true)}
 fun applyLight(force:Boolean=false){
 val heat=if(Build.VERSION.SDK_INT>=29)power.currentThermalStatus else 0
 val hour=Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
 val selected=pref.getInt("brightness",45).coerceIn(10,85)/100f
 val target=when{
 heat>=2->min(selected,.16f)
 pref.getBoolean("nightSoft",false)&&(hour>=22||hour<6)->selected*.6f
 else->selected
 }
 val current=win.attributes
 if(!force&&current.screenBrightness==target)return
 val params=WindowManager.LayoutParams()
 params.copyFrom(current)
 params.screenBrightness=target
 win.attributes=params
 val decor=win.decorView
 if(force&&dreamActive&&decor.isAttachedToWindow){
 val live=decor.layoutParams as? WindowManager.LayoutParams ?:return
 live.screenBrightness=target
 win.windowManager.updateViewLayout(decor,live)
 }
 }
 private fun settle(){
 removeCallbacks(settleLight)
 post(settleLight)
 postDelayed(settleLight,450)
 postDelayed(settleLight,1800)
 }

 private var attempts=0
 private val retry=Runnable{
 if(dreamActive&&isAttachedToWindow&&attempts<5){
 attempts++
 immersive()
 }
 }
 fun dreamStarted(){
 dreamActive=true
 settle()
 attempts=0
 post{immersive()}
 postDelayed(retry,650)
 postDelayed(retry,2100)
 }
 override fun onApplyWindowInsets(insets:WindowInsets):WindowInsets{
 if(dreamActive&&Build.VERSION.SDK_INT>=30&&attempts<5&&insets.isVisible(WindowInsets.Type.statusBars())){
 removeCallbacks(retry)
 postDelayed(retry,850)
 }
 return super.onApplyWindowInsets(insets)
 }
 @Suppress("DEPRECATION")
 private fun immersive(){
 if(!isAttachedToWindow)return
 win.addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN)
 if(Build.VERSION.SDK_INT>=30){
 win.setDecorFitsSystemWindows(false)
 win.insetsController?.apply{
 systemBarsBehavior=WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
 hide(WindowInsets.Type.statusBars() or WindowInsets.Type.navigationBars())
 }
 }else win.decorView.systemUiVisibility=View.SYSTEM_UI_FLAG_FULLSCREEN or
 View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
 View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
 View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
 }
 override fun onWindowFocusChanged(focus:Boolean){
 super.onWindowFocusChanged(focus)
 if(focus){post{immersive()};settle()}
 }
 override fun onAttachedToWindow(){
 super.onAttachedToWindow();settle();post{immersive()};entered=SystemClock.elapsedRealtime();turn=entered
 val pool=Executors.newScheduledThreadPool(2);jobs=pool
 pool.scheduleWithFixedDelay({runCatching{
 val xy=pref.getString("coords","19.0760,72.8777")!!.split(",")
 val w=request("https://api.open-meteo.com/v1/forecast?latitude="+xy[0]+"&longitude="+xy[1]+"&timezone=auto&current=temperature_2m,weather_code,wind_speed_10m,apparent_temperature&daily=sunrise,sunset&hourly=temperature_2m,precipitation_probability&forecast_days=2").first
 w.getJSONObject("current");w.put("at",System.currentTimeMillis())
 pref.edit().putString("weather",w.toString()).apply()
 post{meteo=w;invalidate()}
 };Unit},0,15,TimeUnit.MINUTES)
 pool.scheduleWithFixedDelay({
 val state=runCatching{
 val cookie=pref.getString("cookie",null)?:return@runCatching null
 val s=request("http://"+pref.getString("host","")+":4317/state",cookie=cookie).first
 if(s.optBoolean("pair"))null else s
 }.getOrNull()
 val items=runCatching{readEvents()}.getOrDefault(emptyList())
 post{pc=state;events=items;invalidate()}
 },0,20,TimeUnit.SECONDS)
 }
 fun readEvents():List<Pair<String,String>>{
 val result=mutableListOf<Pair<String,String>>()
 if(!pref.getBoolean("cal",false)||context.checkSelfPermission(android.Manifest.permission.READ_CALENDAR)!=0)return result
 val now=System.currentTimeMillis()
 val u=CalendarContract.Instances.CONTENT_URI.buildUpon()
 ContentUris.appendId(u,now);ContentUris.appendId(u,now+86400000)
 context.contentResolver.query(u.build(),arrayOf("begin","title","allDay","accessLevel"),"visible=1 AND eventStatus!=2 OR visible=1 AND eventStatus IS NULL",null,"begin ASC")?.use{
 while(it.moveToNext()&&result.size<5){
 val t=it.getLong(0)
 result.add((if(it.getInt(2)>0)"All day" else if(t<now)"Now" else fmt("h:mm a",t)) to (if(pref.getBoolean("details",false)&&it.getInt(3) !in 1..2)it.getString(1)?:"Event" else "Busy"))
 }}
 return result
 }
 override fun onDetachedFromWindow(){dreamActive=false;removeCallbacks(settleLight);removeCallbacks(retry);jobs?.shutdownNow();super.onDetachedFromWindow()}
 lateinit var c:Canvas
 var w=0f;var h=0f
 var dark=true
 fun text(s:String,x:Float,y:Float,size:Float,color:String=cream,font:Typeface=plain,maxWidth:Float=w-x-30,right:Boolean=false){
 paint.reset();paint.isAntiAlias=true;paint.typeface=font;paint.color=col(color);paint.textSize=size
 paint.textAlign=if(right)Paint.Align.RIGHT else Paint.Align.LEFT
 val line=s.replace(Regex("\\s+")," ")
 paint.textSize=size*min(1f,maxWidth/max(1f,paint.measureText(line)))
 c.drawText(line,x,y,paint)
 }
 fun stroke(color:String,width:Float=1.4f){
 paint.reset();paint.isAntiAlias=true;paint.style=Paint.Style.STROKE;paint.color=col(color);paint.strokeWidth=width
 }
 fun gradient(start:Float,end:Float,vararg colors:String){
 paint.reset();paint.isAntiAlias=true;paint.shader=LinearGradient(0f,start,0f,end,colors.map{col(it)}.toIntArray(),null,Shader.TileMode.CLAMP)
 }
 fun landscape(t:Double,night:Boolean,day:Boolean,wet:Boolean,page:String,wind:Int){
 val wide=w>h
 val x=w*(if(wide).76f else .70f)
 val y=h*(if(wide).47f else .657f)
 val r=min(w,h)*.109f
 val cool=wet||page=="weather"||page=="brief"
 val accent=if(cool)"67F3E3" else if(night||page=="quote")"C899FF" else "FFB557"
 if(dark)c.drawColor(Color.BLACK) else{
 val sky=when{(wet||page=="weather")&&!night->arrayOf("0A152A","355770","7792A3","193344")
 night->arrayOf("070A20","29265B","875A92","14142B")
 day->arrayOf("154874","70AFB2","FFCC97","383343")
 else->arrayOf("100E2C","392044","BA5762","361833")}
 gradient(0f,h,*sky);c.drawRect(0f,0f,w,h,paint)
 paint.shader=RadialGradient(x,y,r*3.5f,col(if(night)"77ABA4FF" else "ADFFB361"),0,Shader.TileMode.CLAMP)
 c.drawRect(0f,0f,w,h,paint)
 }
 for(i in 1..3){stroke(if(dark)"55"+accent else "45FFF1D9",.65f);c.drawCircle(x,y,r*(1+i*.34f),paint)}
 val a=t*.049-2.2
 paint.style=Paint.Style.FILL;paint.color=col(accent)
 c.drawCircle(x+r*1.68f*cos(a).toFloat(),y+r*1.68f*sin(a).toFloat(),2.9f,paint)
 if(page=="weather"&&dark){
 stroke("87E7FF",1.8f)
 val cloud=Path();cloud.moveTo(x-r*1.75f,y);cloud.cubicTo(x-r*2,y-r*.72f,x-r*1.3f,y-r,x-r,y-r*.6f)
 cloud.cubicTo(x-r*.45f,y-r*1.65f,x+r*.6f,y-r*1.35f,x+r*.79f,y-r*.6f)
 cloud.cubicTo(x+r*1.65f,y-r*.8f,x+r*2,y,x+r,y);cloud.close();c.drawPath(cloud,paint)
 }else{
 if(dark)stroke(accent,1.8f) else gradient(y-r,y+r,if(night)"F6F7EA" else "FFFBD8",if(night)"929EE8" else "FF9461")
 c.drawCircle(x,y,r,paint)
 if(!dark&&!night){
 for(i in 1..7){
 val dy=r*(.16f+i*.062f)
 val dx=sqrt(r*r-dy*dy)
 stroke("75E28768",.6f+i*.14f)
 c.drawLine(x-dx,y+dy,x+dx,y+dy,paint)
 }
 }
 if(!dark&&(wet||page=="weather"||page=="quote")){
 for(j in 0..18){
 val cx=w*((j*0.317+t*.002)%1.25-.12).toFloat()
 val cy=h*(.36f+.026f*(j%8)) + r*.17f*sin(j*5.0).toFloat()
 paint.reset();paint.shader=RadialGradient(cx,cy,r*1.35f,col(if(wet)"558BB2C8" else "32E6C6DD"),0,Shader.TileMode.CLAMP)
 c.save();c.scale(1f,.36f,cx,cy);c.drawCircle(cx,cy,r*1.35f,paint);c.restore()
 }
 }
 if(dark)for(i in 1..6){val dy=r*i*.09f;val dx=sqrt(r*r-dy*dy);stroke(accent,.8f);c.drawLine(x-dx,y+dy,x+dx,y+dy,paint)}
 }
 val palette=when{dark&&cool->listOf("79FFD8","46DCFF","879FFF","7755EF","5532C2")
 dark->listOf("FFA05E","FF6090","D957D5","8C7CFF","5548BB")
 night->listOf("75659B","4C4979","32305C","211C41","111630","080B1C")
 day->listOf("C2957A","8A7774","536474","294156","112A3B","081929")
 else->listOf("FF9E77","CF6067","8C3856","4B2147","191530","090C21")}
 for(n in 1..(if(dark)4 else 5)){
 val base=y+r*.53f+(n-1)*h*(if(wide).073f else if(dark).036f else .029f)
 val amp=h*(if(wide).081f else .033f)
 val path=Path();path.moveTo(-4f,h+20)
 val shift=t*(.09+wind.coerceIn(0,40)*.004)+n*4
 for(i in 0..160){val u=i/160.0
 val v=.62*sin(u*5.5+n*1.75+.14*cos(shift))+.36*sin(u*9.4+n+.2*sin(shift))+.035*sin(u*30+n*13)
 path.lineTo((u*(w+8)-4).toFloat(),base+amp*v.toFloat())}
 path.lineTo(w+4,h+20);path.close()
 if(dark){paint.reset();paint.color=Color.BLACK;c.drawPath(path,paint);stroke(palette[n-1],1.7f)}
 else gradient(base-amp,base+amp*1.55f,palette[n-1],palette[n])
 c.drawPath(path,paint)
 }
 if(wet){stroke("669CDDFF",.9f);for(j in 1..38){
 val xx=(j*83f)%w;val yy=((j*57+t*38)%(h*.25)).toFloat()+y-r
 c.drawLine(xx,yy,xx-2,yy+7,paint)}}
 if(!dark){gradient(0f,h,"54060413","16070917","73060614");c.drawRect(0f,0f,w,h,paint)}
 }

 var lastCheck=0L
 var slow=false
 var charging=false
 var battery=0
 var phase=0
 override fun onDraw(canvas:Canvas){
 super.onDraw(canvas)
 val tick=SystemClock.elapsedRealtime()
 val now=System.currentTimeMillis()
 val hour=fmt("H").toInt()
 if(lastCheck==0L||tick-lastCheck>10000){
 lastCheck=tick;charging=mgr.isCharging;battery=mgr.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
 val heat=if(Build.VERSION.SDK_INT>=29)power.currentThermalStatus else 0
 if(heat>=4||(!charging&&battery in 0..14&&pref.getBoolean("protect",true))){quit();return}
 slow=heat>=2||power.isPowerSaveMode
 dark=when(pref.getInt("style",0)){1->false;2->!charging;else->true}
 applyLight()
 }
 val s=pc
 val profile=s?.optJSONObject("display")
 val name=profile?.optString("person")?:pref.getString("name","Alex")!!
 val safe=profile?.optString("view") !in listOf("away","guest","art")
 val tasks=if(safe&&pref.getBoolean("tasks",false))pref.getStringSet("todos",emptySet())!!.sorted().toMutableList() else mutableListOf()
 val agenda=if(safe)events.toMutableList() else mutableListOf()
 val locked=(context is ChargingDisplay||dreamActive)&&context.getSystemService(android.app.KeyguardManager::class.java).isKeyguardLocked
 val reveal=!locked&&pref.getBoolean("details",false)
 if(safe&&s!=null&&pref.getBoolean("pcAgenda",false)){
 val ts=s.optJSONArray("tasks")?:JSONArray()
 for(i in 0 until min(ts.length(),8))tasks.add(ts.optJSONObject(i)?.optString("title","Task")?:"Task")
 val es=s.optJSONObject("calendar")?.optJSONArray("items")?:JSONArray()
 for(i in 0 until min(es.length(),8)){
 val e=es.optJSONObject(i)?:continue
 if(e.optLong("end")>now)agenda.add((if(e.has("day"))"All day" else fmt("h:mm a",e.optLong("start"))) to e.optString("title","Event"))
 }}
 val mail=if(!locked&&safe&&pref.getBoolean("pcMail",false))s?.optJSONObject("mail")?.optInt("count") else null
 val weather=s?.optJSONObject("weather")?:meteo
 val city=if(weather!=null&&weather===s?.optJSONObject("weather"))s.optJSONObject("place")?.optString("name")?:"Local" else pref.getString("city","Mumbai")!!
 val cur=weather?.optJSONObject("current")
 val stale=weather!=null&&now-weather.optLong("at")>3600000
 val code=cur?.optInt("weather_code")?:-1
 val wet=code>=51&&!stale
 val condition=when{stale->"Last known";code<0->"Offline";code>=95->"Thunderstorms";code>=71&&code<80->"Snow";wet->"Rain";code>=45->"Fog";code==3->"Overcast";code>=1->"Partly cloudy";else->"Clear"}
 val temp=if(cur==null)"—" else cur.optDouble("temperature_2m",0.0).roundToInt().toString()+"°"
 val wind=cur?.optDouble("wind_speed_10m",0.0)?.roundToInt()?:0
 val daily=weather?.optJSONObject("daily")
 val local=weather?.optString("timezone")?.let{TimeZone.getTimeZone(it)}?:zone
 val clock=SimpleDateFormat("yyyy-MM-dd'T'HH:mm",Locale.US).apply{timeZone=local}
 val rise=daily?.optJSONArray("sunrise")?.optString(0)?:""
 val set=daily?.optJSONArray("sunset")?.optString(0)?:""
 val date=clock.format(Date(now))
 val night=if(rise.isBlank()||stale)hour<6||hour>=19 else date<rise||date>=set
 val sun=if(date<rise)rise else if(date<set)set else daily?.optJSONArray("sunrise")?.optString(1)?:""
 val sunName=if(sun==set)"Sunset" else "Sunrise"
 val timeFmt=SimpleDateFormat("h:mm a",Locale.ENGLISH).apply{timeZone=local}
 val instant=runCatching{clock.parse(sun)!!}.getOrNull()
 val solar=if(instant==null||stale)"—" else timeFmt.format(instant)
 val remaining=((instant?.time?:now)-now)/60000
 val pages=mutableListOf("clock","hello")
 if(pref.getBoolean("quotes",true))pages.add("quote")
 if(cur!=null)pages.add("weather")
 if(solar!="—"&&remaining>=0)pages.add("solar")
 if(agenda.isNotEmpty()||tasks.isNotEmpty())pages.add("agenda")
 pages.add("brief")
 if(profile?.optString("view")=="away"){pages.clear();pages.add("clock")}
 available=pages.size
 val pace=pref.getInt("pace",3)*60000L
 if(!hold&&tick-turn>pace)advance(1)
 val page=pages[index%available]
 c=canvas;c.save()
 val wide=width>height
 val scale=if(wide)height/480f else width/400f
 w=width/scale;h=height/scale
 c.scale(scale,scale)
 if(page=="agenda")c.drawColor(if(dark)Color.BLACK else col("14121D"))
 else landscape(tick/1000.0,night,hour in 8..16,wet,page,wind)
 val drift=now/180000
 c.translate(4f*sin(drift*2.1).toFloat(),5f*cos(drift*1.6).toFloat())
 val left=w*.08f
 val maxW=if(wide)w*.54f else w*.84f
 val head=h*(if(wide).12f else .098f)
 val tint=when(page){"quote"->"DBABFF";"weather","brief"->"9AFFDC";else->"FFC497"}
 if(page=="agenda")text(fmt("EEE, d MMM"),left,head,17f,"C6C3CF") else {
 for(i in 0..11){paint.reset();paint.isAntiAlias=true;paint.color=col(cream)
 c.save();c.rotate(i*30f,left+10,head-5);c.drawOval(left+8.4f,head-16,left+11.6f,head-5,paint);c.restore()}
 text("L U M A",left+30,head,14f)
 }
 val nowText=fmt("h:mm a")
 val today=fmt("EEEE d MMMM")
 if(page!="clock")text(nowText,w-left,head,17f,maxWidth=125f,right=true) else{
 text(temp,w-left-110,head+2,26f,cream,thin,54f,true)
 text(city,w-left-102,head-6,15f,maxWidth=106f)
 text(condition,w-left-102,head+12,14f,maxWidth=106f)}
 val age=tick-entered
 val fade=min(1f,min(age/1300f,if(hold)1f else (pace-tick+turn)/1100f)).coerceAtLeast(0f)
 c.saveLayerAlpha(0f,0f,w,h,(255*fade).toInt())
 c.translate(0f,(1-fade)*12*direction)
 val y=h*(if(wide).295f else .226f)
 val greeting=when(hour){in 5..11->"Good morning";in 12..16->"Good afternoon";in 17..21->"Good evening";else->"Good night"}
 val seed=(now/pace).toInt()

 // All baselines use the same width-normalized text units.
 val unit=min(1f,h/(if(wide)480f else 650f))
 fun row(str:String,offset:Float,size:Float,color:String=cream,font:Typeface=plain)=
 text(str,left,y+offset*unit,size*unit,color,font,maxW)
 fun wrap(str:String,font:Typeface,size:Float):List<String>{
 val measure=Paint(Paint.ANTI_ALIAS_FLAG).apply{typeface=font;textSize=size*unit}
 val lines=mutableListOf<String>()
 var line=""
 for(word in str.trim().split(Regex("\\s+"))){
 val trial=if(line.isEmpty())word else "$line $word"
 if(line.isNotEmpty()&&measure.measureText(trial)>maxW-2){lines.add(line);line=word}
 else line=trial
 }
 lines.add(line)
 return lines
 }
 fun subtitle(str:String,offset:Float){
 wrap(str,plain,20f).take(3).forEachIndexed{i,l->row(l,offset+i*26f,20f)}
 }
 when(page){
 "clock","solar","weather"->{
 val clockPage=page=="clock"
 val value=when(page){"clock"->nowText;"solar"->solar;else->temp}
 row(if(clockPage)"$greeting, $name." else if(page=="solar")sunName else city,0f,if(clockPage)32f else 42f,if(clockPage)cream else tint,serif)
 val number=value.substringBefore(' ')
 val baseline=y+103f*unit
 text(number,left,baseline,100f*unit,if(page=="weather")tint else cream,thin,maxW-48)
 val dx=paint.measureText(number)
 text(value.substringAfter(' ',""),left+dx+7,baseline,17f)
 subtitle(when(page){"clock"->today;"solar"->"In "+(if(remaining>=60)"${remaining/60}h " else "")+"${remaining%60} min";else->"$condition  ·  Feels like "+cur!!.optDouble("apparent_temperature",0.0).roundToInt()+"°"},144f)
 }
 "agenda"->{
 // Keep the lower quarter clear, even on short displays.
 val paired=agenda.isNotEmpty()&&tasks.isNotEmpty()
 val columns=paired&&wide
 val sectionWidth=if(columns)w*.385f else min(w*.84f,530f)
 val start=if(columns)left else (w-sectionWidth)/2
 val top=h*(if(columns||!paired).305f else .226f)
 val step=min(51f,h*.082f)
 val heading=Typeface.create("sans-serif-medium",Typeface.NORMAL)
 val titleSize=min(20f,step*.52f)
 val labelPaint=android.text.TextPaint(Paint.ANTI_ALIAS_FLAG).apply{
 typeface=plain;textSize=titleSize
 }
 fun item(title:String,x:Float,baseline:Float,space:Float){
 val clean=title.replace(Regex("\\s+")," ").trim()
 val fit=android.text.TextUtils.ellipsize(clean,labelPaint,space,android.text.TextUtils.TruncateAt.END)
 text(fit.toString(),x,baseline,titleSize,cream,plain,space)
 }
 fun pos(count:Int)=if(count>2)((now/60000*2)%count).toInt() else 0
 if(agenda.isNotEmpty()){
 text("Calendar",start,top,27f,"FFD1AA",heading,sectionWidth)
 val indent=min(95f,sectionWidth*.36f)
 repeat(min(2,agenda.size)){i->
 val (at,title)=agenda[(pos(agenda.size)+i)%agenda.size]
 val line=top+step*(i+1)
 text(at,start,line,17f,"C6C3CF",plain,indent-10)
 item(if(reveal)title else "Busy",start+indent,line,sectionWidth-indent)
 }
 }
 if(tasks.isNotEmpty()){
 val x=if(columns)w*.535f else start
 val base=if(paired&&!columns)top+step*3.36f else top
 text("Tasks",x,base,27f,"D2C4F5",heading,sectionWidth)
 repeat(min(2,tasks.size)){i->
 val line=base+step*(i+1)
 stroke("B7AEC8",1.35f)
 c.drawCircle(x+7,line-titleSize*.36f,6f,paint)
 item(if(reveal)tasks[(pos(tasks.size)+i)%tasks.size] else "Private reminder",x+26,line,sectionWidth-26)
 }
 }
 }
 "brief"->{
 row("Your "+(if(hour<12)"morning" else if(hour<17)"afternoon" else "evening")+",",0f,43f,tint,serif)
 row("$name.",49f,43f,tint,serif)
 val lines=listOfNotNull(mail?.let{"$it unread emails"},if(cur!=null)"$condition  ·  $temp outside" else null,if(solar!="—")"$sunName at $solar" else null,if(charging)"Charging  ·  $battery%" else "Battery  ·  $battery%")
 lines.take(3).forEachIndexed{i,line->row(line,98f+i*32f,20f)}
 }
 "quote"->{
 row("A   M O M E N T   T O   P A U S E",-40f,14f,tint)
 val saying=quotes[(seed/pages.size+fmt("D").toInt())%quotes.size]
 var size=40f
 var lines=wrap(saying,serif,size)
 while(lines.size>4&&size>30f){size-=1f;lines=wrap(saying,serif,size)}
 lines.forEachIndexed{i,l->row(l,i*size*1.16f,size,if(i==lines.lastIndex)tint else cream,serif)}
 }
 else->{
 val options=mutableListOf("Hello there" to "What’s one small thing worth remembering today?",
 "Happy "+fmt("EEEE") to "What song fits the light right now?")
 if(night)options.add("Slow down" to "Which moment would you replay today?")
 if(hour<12)options.add("First things first" to "Give today a title before it gets going.")
 if(charging)options.add("Time to recharge" to "Your phone’s at $battery%. How about you?")
 if(fmt("EEE")=="Fri"&&hour>=16)options.add("Almost there" to "What will you play to open the weekend?")
 val pair=when{wet->"Listen closely" to "Rain in $city. What does it sound like?"
 solar!="—"&&remaining in 1..50->"Look outside" to "$sunName in $remaining minutes."
 else->options[(seed+seed/pages.size)%options.size]}
 row(pair.first+",",0f,44f,cream,serif);row("$name.",50f,44f,tint,serif)
 subtitle(pair.second,99f)}
 }
 c.restore()
 if(hold)text("Ⅱ",w*.49f,head,14f)
 c.restore()
 postInvalidateDelayed(if((fade<1||(!hold&&pace-tick+turn<2300))&&!slow)33L else if(slow)3000L else if(dark||page=="agenda")1000L else 100L)
 }
}
