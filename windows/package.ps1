param([string]$RuntimeArchive,[string]$WebViewArchive)
$ErrorActionPreference='Stop'
$repo=Split-Path $PSScriptRoot
$stage=Join-Path ([IO.Path]::GetTempPath()) ("luma-"+[guid]::NewGuid())
$app="$stage/Luma/app"
$runtime='node-v24.24.0-win-x64'
New-Item -ItemType Directory -Path "$app/runtime" -Force | Out-Null
if(!$RuntimeArchive){
  $RuntimeArchive="$stage/runtime.zip"
  Invoke-WebRequest "https://nodejs.org/dist/v24.24.0/$runtime.zip" -OutFile $RuntimeArchive
}
if((Get-FileHash $RuntimeArchive).Hash -ne '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc'){throw 'Runtime checksum mismatch'}
$archive=[IO.Compression.ZipFile]::OpenRead((Resolve-Path $RuntimeArchive).Path)
try{
  foreach($file in 'node.exe','LICENSE'){
    [IO.Compression.ZipFileExtensions]::ExtractToFile($archive.GetEntry("$runtime/$file"),"$app/runtime/$file")
  }
}finally{$archive.Dispose()}
$version='1.0.3405.78'
if(!$WebViewArchive){
  $WebViewArchive="$stage/webview.zip"
  Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $WebViewArchive
}
if((Get-FileHash $WebViewArchive).Hash -ne 'D035807B2AABA871E8C014759626F566E96934E6CE6F0587056EE81D5228C373'){throw 'WebView2 checksum mismatch'}
$archive=[IO.Compression.ZipFile]::OpenRead((Resolve-Path $WebViewArchive).Path)
try{
  foreach($file in 'lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll','runtimes/win-x64/native/WebView2Loader.dll','LICENSE.txt','NOTICE.txt'){
    $name=Split-Path $file -Leaf
    if($name.EndsWith('.txt')){$name='WebView2-'+$name}
    [IO.Compression.ZipFileExtensions]::ExtractToFile($archive.GetEntry($file),"$stage/Luma/$name")
  }
}finally{$archive.Dispose()}
Copy-Item "$PSScriptRoot/Luma Sunset.jpg" "$stage/Luma"
New-Item -ItemType Directory "$stage/Luma/source" | Out-Null
Copy-Item "$PSScriptRoot/source/Luma.cs","$PSScriptRoot/source/build.ps1" "$stage/Luma/source"
& "$stage/Luma/source/build.ps1"
foreach($file in 'public','node_modules','calendar.mjs','google.mjs','inbox.mjs','server.mjs','setup.mjs','package.json','package-lock.json'){
  Copy-Item -LiteralPath "$repo/web/$file" -Destination $app -Recurse
}
Copy-Item "$PSScriptRoot/launcher.mjs" $app
Copy-Item "$PSScriptRoot/Start Luma.cmd","$PSScriptRoot/README.md" "$stage/Luma"
if(Get-ChildItem $app -Recurse -Force | Where-Object { $_.Name -match '^(\.private|\.env|\.npmrc|google-client\.json|.*\.jks)$' }){throw 'Private file in staging area'}
[IO.Compression.ZipFile]::CreateFromDirectory("$stage/Luma","$stage/Luma.zip",[IO.Compression.CompressionLevel]::Optimal,$true)
Copy-Item "$stage/Luma.zip" "$repo/Luma.zip" -Force
(Get-FileHash "$repo/Luma.zip").Hash.ToLower()+'  Luma.zip' | Set-Content "$repo/Luma.zip.sha256" -Encoding ascii
