@echo off
setlocal enabledelayedexpansion

echo =======================================================
echo    Building Bobalytics Desktop Widget (Windows)
echo =======================================================

cd /d "%~dp0\..\.."

:: Verify prerequisites
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is required to build the project.
    exit /b 1
)

where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] npm is required to build the project.
    exit /b 1
)

if not exist "node_modules" (
    echo [INFO] Installing build dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install dependencies.
        exit /b %errorlevel%
    )
)

echo [INFO] Compiling TypeScript and Vite renderer assets...
call npm run build
if %errorlevel% neq 0 (
    echo [ERROR] Build compilation failed.
    exit /b %errorlevel%
)

echo [INFO] Packaging Windows installer (.exe) via electron-builder...
call npx electron-builder --win --config electron-builder.json
if %errorlevel% neq 0 (
    echo [ERROR] Windows packaging failed.
    exit /b %errorlevel%
)

echo [SUCCESS] Windows executable generated in release/ directory.
exit /b 0
