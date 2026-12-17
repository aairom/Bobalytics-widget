#!/usr/bin/env bash
set -e

echo "=== Stopping Bobalytics Desktop Widget ==="

# Terminate running Electron / Vite instances
pkill -f "bobalytics-widget" || true
pkill -f "electron" || true
pkill -f "vite" || true

echo "Bobalytics Desktop Widget stopped."
