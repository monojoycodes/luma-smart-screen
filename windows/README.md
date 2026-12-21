# Luma for Windows x64

1. Download [Luma.zip](https://raw.githubusercontent.com/monojoycodes/luma-smart-screen/main/Luma.zip) and select **Extract All**. Use a writable folder on your PC.
2. Open **Start Luma.cmd**. Luma uses an Edge or Chrome app window when available, otherwise your default browser. Press F11 for fullscreen. Node.js is included.
3. Enter your name, choose PC and continue without Google for a first look. Open Settings to select your city or pair a TV.
4. Keep the server window open while using Luma. Closing the display alone leaves the server available for linked TVs. Press Ctrl+C in the server window to stop it.

This is a portable version of the web host. It does not install a Windows system screen saver or run on startup. Windows on ARM and 32-bit Windows are untested.

If Luma is already running on port 4317, this launcher opens that existing instance. For a fresh start, stop the other server first. Your profile and any tokens stay inside app/.private in the extracted folder. Never share that folder. When updating, stop the old server and copy only app/.private to the new app directory. For Google setup follow the web guide, using app in place of web.

Use a trusted private network. The server listens on port 4317 for paired devices. Do not expose it to the public internet. The ZIP and launcher are unsigned. The bundled Windows Node.js executable comes from nodejs.org and includes its license in app/runtime/LICENSE.

To rebuild from source on Windows, install Node 24 and run npm ci in web. From the repository root run ./windows/package.ps1 in PowerShell 7. The script downloads the pinned Windows runtime and checks its SHA-256 before packaging.
