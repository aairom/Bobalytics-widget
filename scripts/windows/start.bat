@echo off
setlocal enabledelayedexpansion

echo =======================================================
echo    Starting Bobalytics Desktop Widget (Windows)
echo =======================================================

cd /d "%~dp0\..\.."

:: Verify Node.js presence
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not found in PATH.
    echo Please install Node.js v20+ from https://nodejs.org
    exit /b 1
)

:: Verify npm presence
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] npm is not installed or not found in PATH.
    exit /b 1
)

:: Install dependencies if node_modules is missing
if not exist "node_modules" (
    echo [INFO] Installing project dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] npm install failed.
        exit /b %errorlevel%
    )
)

:: Ensure output directory exists for logs
if not exist "output" (
    mkdir output
)

echo [INFO] Launching Bobalytics Widget in development mode...
set NODE_ENV=development
start "" npm run dev

echo [SUCCESS] Application launched.
exit /b 0
