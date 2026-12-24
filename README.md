# Luma Smart Screen

**[Download Luma for Windows x64 with screen saver](https://raw.githubusercontent.com/monojoycodes/luma-smart-screen/main/Luma.zip?v=saver1)** · [Installation](#windows-screen-saver) · [SHA-256](Luma.zip.sha256)

**[Download Luma TV APK · v0.2](https://raw.githubusercontent.com/monojoycodes/luma-smart-screen/main/tv.apk)** — Android TV and Google TV 8+. Open the link in Downloader on your TV stick. This is a locally signed test build.

**A better Echo Show-style screen for the devices you already own.**

Luma turns a spare phone, a desktop browser or an Android TV into a quiet, personal smart display. Watch the sky change with the forecast, see the next sunrise and glance at your calendar without opening another app. No dedicated smart display or Amazon account is required.

![Luma at sunset with a personalized greeting, a large clock and weather for Mumbai](docs/images/clock.jpg)

[Quick start](#quick-start) · [Web and pairing](web/README.md) · [Android phone](android/README.md) · [Android TV](android-tv/README.md) · [Build the APKs](docs/build.md)

## Pick a screen

| Platform | What you get | What you need |
| --- | --- | --- |
| [Windows](windows/) | Native idle screen saver, settings app, lock-screen picture and bundled web host | Windows x64, .NET Framework 4.8 and WebView2 Runtime |
| [Web](web/) | The original display, setup wizard, device pairing and optional Google connections | Node.js 22+ and a modern browser |
| [Android phone](android/) | Native Kotlin and Canvas, black OLED outlines, full colour, manual display and charging screensaver | Android 8+ |
| [Android TV](android-tv/) | The web artwork in a TV app with remote controls, standalone weather and a screensaver service | Android TV or Google TV 8+ with a working Android System WebView |

Both Android apps can run without the PC. Pairing adds the PC’s shared data and preferences. Photos are currently disabled in setup.

## Windows screen saver

1. [Download the Windows ZIP](https://raw.githubusercontent.com/monojoycodes/luma-smart-screen/main/Luma.zip?v=saver1) and choose **Extract All**. Keep the extracted Luma folder in a permanent location.
2. Open **Luma Settings.exe** and select **Preview Luma**. Move the mouse or press a key to return.
3. Set the idle time, for example **2 minutes**, and select **Turn on**. Choose a time shorter than your display and sleep timeouts.
4. For sign-in on resume, open **Windows settings**, check **On resume, display logon screen** and apply.

**Win + L** opens the protected Windows lock screen. Use **Luma Sunset.jpg** as its static background. The live animation starts on idle. Select **Turn off** before moving or removing the folder.

For personalisation and TV pairing, run **Start Luma.cmd**. Node.js is bundled. See the [Windows guide](windows/README.md) for setup, updates and troubleshooting. The Windows build is unsigned.

## Quick start

To run the web host from source, follow these steps. Windows ZIP users can skip this section.

Install [Node.js](https://nodejs.org/) and Git. Run these commands on the computer that will host the display.

```sh
git clone https://github.com/monojoycodes/luma-smart-screen.git
cd luma-smart-screen/web
npm ci
npm start
```

1. Open [Luma setup](http://127.0.0.1:4317/setup) on that computer. Enter your name and choose **I’m on my PC**.
2. Select **Continue without Google** for a first look. Choose any local sources you want to show and save.
3. Set your city in Settings. The sample location is Mumbai. Weather comes from [Open-Meteo](https://open-meteo.com/).
4. Open [the display](http://127.0.0.1:4317/) and select fullscreen. Use Left and Right to change screens and Space to pause rotation.

On Windows, after installing dependencies you can also launch **Start Luma.cmd** in the web folder. Use Ctrl+C in the server terminal to stop it.

## How it feels

The clock stays easy to read while the sky changes with daylight, cloud cover and wind. Automatic mode adjusts how much information appears through the day. Choose Focus for fewer distractions, Guests for a shared room or Art gallery for scenery alone. The web and TV displays can rotate through greetings, quotes, weather, solar times, an agenda and a briefing as data becomes available.

| First run | Calendar and tasks |
| --- | --- |
| ![Welcome and name entry](docs/images/welcome.jpg) | ![Calendar and task lists with sample events](docs/images/agenda.jpg) |
| **TV remote menu** | **Phone agenda · design preview** |
| ![Android TV renderer with the remote control panel open](docs/images/tv.jpg) | ![Phone agenda mockup in Dark and Colour modes](docs/images/mobile-agenda.png) |

The browser and TV previews use the bundled renderer with sample data. The phone image is a design mockup. Actual rendering, brightness and screensaver availability depend on the device.

## Use it on a TV

- **Browser** — Open the private network address shown in the PC’s Pair TV menu, such as `http://192.168.1.20:4317/`. Keep the host awake. [Follow the pairing guide](web/README.md#pair-a-screen).
- **Android TV app** — [Build the TV APK](docs/build.md), install it on the TV or streaming stick and select **Start Luma**. Press OK for controls, arrows to navigate and Back to exit. A PC link is optional.

## Privacy and limits

Luma is a local, single-household project. The desktop host stores settings, pairing cookies and optional OAuth credentials under `web/.private/`. Keep this directory private. Pairing and display traffic use unencrypted HTTP. Only use a trusted home network. Do not forward port 4317 to the internet.

Google access requires a one-time [host configuration](web/README.md#optional-google-setup). Users choose what to share. Hiding a source in Luma does not revoke permissions already granted at Google. Review the display before using it in a shared room.

The Android build scripts produce locally signed test packages. The TV test APK and Windows ZIP with screen saver are included. Signing keys are excluded. Physical-device testing is still needed for vendor-specific screensaver and fullscreen behaviour.

Luma is an independent project and has no affiliation with Amazon or Echo Show.
