@echo off
setlocal enabledelayedexpansion

echo =======================================================
echo    Master Build Orchestrator (Windows Host)
echo =======================================================

cd /d "%~dp0\..\.."

if not exist "output" (
    mkdir output
)

echo [INFO] Initiating build for Windows targets...
call "%~dp0build-windows.bat" > output\build-windows.log 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Windows build failed. See output\build-windows.log
    exit /b %errorlevel%
)
echo [SUCCESS] Windows package generated successfully.

echo [INFO] All build targets completed. Release artifacts available in release/
exit /b 0
