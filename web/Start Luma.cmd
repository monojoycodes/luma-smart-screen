@echo off
cd /d "%~dp0"
node -e "fetch('http://127.0.0.1:4317/state').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  start "" "http://127.0.0.1:4317"
  exit /b
)
start "" "http://127.0.0.1:4317"
node server.mjs
pause
