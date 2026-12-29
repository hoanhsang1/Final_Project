@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Chua tim thay Node.js trong PATH. Vui long cai dat Node.js truoc.
  pause
  exit /b 1
)

if not exist "node_modules\playwright\package.json" (
  echo Dang cai dat Playwright...
  call npm install --no-save playwright
  if errorlevel 1 (
    echo Cai dat Playwright that bai.
    pause
    exit /b 1
  )
)

echo Kiem tra trinh duyet Chromium cho Playwright...
call npx playwright install chromium
if errorlevel 1 (
  echo Cai dat Chromium that bai.
  pause
  exit /b 1
)

echo Dang mo cac cua so dang nhap MEMS...
node open-accounts.mjs
if errorlevel 1 (
  echo Script ket thuc voi ma loi.
  pause
  exit /b 1
)

pause
