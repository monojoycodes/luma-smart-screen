# Build the Android apps

Both apps use small PowerShell build scripts. These are standalone Kotlin projects without Gradle. The phone draws with Android Canvas. The TV app includes its own copy of the web renderer in `android-tv/assets/`, with additional remote handling. Editing `web/public/` does not automatically update that copy.

## Toolchain

Use Windows PowerShell 7 with JDK 17. Ensure `java`, `jar` and `keytool` are on PATH. Use an external folder or the ignored `tools/android/` in this repository. The scripts expect this exact layout.

```text
tools/android/
  android-35/android.jar
  android-15/aapt2.exe
  android-15/zipalign.exe
  android-15/lib/apksigner.jar
  kotlinc/lib/kotlin-compiler.jar
  kotlinc/lib/kotlin-stdlib.jar
  r8.jar
```

Keep the full extracted folders including supporting files. These versions were used for the test builds.

- [Android platform 35](https://dl.google.com/android/repository/platform-35_r02.zip) provides android-35.
- [Windows Android Build Tools 35](https://dl.google.com/android/repository/build-tools_r35_windows.zip) provides android-15. If using SDK Manager, copy the contents of build-tools/35.0.0 into android-15.
- [Kotlin compiler 2.1.21](https://github.com/JetBrains/kotlin/releases/tag/v2.1.21) provides kotlinc.
- [R8 8.7.18](https://dl.google.com/dl/android/maven2/com/android/tools/r8/8.7.18/r8-8.7.18.jar) provides D8. Save it as r8.jar.

## Compile and verify

Run from the repository root.

```powershell
./android/build.ps1
./android-tv/build.ps1
```

For an external toolchain, pass `-Root 'D:\AndroidTools'` to each script. The APKs appear in the repository root as `Luma.apk` and `Luma-TV-0.1.apk`. Each script verifies the APK signature.

**Test signing only.** Both scripts reuse a local test.jks under the toolchain directory. The test password is deliberately public. Never use these scripts or this key for production signing. Keep a consistent local key to install updates. A different key will not upgrade an existing installation.

## Install and check

Transfer the appropriate APK to the device using a trusted local file transfer method and open it in the Android package installer. Restore any temporary installer permission afterward. You can also use `adb install -r Luma.apk` or `adb install -r Luma-TV-0.1.apk` with an already authorised device.

Check first launch, weather location, offline clock, privacy settings and screen rotation. Test remote navigation on TV and manual fullscreen on mobile. When testing a charging screen saver, let Android reach its idle timeout naturally. Vendor settings can restrict third-party screen savers.

[Phone controls](../android/README.md) · [TV controls](../android-tv/README.md) · [Back to Luma](../README.md)
