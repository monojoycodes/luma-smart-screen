using System;
using System.IO;
using System.Drawing;
using System.Diagnostics;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Runtime.InteropServices;
using Microsoft.Win32;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Collections.Generic;

static class Luma {
 public static string Root=AppDomain.CurrentDomain.BaseDirectory;
 public static string Saver=Path.Combine(Root,"Luma.scr");
 const string desktop=@"Control Panel\Desktop",key=@"Software\LumaDisplay\ScreenSaver";
 [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
 [DllImport("user32.dll",SetLastError=true)] static extern bool SystemParametersInfo(uint action,uint param,IntPtr value,uint flags);
 static void Set(uint action,int n){
  if(!SystemParametersInfo(action,(uint)n,IntPtr.Zero,3))throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
 }
 static int Number(RegistryKey k,string field,int fallback){
  int n;return Int32.TryParse(Convert.ToString(k.GetValue(field)),out n)?n:fallback;
 }
 static bool Ours(RegistryKey d){return String.Equals(Convert.ToString(d.GetValue("SCRNSAVE.EXE")),Saver,StringComparison.OrdinalIgnoreCase);}
 static void Configure(bool enable,int minutes){
  if(enable)CoreWebView2Environment.GetAvailableBrowserVersionString();
  using(var d=Registry.CurrentUser.OpenSubKey(desktop,true))
  using(var old=Registry.CurrentUser.CreateSubKey(key)){
   if(!enable&&!Ours(d))return;
   if(enable&&!Ours(d)){
    old.SetValue("File",Convert.ToString(d.GetValue("SCRNSAVE.EXE","")));
    old.SetValue("Wait",Number(d,"ScreenSaveTimeOut",600));
    old.SetValue("Enabled",Number(d,"ScreenSaveActive",0));
    old.SetValue("Owner",Saver);
   }
   if(enable){
    if(!File.Exists(Saver))throw new Exception("Extract the complete Luma folder first.");
    d.SetValue("SCRNSAVE.EXE",Saver);
    Set(15,minutes*60); Set(17,1);
   }else{
    bool restore=String.Equals(Convert.ToString(old.GetValue("Owner")),Saver,StringComparison.OrdinalIgnoreCase);
    string previous=restore?Convert.ToString(old.GetValue("File","")):"";
    if(previous.Length>0)d.SetValue("SCRNSAVE.EXE",previous);
    else d.DeleteValue("SCRNSAVE.EXE",false);
    if(restore)Set(15,Number(old,"Wait",600));
    Set(17,restore?Number(old,"Enabled",0):0);
   }
  }
 }
 static void Launch(string name,string args=""){Process.Start(new ProcessStartInfo(name,args){UseShellExecute=true,WorkingDirectory=Root});}
 [STAThread] public static int Main(string[] args){
  SetProcessDPIAware(); Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
  string cmd=args.Length==0?"":args[0].ToLowerInvariant();
  if(cmd.StartsWith("/p")||cmd.StartsWith("-p"))return 0;
  if(cmd=="/s"||cmd=="-s"||cmd=="/test"||cmd=="/check"){
   bool check=cmd=="/check";
   if(!check)Cursor.Hide();
   try{Application.Run(new Display(check));}finally{if(!check)Cursor.Show();}
   return Environment.ExitCode;
  }
  var f=new Form{Text="Luma   /   Screen saver",ClientSize=new Size(540,505),StartPosition=FormStartPosition.CenterScreen,
   BackColor=Color.FromArgb(20,18,36),ForeColor=Color.White,Font=new Font("Segoe UI",11),FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false};
  var title=new Label{Text="Luma",Font=new Font("Georgia",26,FontStyle.Italic),Location=new Point(28,17),AutoSize=true};
  var status=new Label{Location=new Point(32,78),Size=new Size(465,28)};
  var wait=new NumericUpDown{Minimum=1,Maximum=120,Value=5,Location=new Point(340,121),Width=130};
  var caption=new Label{Text="Idle time (minutes)",Location=new Point(32,123),AutoSize=true};
  f.Controls.AddRange(new Control[]{title,status,wait,caption});
  Func<string,int,int,int,Button> button=(text,x,y,w)=>{
   var b=new Button{Text=text,Location=new Point(x,y),Size=new Size(w,46),FlatStyle=FlatStyle.Flat,BackColor=Color.FromArgb(50,46,75),ForeColor=Color.White};
   b.FlatAppearance.BorderSize=0;f.Controls.Add(b);return b;};
  var on=button("Turn on",32,174,229);var off=button("Turn off",273,174,229);
  var preview=button("Preview Luma",32,233,229);var options=button("Windows settings",273,233,229);
  var note=new Label{Text="Win + L locks Windows immediately. For a matching static lock screen, choose Picture and browse to Luma Sunset.jpg.",Location=new Point(32,311),Size=new Size(474,88)};
  f.Controls.Add(note);
  var image=button("Show picture",32,405,229);var lockPage=button("Lock screen settings",273,405,229);
  Action update=()=>{
   using(var d=Registry.CurrentUser.OpenSubKey(desktop)){
    bool active=Ours(d)&&Number(d,"ScreenSaveActive",0)==1;
    int n=Number(d,"ScreenSaveTimeOut",600);
    if(active)wait.Value=Math.Max(1,Math.Min(120,n/60));
    status.Text=active?"ON    •    Luma starts after "+n/60+" minutes":"OFF    •    Luma screen saver";
    status.ForeColor=active?Color.Aquamarine:Color.PeachPuff;
    on.Text=active?"Save interval":"Turn on";off.Enabled=Ours(d);
    on.BackColor=Color.PeachPuff;on.ForeColor=Color.Black;
   }};
  Action<bool> apply=(v)=>{try{Configure(v,(int)wait.Value);}catch(Exception ex){MessageBox.Show(ex.Message);}update();};
  on.Click+=(s,e)=>apply(true);off.Click+=(s,e)=>apply(false);
  preview.Click+=(s,e)=>Process.Start(new ProcessStartInfo(Saver,"/test"){UseShellExecute=false,WorkingDirectory=Root});
  options.Click+=(s,e)=>Launch("control.exe","desk.cpl,,@screensaver");
  lockPage.Click+=(s,e)=>Launch("ms-settings:lockscreen");
  image.Click+=(s,e)=>Launch("explorer.exe","/select,\""+Path.Combine(Root,"Luma Sunset.jpg")+"\"");
  update();Application.Run(f);return 0;
 }
}
class Display:Form{
 [StructLayout(LayoutKind.Sequential)] struct Info{public uint size,tick;}
 [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref Info input);
 static uint Last(){var a=new Info{size=8};GetLastInputInfo(ref a);return a.tick;}
 WebView2 web=new WebView2();
 bool check;uint start;Timer timer=new Timer{Interval=100};int ticks;
 public Display(bool test){
  check=test;FormBorderStyle=FormBorderStyle.None;ShowInTaskbar=false;StartPosition=FormStartPosition.Manual;
  Bounds=check?new Rectangle(-4000,-3000,1280,720):Screen.PrimaryScreen.Bounds;
  TopMost=!check;BackColor=Color.Black;web.Dock=DockStyle.Fill;web.DefaultBackgroundColor=Color.Black;Controls.Add(web);
  if(check){Opacity=0;Environment.ExitCode=1;}
  timer.Tick+=(s,e)=>{ticks++;if(check){if(ticks>220)Close();}else if(Last()!=start)Close();};
  Shown+=Begin;
  FormClosed+=(s,e)=>{timer.Stop();foreach(Form child in OwnedForms)child.Close();};
 }
 static string State(){
  var json=new JavaScriptSerializer();
  var state=new Dictionary<string,object>();
  string person="Friend";
  try{
   var cfg=json.Deserialize<Dictionary<string,object>>(File.ReadAllText(Path.Combine(Luma.Root,"app/.private/settings.json")));
   if(cfg.ContainsKey("display"))person=Convert.ToString(((Dictionary<string,object>)cfg["display"])["person"]);
  }catch{}
  try{
   var met=json.Deserialize<Dictionary<string,object>>(File.ReadAllText(Path.Combine(Luma.Root,"app/.private/weather.json")));
   state["place"]=met["place"];state["weather"]=met["weather"];
  }catch{state["place"]=new{name="",timezone="UTC",latitude=0,longitude=0};}
  state["local"]=false;state["until"]=0;state["tasks"]=new string[0];state["failed"]=new{weather=false};
  state["display"]=new{person=person,program="mix",theme="calm",view="",seconds=180,textSeconds=120,includeQuotes=true};
  return json.Serialize(state);
 }
 async void Begin(object sender,EventArgs e){
  start=Last();timer.Start();
  if(!check)foreach(var monitor in Screen.AllScreens)if(!monitor.Primary){
   var blank=new Form{BackColor=Color.Black,StartPosition=FormStartPosition.Manual,FormBorderStyle=FormBorderStyle.None,Bounds=monitor.Bounds,ShowInTaskbar=false,TopMost=true};
   blank.Show(this);
  }
  try{
   string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LumaDisplay","WebView");
   var env=await CoreWebView2Environment.CreateAsync(null,profile);
   if(IsDisposed)return;
   await web.EnsureCoreWebView2Async(env);
   if(IsDisposed)return;
   var core=web.CoreWebView2;
   core.Settings.AreDevToolsEnabled=false;core.Settings.AreDefaultContextMenusEnabled=false;core.Settings.AreBrowserAcceleratorKeysEnabled=false;
   core.Settings.IsStatusBarEnabled=false;core.Settings.IsWebMessageEnabled=false;
   core.NewWindowRequested+=(s,a)=>a.Handled=true;
   core.NavigationStarting+=(s,a)=>a.Cancel=a.Uri!="https://luma.local/index.html";
   core.SetVirtualHostNameToFolderMapping("luma.local",Path.Combine(Luma.Root,"app/public"),CoreWebView2HostResourceAccessKind.Deny);
   string script=@"const snapshot="+State()+@";
   if(snapshot.weather && Date.now()-snapshot.weather.at>3600000) delete snapshot.weather; if(!snapshot.weather){snapshot.place.timezone=Intl.DateTimeFormat().resolvedOptions().timeZone;snapshot.failed.weather=true;}
   window.fetch=async function(path){if(path!='/state')throw Error('Offline');return new Response(JSON.stringify(snapshot))};
   document.addEventListener('DOMContentLoaded',()=>{
   const s=document.createElement('style');s.textContent='body,*{cursor:none!important}#settings,#expand,#dots,#backPage,#nextPage,#stale{display:none!important}'+(!snapshot.weather?'#weather{display:none!important}':'');document.head.appendChild(s);
   });";
   await core.AddScriptToExecuteOnDocumentCreatedAsync(script);
   if(check)core.NavigationCompleted+=async(s,a)=>{
    await System.Threading.Tasks.Task.Delay(2200);
    if(IsDisposed)return;
    var ok=await core.ExecuteScriptAsync("!!(window.data && !document.getElementById('screen').hidden && document.getElementById('time').textContent.includes(':'))");
    if(ok=="true")Environment.ExitCode=0;Close();
   };
   core.Navigate("https://luma.local/index.html");
  }catch(Exception problem){if(check)File.WriteAllText(Path.Combine(Luma.Root,"check.log"),problem.ToString());if(!IsDisposed)Close();}
 }
}
