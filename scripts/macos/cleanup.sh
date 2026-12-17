#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$(dirname "$SCRIPT_DIR")")"

cd "$ROOT_DIR"

echo "======================================================="
echo "   Cleaning Bobalytics Desktop Widget (macOS)"
echo "======================================================="

echo "[INFO] Stopping any running instances first..."
bash "$SCRIPT_DIR/stop.sh"

echo "[INFO] Removing build and cache directories..."
rm -rf dist dist-electron release .vite

echo "[INFO] Removing node_modules..."
rm -rf node_modules

echo "[SUCCESS] Cleanup completed successfully."
exit 0
