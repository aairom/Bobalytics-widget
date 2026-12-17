@echo off
setlocal enabledelayedexpansion

echo =======================================================
echo    Cleaning Bobalytics Desktop Widget (Windows)
echo =======================================================

cd /d "%~dp0\..\.."

echo [INFO] Stopping any running instances first...
call "%~dp0stop.bat"

echo [INFO] Removing build and bundle artifacts...
if exist "dist" rmdir /s /q "dist" 2>nul
if exist "dist-electron" rmdir /s /q "dist-electron" 2>nul
if exist "release" rmdir /s /q "release" 2>nul
if exist ".vite" rmdir /s /q ".vite" 2>nul

echo [INFO] Removing node_modules...
if exist "node_modules" rmdir /s /q "node_modules" 2>nul

echo [SUCCESS] Cleanup completed successfully.
exit /b 0
