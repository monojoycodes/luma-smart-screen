package studio.luma.ambient
import android.app.*
import android.content.*
import android.graphics.*
import android.graphics.drawable.GradientDrawable
import android.os.*
import android.view.*
import android.widget.*
import android.service.dreams.DreamService
import android.provider.*
import org.json.*
import java.net.*
import java.util.*
import kotlin.concurrent.thread

fun Context.prefs()=getSharedPreferences("house",Context.MODE_PRIVATE)
fun col(s:String)=Color.parseColor("#"+s)
fun request(url:String,body:String?=null,cookie:String?=null):Pair<JSONObject,String>{
 val c=URL(url).openConnection() as HttpURLConnection
 try{
 c.connectTimeout=8000;c.readTimeout=12000;c.instanceFollowRedirects=false
 if(cookie!=null)c.setRequestProperty("Cookie",cookie)
 if(body!=null){
 c.doOutput=true;c.setRequestProperty("Origin",url.substringBeforeLast("/"))
 c.setRequestProperty("Content-Type","application/json")
 c.outputStream.use{it.write(body.toByteArray())}
 }
 require(c.responseCode==200)
 return JSONObject(c.inputStream.bufferedReader().use{it.readText()}) to (c.getHeaderField("Set-Cookie")?.substringBefore(";")?:"")
 }finally{c.disconnect()}
}
class Main:Activity(){
 val p by lazy{prefs()}
 lateinit var box:LinearLayout
 fun dp(n:Int)=(n*resources.displayMetrics.density).toInt()
 fun msg(s:String)=Toast.makeText(this,s,Toast.LENGTH_LONG).show()
 fun add(v:View){box.addView(v,LinearLayout.LayoutParams(-1,-2).apply{bottomMargin=dp(12)})}
 fun label(s:String,size:Int=15,ink:String="CECADA")=TextView(this).apply{
 text=s;textSize=size.toFloat();setTextColor(col(ink))
 if(size>26)typeface=Typeface.create("serif",Typeface.ITALIC)
 if(size==13){letterSpacing=.15f;setPadding(0,dp(14),0,0)}
 add(this)
 }
 fun field(key:String,hintText:String)=EditText(this).apply{
 setSingleLine();hint=hintText;setText(p.getString(key,""));setTextColor(Color.WHITE);setHintTextColor(col("A09AAE"));add(this)
 }
 fun button(s:String,primary:Boolean=false,act:()->Unit)=Button(this).apply{
 text=s;isAllCaps=false;textSize=16f;setTextColor(col(if(primary)"191425" else "FFF1DE"))
 background=GradientDrawable().apply{cornerRadius=dp(20).toFloat();setColor(col(if(primary)"FFD6AF" else "28253C"))}
 setOnClickListener{act()};add(this)
 }
 fun toggle(key:String,title:String,default:Boolean=false)=Switch(this).apply{
 text=title;textSize=16f;minHeight=dp(44);isChecked=p.getBoolean(key,default)
 setOnCheckedChangeListener{_,v->p.edit().putBoolean(key,v).apply()};add(this)
 }
 override fun onCreate(b:Bundle?){
 super.onCreate(b)
 box=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setPadding(dp(24),dp(52),dp(24),dp(56))}
 setContentView(ScrollView(this).apply{setBackgroundColor(col("100F1D"));addView(box)})
 label("✳   L U M A",17,"FFD6AF")
 label(if(p.contains("name"))"Welcome back." else "Meet Luma.",38,"FFF2DD")
 val name=field("name","Your first name");if(name.text.isBlank())name.setText("Alex")
 label("DISPLAY",13,"FFC998")
 val choices=RadioGroup(this).apply{orientation=RadioGroup.HORIZONTAL}
 listOf("Dark","Colour","Auto").forEachIndexed{i,s->
 choices.addView(RadioButton(this).apply{id=i+100;text=s},LinearLayout.LayoutParams(0,dp(52),1f))}
 choices.check(100+p.getInt("style",0));add(choices)
 choices.setOnCheckedChangeListener{_,id->p.edit().putInt("style",id-100).apply()}
 label("Auto uses Colour while charging and black outlines on battery. Swipe to browse. Tap to pause or resume. Double tap to leave.")
 fun save(){p.edit().putString("name",name.text.toString().trim().take(24).ifBlank{"Alex"}).apply()}
 button("Start Luma   →",true){save();startActivity(Intent(this,Show::class.java))}
 label("CHARGING",13,"FFC998")
 toggle("handoff","Fullscreen when charging and idle",true)
 label("Uses Android’s screen saver timer. Unplug or double tap to exit fullscreen. While locked, titles and mail counts stay hidden.")
 statusLine=label("")
 button("Android screen saver settings"){save()
 try{startActivity(Intent("android.settings.DREAM_SETTINGS"))}catch(e:Exception){msg("Find Screen saver in Display settings.");startActivity(Intent(Settings.ACTION_DISPLAY_SETTINGS))}}
 label("Select Luma and choose While charging. Let the display time out naturally. Availability depends on your phone.")
 val timing=listOf(1,3,5,10)
 val pace=label("Change screen every "+p.getInt("pace",3)+" min")
 button("Change interval"){AlertDialog.Builder(this).setItems(timing.map{"$it minutes"}.toTypedArray()){_,i->
 p.edit().putInt("pace",timing[i]).apply();pace.text="Change screen every "+timing[i]+" min"}.show()}
 val light=label("Display brightness · "+p.getInt("brightness",45)+"%")
 val slider=SeekBar(this).apply{
 min=10;max=85;progress=p.getInt("brightness",45)
 contentDescription="Luma display brightness"
 setOnSeekBarChangeListener(object:SeekBar.OnSeekBarChangeListener{
 override fun onProgressChanged(v:SeekBar,n:Int,user:Boolean){
 light.text="Display brightness · $n%"
 if(user)p.edit().putInt("brightness",n).apply()
 }
 override fun onStartTrackingTouch(v:SeekBar){}
 override fun onStopTrackingTouch(v:SeekBar){}
 })
 }
 add(slider)
 toggle("nightSoft","Lower brightness after 10 pm",false)
 toggle("protect","Exit below 15% on battery",true)
 toggle("quotes","Include quotes",true)
 label("WEATHER",13,"FFC998")
 val city=field("city","Mumbai, India")
 val status=label("Weather uses Open-Meteo. The clock follows your phone.")
 button("Find city"){
 val query=city.text.toString().trim()
 if(query.isNotEmpty()) thread{
 try{
 val arr=request("https://geocoding-api.open-meteo.com/v1/search?count=6&name="+URLEncoder.encode(query,"UTF-8")).first.getJSONArray("results")
 val places=(0 until arr.length()).map{arr.getJSONObject(it)}
 runOnUiThread{if(!isFinishing)AlertDialog.Builder(this).setItems(places.map{listOf(it.optString("name"),it.optString("admin1"),it.optString("country")).joinToString(", ")}.toTypedArray()){_,i->
 val o=places[i];city.setText(o.getString("name"))
 p.edit().putString("city",o.getString("name")).putString("coords",o.getString("latitude")+","+o.getString("longitude")).remove("weather").apply()
 status.text="Weather location saved."}.show()}
 }catch(e:Exception){runOnUiThread{status.text="No results. Check spelling and connection."}}
 }}
 label("AGENDA",13,"FFC998")
 val cal=toggle("cal","Read device calendars")
 cal.setOnCheckedChangeListener{_,on->
 if(on&&checkSelfPermission(android.Manifest.permission.READ_CALENDAR)!=0){
 requestPermissions(arrayOf(android.Manifest.permission.READ_CALENDAR),42);cal.isChecked=false
 }else p.edit().putBoolean("cal",on).apply()}
 calendarSwitch=cal
 val taskSwitch=toggle("tasks","Show local reminders")
 toggle("details","Reveal titles on the display")
 label("Anyone nearby can see revealed titles, including while charging. Private events stay hidden.")
 val task=field("new","Add a reminder")
 val list=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL}
 fun populate(){
 list.removeAllViews()
 for(t in p.getStringSet("todos",emptySet())!!.sorted()){
 list.addView(Button(this).apply{text="○   $t";isAllCaps=false;setOnClickListener{
 AlertDialog.Builder(this@Main).setMessage("Complete this reminder?").setPositiveButton("Complete"){_,_->p.edit().putStringSet("todos",p.getStringSet("todos",emptySet())!!-t).apply();populate()}.setNegativeButton("Cancel",null).show()
 }})}}
 button("Add reminder"){
 val t=task.text.toString().trim().take(100)
 if(t.isNotEmpty()){p.edit().putStringSet("todos",p.getStringSet("todos",emptySet())!!+t).putBoolean("tasks",true).apply();taskSwitch.isChecked=true;task.setText("");populate();msg("Saved")}}
 add(list);populate()
 label("LINK DESKTOP   ·   OPTIONAL",13,"FFC998")
 label("On a trusted private Wi-Fi network only. Pair TV in Luma on your PC gives you a PIN. Pairing uses local HTTP without encryption. The PC shares its display profile and permitted agenda and mail summaries.")
 val host=field("host","PC address, e.g. 192.168.1.20")
 val pin=field("pin","Six-digit PIN")
 val linked=label(if(p.contains("cookie"))"Paired" else "Standalone")
 button("Pair with PC"){
 val ip=host.text.toString().trim().removePrefix("http://").removeSuffix(":4317")
 val oct=ip.split('.').map{it.toIntOrNull()?:-1}
 val code=pin.text.toString()
 if(oct.size!=4||oct.any{it !in 0..255}||!(oct[0]==10||oct[0]==192&&oct[1]==168||oct[0]==172&&oct[1] in 16..31)||!code.matches(Regex("[0-9]{6}")))msg("Enter a private IPv4 address and six digits.")
 else thread{
 try{val addr=oct.joinToString(".")
 val key=request("http://$addr:4317/pair",JSONObject().put("code",code).toString()).second
 require(key.startsWith("luma="))
 p.edit().putString("host",addr).putString("cookie",key).apply()
 runOnUiThread{pin.setText("");linked.text="Paired with $addr"}
 }catch(e:Exception){runOnUiThread{linked.text="Check address, Wi-Fi and PIN."}}}}
 toggle("pcAgenda","Show PC calendar and tasks")
 toggle("pcMail","Show PC mail counts")
 button("Forget PC"){p.edit().remove("cookie").remove("host").apply();linked.text="Standalone";host.setText("")}
 button("Save profile"){save();msg("Saved")}
 }
 private lateinit var statusLine:TextView
 override fun onResume(){
 super.onResume()
 val result=p.getString("lastDream",null)
 statusLine.text=if(result==null)"Waiting for the first charging session" else "Last screen saver · "+result
 }
 lateinit var calendarSwitch:Switch
 override fun onRequestPermissionsResult(n:Int,a:Array<out String>,r:IntArray){
 super.onRequestPermissionsResult(n,a,r);if(n==42&&r.firstOrNull()==0)calendarSwitch.isChecked=true
 }
}
private fun Context.powerConnected():Boolean{
 val battery=registerReceiver(null,IntentFilter(Intent.ACTION_BATTERY_CHANGED))
 return (battery?.getIntExtra(BatteryManager.EXTRA_PLUGGED,0)?:0)!=0
}
private fun Context.recordDream(value:String){
 prefs().edit().putString("lastDream",value+" · "+android.text.format.DateFormat.getTimeFormat(this).format(Date())).apply()
}
open class Show:Activity(){
 override fun onCreate(b:Bundle?){super.onCreate(b)
 window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or WindowManager.LayoutParams.FLAG_SECURE)
 setContentView(DisplayView(this,window){finish()})
 }
}
// Separate task so an automatic session never brings the settings activity forward.
class ChargingDisplay:Show(){
 private val stopOnDisconnect=object:BroadcastReceiver(){
 override fun onReceive(context:Context,intent:Intent){
 if(intent.action==Intent.ACTION_POWER_DISCONNECTED||intent.action==Intent.ACTION_SCREEN_OFF)finish()
 }
 }
 override fun onCreate(b:Bundle?){
 super.onCreate(b)
 if(Build.VERSION.SDK_INT>=27)setShowWhenLocked(true)
 else @Suppress("DEPRECATION") window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED)
 val filter=IntentFilter(Intent.ACTION_POWER_DISCONNECTED).apply{addAction(Intent.ACTION_SCREEN_OFF)}
 if(Build.VERSION.SDK_INT>=33)registerReceiver(stopOnDisconnect,filter,Context.RECEIVER_NOT_EXPORTED)
 else registerReceiver(stopOnDisconnect,filter)
 }
 override fun onResume(){
 super.onResume()
 if(!powerConnected()||!prefs().getBoolean("handoff",true))finish()
 }
 override fun onWindowFocusChanged(hasFocus:Boolean){
 super.onWindowFocusChanged(hasFocus)
 if(hasFocus&&!isFinishing)recordDream("Fullscreen opened")
 }
 override fun onDestroy(){
 unregisterReceiver(stopOnDisconnect)
 super.onDestroy()
 }
}
class Saver:DreamService(){
 private var running=false
 private var started=false
 private var checks=0
 private val attempt=object:Runnable{
 override fun run(){
 val v=surface?:return
 if(!running||started||!prefs().getBoolean("handoff",true)||!powerConnected())return
 if(!v.isShown||v.windowVisibility!=View.VISIBLE){
 if(++checks<5)v.postDelayed(this,250)
 return
 }
 started=true
 // Do not finish the dream on request. A blocked launch can return silently.
 recordDream("Screen saver · fullscreen requested")
 try{
 startActivity(Intent(this@Saver,ChargingDisplay::class.java).addFlags(
 Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION or
 Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS))
 }catch(e:SecurityException){recordDream("Screen saver · fullscreen restricted")}
 catch(e:ActivityNotFoundException){recordDream("Screen saver · fullscreen unavailable")}
 }
 }
 override fun onDreamingStopped(){
 running=false
 surface?.removeCallbacks(attempt)
 super.onDreamingStopped()
 }
 private var surface:DisplayView?=null
 override fun onDreamingStarted(){
 super.onDreamingStarted()
 isScreenBright=true
 surface?.dreamStarted()
 running=true
 started=false
 checks=0
 recordDream("Android screen saver")
 if(prefs().getBoolean("handoff",true)&&powerConnected())surface?.postDelayed(attempt,500)
 }
 override fun onDetachedFromWindow(){
 surface?.removeCallbacks(attempt)
 surface=null
 super.onDetachedFromWindow()
 }
 override fun onAttachedToWindow(){super.onAttachedToWindow()
 isInteractive=false;isFullscreen=true;isScreenBright=true
 window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
 val display=DisplayView(this,window){finish()}
 display.applyLight(true)
 surface=display
 setContentView(display)
 }
}
