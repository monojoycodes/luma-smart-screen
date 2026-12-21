# Luma TV 0.1

**[Download Luma TV APK · v0.1](https://raw.githubusercontent.com/monojoycodes/luma-smart-screen/main/tv.apk)** — Android TV and Google TV 8+. Open the link in Downloader on your TV stick. This is a locally signed test build.

Local test APK for Android TV and Google TV with Android 8 or later and a working Android System WebView. The TV launcher, setup, remote handling, network access and DreamService are Kotlin. The bundled desktop HTML, CSS and JavaScript draw the ambient display inside an app-owned WebView. No separate browser is needed. The TV and phone packages have different app IDs.

## Install

Transfer Luma-TV-0.1.apk to the TV via USB or your preferred local transfer app. Open it with the TV's file manager and install. If requested, allow this installer to install unknown apps temporarily. Keep Play Protect enabled. The APK is for local testing and is not a Play Store build.

## Use

Open Luma TV in Apps. Set a name and use Find city to choose a place. Defaults are Alex and Mumbai. Select Start Luma. Weather and city search use Open-Meteo. City and local preferences remain on the TV. Weather can take a few seconds to appear. The TV retains the last standalone forecast. The clock, greetings, artwork and quotes can run offline.

Left and Right change slides. OK opens TV controls. Arrows move focus and OK activates an item. Back closes the menu or exits. Use TV settings in the menu to return to setup. The media play/pause button can hold rotation. Use Android TV screen saver settings to select Luma TV on devices that allow third-party screen savers. Android controls the timeout and wake-up. Some Google TV builds limit selection to the built-in ambient mode. The launcher works independently.

## Optional PC link

On the PC open http://127.0.0.1:4317/#pair and generate a PIN. In TV settings enter the PC's private IPv4 address and PIN, select Pair with PC, then Start Luma. Both devices must be on the same trusted private network. The existing local server uses unencrypted HTTP on port 4317. Do not expose the port to the internet. Device pairing is separate from any prior BrowseHere pairing.

The PC supplies shared settings, weather, permitted agenda entries and mail summaries. Anyone facing the TV can see what is shared. Photos are excluded. PC connectivity is optional. The TV falls back to its standalone display if it cannot reach the PC. Use Forget PC to drop the local cookie and revoke paired devices from the PC to invalidate it on the server.

## Build

Run build.ps1 on Windows with JDK 17. Pass -Root pointing at a directory with Kotlin 2.1.21 in kotlinc, Android SDK platform 35 in android-35, Windows Android Build Tools 35.0.0 in android-15 and Google's R8 8.7.18 in r8.jar. The script creates a local test key if missing. Keep the key for updates. The source archive excludes signing keys and personal settings.
