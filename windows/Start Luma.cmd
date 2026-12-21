@echo off
setlocal
cd /d "%~dp0app"
if errorlevel 1 goto missing
if not exist "runtime\node.exe" goto missing
"runtime\node.exe" launcher.mjs
if errorlevel 1 pause
exit /b
:missing
echo Extract the entire Luma ZIP before launching.
pause
exit /b 1
