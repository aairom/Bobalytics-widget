@echo off
setlocal enabledelayedexpansion

echo =======================================================
echo    Stopping Bobalytics Desktop Widget (Windows)
echo =======================================================

echo [INFO] Terminating Electron and Vite dev server processes...

taskkill /F /IM electron.exe /T 2>nul
if %errorlevel% equ 0 (
    echo [INFO] Successfully terminated electron.exe
) else (
    echo [INFO] No running electron.exe processes found.
)

taskkill /F /FI "WINDOWTITLE eq Bobalytics*" 2>nul

echo [INFO] Cleaning up temporary lock and cache files...
if exist "%TEMP%\bobalytics-widget-lock" (
    del /f /q "%TEMP%\bobalytics-widget-lock" 2>nul
)

echo [SUCCESS] Bobalytics Widget stopped.
exit /b 0
