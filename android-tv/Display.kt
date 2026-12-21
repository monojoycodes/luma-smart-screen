package studio.luma.tv
import android.content.*
import android.webkit.*
import android.net.Uri
import android.view.*
import org.json.*
import java.util.concurrent.*

private const val origin="https://appassets.androidplatform.net"
class Panel(ctx:Context, val openSettings:()->Unit):WebView(ctx){
 private val config=ctx.prefs()
 private val pool=Executors.newScheduledThreadPool(2)
 private val place=JSONObject(config.getString("place",null)?: """{"name":"Mumbai","latitude":19.0760,"longitude":72.8777,"timezone":"Asia/Kolkata"}""")
 private val start=System.currentTimeMillis()
 @Volatile private var weather=config.getString("weather",null)
 @Volatile private var shared:String?=null
 @Volatile private var closed=false
 private fun state():String{
 shared?.let{return it}
 val display=JSONObject().put("person",config.getString("name","Alex")).put("program","mix")
 .put("theme","calm").put("seconds",180).put("textSeconds",120).put("started",start)
 .put("includeQuotes",true).put("view","")
 val s=JSONObject().put("place",place).put("display",display).put("local",false)
 .put("serverNow",System.currentTimeMillis()).put("tasks",JSONArray()).put("until",0)
 .put("failed",JSONObject().put("weather",weather==null)).put("connected",false)
 weather?.let{s.put("weather",JSONObject(it))}
 return s.toString()
 }
 private fun forecast(){
 val url="https://api.open-meteo.com/v1/forecast?latitude="+place.getDouble("latitude")+
 "&longitude="+place.getDouble("longitude")+"&timezone="+Uri.encode(place.getString("timezone"))+
 "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m,cloud_cover"+
 "&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,precipitation_probability_max"+
 "&hourly=cloud_cover,wind_speed_10m,weather_code,temperature_2m,precipitation_probability&forecast_days=2"
 val result=request(url).first
 result.getJSONObject("current");result.getJSONObject("daily");result.getJSONObject("hourly")
 val body=result.put("at",System.currentTimeMillis()).toString()
 if(!closed){weather=body;config.edit().putString("weather",body).apply()}
 }
 private fun sync(){
 val cookie=config.getString("token",null)?:return
 val ip=config.getString("host","")
 val pc=request("http://$ip:4317/state",cookie=cookie).first
 if(pc.optBoolean("pair")){
 if(config.getString("token",null)==cookie)config.edit().remove("token").apply()
 shared=null;return
 }
 require(!pc.optBoolean("local")&&pc.has("place"))
 pc.remove("slides")
 pc.put("received",System.currentTimeMillis())
 shared=pc.toString()
 }
 private fun fail()=WebResourceResponse("text/plain","utf-8",404,"Not found",emptyMap(),"".byteInputStream())
 init{
 setBackgroundColor(android.graphics.Color.BLACK)
 settings.javaScriptEnabled=true
 settings.domStorageEnabled=true
 settings.allowFileAccess=false
 settings.allowContentAccess=false
 settings.cacheMode=WebSettings.LOAD_NO_CACHE
 settings.setSupportZoom(false)
 isVerticalScrollBarEnabled=false;isHorizontalScrollBarEnabled=false
 webViewClient=object:WebViewClient(){
 override fun shouldOverrideUrlLoading(v:WebView,r:WebResourceRequest):Boolean{
 if(!closed&&r.isForMainFrame&&r.url.toString()==origin+"/preferences")openSettings()
 return true
 }
 override fun shouldInterceptRequest(v:WebView,r:WebResourceRequest):WebResourceResponse{
 val u=r.url
 if(closed||u.scheme!="https"||u.authority!="appassets.androidplatform.net"||r.method!="GET")return fail()
 val file=when(val path=u.path){
 "/"->"index.html"
 "/state"->return WebResourceResponse("application/json","utf-8",state().byteInputStream())
 "/style.css","/app.js","/engine.js","/scene.js","/tools.js"->path!!.drop(1)
 else->return fail()
 }
 val mime=when(file.substringAfterLast('.')){"js"->"text/javascript";"css"->"text/css";else->"text/html"}
 return WebResourceResponse(mime,"utf-8",ctx.assets.open(file))
 }
 }
 pool.scheduleWithFixedDelay({runCatching{sync()}.onFailure{shared=null};Unit},0,6,TimeUnit.SECONDS)
 pool.scheduleWithFixedDelay({runCatching{
 if(shared==null&&System.currentTimeMillis()-(weather?.let{JSONObject(it).optLong("at")}?:0)>900000)forecast()
 };Unit},0,60,TimeUnit.SECONDS)
 loadUrl(origin+"/")
 }
 fun press(code:Int){
 if(!closed)evaluateJavascript("window.tvPress && tvPress($code)",null)
 }
 fun dispose(){closed=true;pool.shutdownNow();stopLoading();(parent as? ViewGroup)?.removeView(this);destroy()}
}
