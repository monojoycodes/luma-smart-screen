package studio.luma.tv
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
 private var screen:Panel?=null
 override fun onCreate(b:Bundle?){
 super.onCreate(b)
 if(Build.VERSION.SDK_INT>=33)onBackInvokedDispatcher.registerOnBackInvokedCallback(0){handleBack()}
 window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or WindowManager.LayoutParams.FLAG_SECURE)
 if(!prefs().contains("name")&&b==null)settings()
 }
 private fun settings(){startActivity(Intent(this,Setup::class.java))}
 override fun onResume(){
 super.onResume()
 if(screen==null){
 val view=Panel(this){settings()}
 screen=view;setContentView(view)
 }
 screen?.onResume()
 }
 override fun onPause(){screen?.onPause();super.onPause()}
 override fun onStop(){release();super.onStop()}
 private fun release(){val v=screen?:return;screen=null;setContentView(View(this));v.dispose()}
 override fun onDestroy(){release();super.onDestroy()}
 @Suppress("DEPRECATION")
 override fun onBackPressed(){handleBack()}
 private fun handleBack(){
 val v=screen?:return finish()
 v.evaluateJavascript("typeof mode!=='undefined' && (!!mode || currentPage==='agenda')"){result->
 if(result=="true")v.press(27) else finish()
 }
 }
 override fun dispatchKeyEvent(e:KeyEvent):Boolean{
 val code=when(e.keyCode){
 KeyEvent.KEYCODE_DPAD_UP->38
 KeyEvent.KEYCODE_DPAD_DOWN->40
 KeyEvent.KEYCODE_DPAD_LEFT->37
 KeyEvent.KEYCODE_DPAD_RIGHT->39
 KeyEvent.KEYCODE_ENTER,KeyEvent.KEYCODE_DPAD_CENTER,KeyEvent.KEYCODE_NUMPAD_ENTER->13
 KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE->32
 KeyEvent.KEYCODE_MENU->1
 else->return super.dispatchKeyEvent(e)
 }
 if(e.action==KeyEvent.ACTION_DOWN&&(e.repeatCount==0||code in 37..40)){
 if(code==1)settings() else screen?.press(code)
 }
 return true
 }
}
class Ambient:DreamService(){
 private var display:Panel?=null
 override fun onAttachedToWindow(){
 super.onAttachedToWindow()
 isInteractive=false;isFullscreen=true;isScreenBright=true
 window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
 val v=Panel(this){}
 display=v;setContentView(v)
 }
 override fun onDetachedFromWindow(){
 val v=display;display=null
 super.onDetachedFromWindow()
 v?.dispose()
 }
}
class Setup:Activity(){
 val p by lazy{prefs()}
 fun dp(v:Int)=(v*resources.displayMetrics.density).toInt()
 override fun onCreate(b:Bundle?){
 super.onCreate(b)
 window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
 val box=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setPadding(dp(40),dp(26),dp(40),dp(56))}
 val scroll=ScrollView(this).apply{setBackgroundColor(col("100F21"));addView(box)}
 setContentView(scroll)
 fun add(v:View){box.addView(v,LinearLayout.LayoutParams(-1,-2).apply{bottomMargin=dp(10)})}
 fun label(s:String,size:Int=17)=TextView(this).apply{
 text=s;textSize=size.toFloat();setTextColor(col(if(size>20)"FFD3AD" else "E2DBEB"))
 if(size>25)typeface=Typeface.create("serif",Typeface.ITALIC)
 add(this)
 }
 fun button(title:String,f:()->Unit)=Button(this).apply{
 text=title;isAllCaps=false;textSize=18f
 fun style(active:Boolean){
 setTextColor(col(if(active)"19152C" else "FFEFDE"))
 background=GradientDrawable().apply{cornerRadius=dp(12).toFloat();setColor(col(if(active)"FFDBC0" else "302941"))}
 }
 style(false);setOnFocusChangeListener{_,v->style(v)}
 setOnClickListener{f()};add(this)
 }
 fun field(key:String,h:String)=EditText(this).apply{
 setSingleLine();hint=h;setText(p.getString(key,""));setTextColor(Color.WHITE);setHintTextColor(col("C5C1D3"));add(this)
 }
 label("✳    L U M A    /    TV")
 label("Your ambient display",34)
 label("Left and right change screens. Press OK for modes, weather and quotes. Back exits. You can use Luma without a computer.")
 lateinit var name:EditText
 val launch=button("Start Luma   →"){
 p.edit().putString("name",name.text.toString().trim().take(24).ifBlank{"Alex"}).apply();finish()
 }
 name=field("name","Your name")
 if(name.text.isBlank())name.setText("Alex")
 label("Weather location",22)
 val city=field("city","Mumbai, Maharashtra")
 val note=label("Select a city for local weather and time.")
 button("Find city"){
 val q=city.text.toString().trim()
 if(q.isNotBlank())thread{
 try{
 val a=request("https://geocoding-api.open-meteo.com/v1/search?count=6&name="+URLEncoder.encode(q,"UTF-8")).first.getJSONArray("results")
 val places=(0 until a.length()).map{a.getJSONObject(it)}
 runOnUiThread{if(!isFinishing&&!isDestroyed)AlertDialog.Builder(this).setItems(places.map{listOf(it.optString("name"),it.optString("admin1"),it.optString("country")).joinToString(", ")}.toTypedArray()){_,i->
 val o=places[i];city.setText(o.getString("name"))
 p.edit().putString("city",o.getString("name")).putString("place",o.toString()).remove("weather").apply()
 note.text="Weather location saved."
 }.show()}
 }catch(e:Exception){runOnUiThread{note.text="No results. Check spelling or connection."}}
 }}
 button("Android TV screen saver settings"){
 try{startActivity(Intent("android.settings.DREAM_SETTINGS"))}catch(e:Exception){startActivity(Intent(Settings.ACTION_SETTINGS))}
 }
 label("Optional PC pairing",23)
 label("Select Pair TV on your PC. Use a trusted private network only. Local HTTP is unencrypted. A linked PC controls this profile and shares its permitted agenda and briefing.")
 val host=field("host","PC address, e.g. 192.168.1.20")
 val pin=field("pin","Six-digit code").apply{inputType=android.text.InputType.TYPE_CLASS_NUMBER}
 val status=label(if(p.contains("token"))"Paired" else "Standalone")
 button("Pair with PC"){
 val parts=host.text.toString().trim().removePrefix("http://").removeSuffix(":4317").split('.').map{it.toIntOrNull()?:-1}
 val code=pin.text.toString()
 if(parts.size!=4||parts.any{it !in 0..255}||!(parts[0]==10||parts[0]==192&&parts[1]==168||parts[0]==172&&parts[1] in 16..31)||!code.matches(Regex("[0-9]{6}")))status.text="Use a private IPv4 address and six digits."
 else thread{
 try{
 val ip=parts.joinToString(".")
 val cookie=request("http://$ip:4317/pair",JSONObject().put("code",code).toString()).second
 require(cookie.matches(Regex("luma=[0-9a-f]{32,80}")))
 runOnUiThread{if(!isFinishing&&!isDestroyed){
 p.edit().putString("host",ip).putString("token",cookie).apply()
 pin.setText("");status.text="Paired. Press Start Luma to sync."
 }}
 }catch(e:Exception){runOnUiThread{status.text="Check your IP, Wi-Fi and PIN."}}
 }}
 button("Forget PC"){p.edit().remove("host").remove("token").apply();host.setText("");status.text="Standalone"}
 button("Start Luma   →"){launch.performClick()}
 launch.requestFocus()
 }
}
