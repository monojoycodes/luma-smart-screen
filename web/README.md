# Luma web host

[Overview](../README.md) · [Android TV](../android-tv/README.md) · [Phone](../android/README.md)

From this folder run `npm ci` and `npm start` with Node.js 22 or newer. Use [127.0.0.1:4317/setup](http://127.0.0.1:4317/setup) on the host PC. The host can manage settings, grant access and approve TVs. Other devices use the host’s LAN address. Start without Google to see the clock, weather, greetings, quotes and solar times.

## Pair a screen

Keep the host on the same trusted network as the display. Use the default port 4317 for the Android clients.

- **TV browser** — Enter the local address shown in [Pair TV](http://127.0.0.1:4317/#pair). Choose TV. Scan the QR code from the same network to request pairing, or type the six digits into the host’s setup page. Match the number on the TV before approving. Keep cookies enabled.
- **Android phone or Android TV app** — Generate a code on the host’s Pair TV page. Enter the host’s IPv4 address and the six digits in the app. This is the reverse of the browser flow.
- **Unpair** — Forget the PC on the device. To invalidate issued device credentials, use Unpair all TVs in the host settings.

If a device cannot connect, check Wi-Fi client isolation and the host firewall. Allow Node only on a trusted private network. A sleeping PC cannot serve a browser display. Never expose this server directly to the internet.

## Personalise

- [Display modes](http://127.0.0.1:4317/#modes) controls timing, name and screen selection. Apply changes to paired displays.
- [Connections](http://127.0.0.1:4317/#apps) includes local reminders and an optional Google Calendar iCal feed. Treat the secret calendar URL like a password.
- [Calendar and tasks](http://127.0.0.1:4317/#agenda) shows individual entries. The host can reveal titles for ten minutes. Check who can see the TV first.

## Optional Google setup

The person running the host configures OAuth once. A visitor does not need to supply a client file.

1. Create a project in [Google Cloud](https://console.cloud.google.com/projectcreate). Enable the APIs you plan to use in the API library, such as Gmail, Google Calendar and Google Tasks.
2. Configure branding and audience in Google Auth Platform. If testing with an external audience, add the Google account you intend to use as a test user.
3. Under Clients create a **Desktop app** OAuth client. Download its JSON, create the local `.private` folder under `web` if necessary and save the file as `web/.private/google-client.json` relative to the repository root. The file needs an `installed` section.
4. Restart the host and open [Setup](http://127.0.0.1:4317/setup). Choose PC, then Sign in with Google. Select sources and review Google’s requested permissions. Sign in and service consent may require separate prompts.
5. Check the connection status. Gmail summaries use metadata, Calendar uses the primary calendar and Tasks uses dated entries in the default list. Advanced editing permissions are separate. A Google account configured in the phone's calendar can also work independently of this integration.

If authorization fails, check test-user access, enabled APIs, the client type and the loopback address. The app expects the OAuth callback on the same PC. Reconnect if Google expires access. A public deployment would require a different authentication and storage design.

## Data on disk

The server creates `.private/` on the host. It can contain name, location, reminders, a calendar feed, device credentials, refresh tokens and cached data. Never include it in a public archive or support report. Use the Google account’s [connections page](https://myaccount.google.com/connections) to revoke access. Source visibility settings are separate from revocation.
