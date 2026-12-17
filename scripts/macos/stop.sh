#!/usr/bin/env bash
set -e

echo "======================================================="
echo "   Stopping Bobalytics Desktop Widget (macOS)"
echo "======================================================="

echo "[INFO] Terminating running Bobalytics and Electron processes..."

pkill -f "bobalytics-widget" 2>/dev/null || true
pkill -f "electron" 2>/dev/null || true
pkill -f "vite" 2>/dev/null || true

echo "[SUCCESS] Bobalytics Desktop Widget processes stopped."
exit 0
