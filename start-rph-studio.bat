@echo off
setlocal
cd /d "%~dp0"

echo ====================================================
echo   RPH Studio — Self-Hosted Launcher (Windows)
echo ====================================================

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not in PATH.
  echo Download Node.js LTS from https://nodejs.org/ and try again.
  pause
  exit /b 1
)

if not exist ".env" (
  if exist ".env.example" (
    copy /Y ".env.example" ".env" >nul
    echo [INFO] Created .env from .env.example.
    echo [TIP]  Add your free GEMINI_API_KEY in .env to enable AI features.
    echo        Get one free at: https://aistudio.google.com/apikey
    echo.
  )
)

if not exist "node_modules" (
  echo [INFO] Installing dependencies (first run only)...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

if not exist "dist\index.html" (
  echo [INFO] Building frontend bundle...
  call npm run build
  if errorlevel 1 (
    echo [ERROR] Build failed.
    pause
    exit /b 1
  )
)

echo [INFO] Starting RPH Studio at http://localhost:3000 ...
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000"
call npm start
pause
