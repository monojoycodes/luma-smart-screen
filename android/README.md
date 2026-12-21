# Luma for Android · 0.6

Native Kotlin, Android Views and Canvas. Android 8.0 or newer. This is a locally signed test APK, separate from the Windows app. Keep the same signing key for future test updates. A public release needs a private release key.

## Getting started

Transfer Luma.apk to your Android phone and open it. If Android asks, allow installation from the app used to open it only for this installation. You can turn this permission off afterward. Keep Play Protect on.

1. Open Luma, set your name, select Dark, Colour or Auto and save the profile. Auto uses colour when charging.
2. Start Luma for the manual display. Swipe left or right, tap to pause the rotation, or double tap to finish. This keeps the display awake while in the foreground. It does not replace the lock screen.
3. Use Android screen saver settings. Select Luma and While charging if offered. Plug the phone in and let it time out instead of pressing the power button. Android controls when a dream starts and stops. Touch wakes the phone in screensaver mode. Some vendors omit support.
4. For weather, search and choose a city. Without a selection the default is Mumbai, Maharashtra. The city search and coordinates go to Open-Meteo. The clock follows the device time zone. Solar times use the weather location.
5. Calendar permission is optional and reads visible calendars on the phone, including synced Google calendars. Reminders are stored in the app. Turn on Reveal titles only if people nearby may see this information. The calendar and tasks screen appears when there are entries.

## Fullscreen when charging and idle

This switch is on by default. It is independent of Dark, Colour and Auto. Keep Luma selected as Android’s screen saver and set the trigger to While charging. Plug in, leave the screen on, and let the normal display timeout expire. No separate timer, accessibility service, overlay permission or global brightness change is required. Pressing Power is not an idle timeout.

Luma first displays the normal Android dream. While power is connected it then requests the same immersive activity used by Start Luma. A plugged-in system preview may also trigger the activity. It runs in its own task with screen capture blocked and may appear over the keyguard without unlocking the phone. While locked, the automatic display suppresses titles and mail counts. Names, appointment times, location and other non-title information can still be visible. Like any keep-awake activity, it can prolong display time on an unlocked device.

Double tap, unplug, or turn the screen off to end automatic fullscreen. If Android declines to open the activity the native screen saver remains the fallback. Check the Last screen saver line in settings. Fullscreen opened means the activity received focus. Screen saver · fullscreen requested means Luma requested the activity but did not record focus. If the timestamp does not change, Android did not start a new Luma dream. Turn the switch off to keep only the original Android screen saver. This feature needs device verification, especially on vendor lock screens.

## PC connection

Optional. The phone works independently. On a trusted home Wi-Fi network, open Pair TV in the PC display settings. Enter the PC's private IPv4 address and its six-digit PIN under Link desktop. The PC must stay awake and use port 4317. The phone reads the paired display state approximately every 20 seconds while the display is attached. Its name and weather take precedence. Select PC calendar and tasks or PC mail counts separately. PC title privacy still applies. Avoid enabling two copies of the same calendar. Forget PC removes the phone's pairing cookie. Unpair all TVs on the host to invalidate device access there.

The existing LAN protocol uses unencrypted HTTP and the host sends its paired display state even for sources hidden locally. Keep it off public networks. There is no Android Google OAuth client in this build. Google Tasks and Gmail require an already connected PC. The Android app does not mirror phone notifications or send local tasks to Google.

## Display care

Subtitles wrap to multiple lines, spacing follows type size, and the sun and rings are smaller. Dark uses a black background with moving coloured lines. Text shifts every three minutes. Animations slow down when Android reports elevated heat or battery saver. The display exits on critical thermal status on Android 10+ and optionally below 15% when discharging. The display defaults to 45% brightness. The saver sets window brightness on creation, dream start and focus, then reapplies it while Android settles. It does not write system brightness. Manufacturer power policies can override this request. Adjust it in settings between 10% and 85%. Optional night dimming uses 60% of the chosen level from 10 pm to 6 am. Thermal protection overrides brightness. Android may impose additional limits. Calendar and Tasks use a solid background with no landscape, a compact date and time header and up to two entries per list. Additional entries rotate every minute. The lower portion remains clear for the fingerprint sensor. Immersive mode requests hidden status and navigation bars when attached and when focus returns. The charging screensaver reapplies immersive mode after dream startup. Android or manufacturer overlays may still appear above the dream. System gestures may temporarily reveal bars. The fingerprint overlay belongs to Android. These measures cannot prevent OLED wear. Use low brightness and avoid prolonged static screens.

## Rebuild on Windows

Use JDK 17. Pass build.ps1 -Root a directory with Kotlin 2.1.21 compiler in kotlinc, Android SDK platform 35 in android-35, Google Windows Build Tools 35.0.0 in android-15, and Google's R8 8.7.18 as r8.jar. The script produces ../Luma.apk and generates a local debug keystore in the tools folder if absent. The test key is excluded from this source bundle. The project uses native APIs without Gradle or a JavaScript runtime.
