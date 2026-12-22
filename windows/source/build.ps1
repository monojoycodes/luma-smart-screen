$ErrorActionPreference='Stop'
Push-Location "$PSScriptRoot/.."
try{
& "$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /target:winexe /platform:x64 /out:"Luma Settings.exe" /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Web.Extensions.dll /r:Microsoft.Web.WebView2.Core.dll /r:Microsoft.Web.WebView2.WinForms.dll source\Luma.cs
if($LASTEXITCODE){throw 'Compilation failed'}
Copy-Item 'Luma Settings.exe' Luma.scr -Force
}finally{Pop-Location}
