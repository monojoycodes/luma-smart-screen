# Luma for Windows x64

[Download Luma with the Windows screen saver](https://raw.githubusercontent.com/monojoycodes/luma-smart-screen/main/Luma.zip?v=saver1) · [SHA-256 checksum](https://github.com/monojoycodes/luma-smart-screen/blob/main/Luma.zip.sha256)

The portable ZIP includes the live Windows screen saver, its settings app, a matching lock-screen picture and the web host. No separate Node.js install is needed. The saver requires .NET Framework 4.8 and [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/). Luma is an unsigned community build.

## Install and enable

1. Right-click **Luma.zip**, select **Extract All** and choose a permanent writable location such as your Documents folder. Keep the extracted files together.
2. Open **Luma Settings.exe** inside the extracted Luma folder. Select **Preview Luma**. Move the mouse or press a key to return.
3. Choose an idle interval from 1 to 120 minutes, then select **Turn on**. For example, choose 2 minutes if the display sleeps after 5 minutes. The interval must be shorter than the display and sleep timeouts.
4. To require sign-in, choose **Windows settings**, check **On resume, display logon screen** and apply. Windows controls which sign-in methods are available. Preview does not lock your PC.
5. Close Settings. Leave your PC idle to test automatic activation. The animation runs on the primary screen and other monitors go black.

Use **Save interval** to change the delay. Select **Turn off** before moving, updating or removing the folder. This restores the previous saver and timeout. Luma leaves the Windows sign-in requirement unchanged.

## Win + L

Win + L locks the computer immediately. Windows controls the protected lock screen. To use the matching static artwork, click **Show picture** in Luma Settings, then **Lock screen settings**. Choose **Picture** and browse to **Luma Sunset.jpg**. Windows supplies the clock. Turning off the idle saver leaves the wallpaper unchanged.

## Name, weather and pairing

Open **Start Luma.cmd** in the same folder. Enter your name, choose PC and continue without Google for a first look. Set your city in Settings. Press F11 for fullscreen. This starts the web display, which can also pair with TVs and phones. Keep the server window open while using linked devices. Press Ctrl+C there to stop hosting.

The idle saver works independently. Each time it starts it reads this installation’s saved first name and weather snapshot if less than an hour old. Without those it uses a generic greeting and the Windows time zone. Mail, agenda entries and reminders are excluded.

If another instance is running on port 4317, the launcher opens that instance. Stop it before configuring a different copy. Use a trusted home network. Local pairing uses unencrypted HTTP. Never expose port 4317 to the internet.

## Upgrade and privacy

Turn off the old saver and stop the old host. Extract the new ZIP separately and copy only the old **app/.private** folder into the new **app** directory to keep settings and pairing. Enable the new saver from the new folder. Never share your configured folder. It can contain personal settings and OAuth credentials. For optional connections see the [web guide](https://github.com/monojoycodes/luma-smart-screen/tree/main/web), using app in place of web.

## Build from source

On Windows x64 use PowerShell 7, Node.js 24, .NET Framework 4.8 and its C# compiler. From the repository root run

```powershell
npm ci --prefix web
./windows/package.ps1
```

The script verifies pinned Node.js and WebView2 archives, compiles the saver and settings app from windows/source/Luma.cs, and creates Luma.zip and its checksum in the repository root. The ZIP includes the Node.js and WebView2 license files.
