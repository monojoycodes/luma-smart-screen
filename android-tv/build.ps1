param($Root="$PSScriptRoot/../tools/android")
$ErrorActionPreference="Stop"
Push-Location $PSScriptRoot
try {
$Root=(Resolve-Path $Root).Path
$b="$Root/android-15"
$a="$Root/android-35/android.jar"
$k="$Root/kotlinc/lib"
$d="$Root/outTV"
New-Item -ItemType Directory -Force $d | Out-Null
function CheckBuild { if ($LASTEXITCODE) {throw "Build failed"} }
& "$b/aapt2.exe" compile --dir res -o "$d/res.zip"
CheckBuild
& "$b/aapt2.exe" link -A assets -I $a --manifest AndroidManifest.xml -o "$d/base.apk" "$d/res.zip"
CheckBuild
java -cp "$k/*" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler -kotlin-home "$Root/kotlinc" -classpath $a -jvm-target 1.8 Main.kt Display.kt -d "$d/app.jar"
CheckBuild
java -cp "$Root/r8.jar" com.android.tools.r8.D8 --min-api 26 --lib $a --output $d "$d/app.jar" "$k/kotlin-stdlib.jar"
CheckBuild
jar uf "$d/base.apk" -C $d classes.dex
CheckBuild
& "$b/zipalign.exe" -f 4 "$d/base.apk" "$d/aligned.apk"
CheckBuild
if(!(Test-Path "$Root/test.jks")){keytool -genkeypair -keystore "$Root/test.jks" -storepass android -keypass android -alias debug -keyalg RSA -validity 5000 -dname "CN=Luma Local Test"}
java -jar "$b/lib/apksigner.jar" sign --ks "$Root/test.jks" --ks-pass pass:android --out "$d/Luma.apk" "$d/aligned.apk"
CheckBuild
java -jar "$b/lib/apksigner.jar" verify --verbose "$d/Luma.apk"
CheckBuild
Copy-Item "$d/Luma.apk" ../Luma-TV-0.1.apk -Force
} finally { Pop-Location }
