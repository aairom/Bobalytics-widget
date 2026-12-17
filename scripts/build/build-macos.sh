#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$(dirname "$SCRIPT_DIR")")"

cd "$ROOT_DIR"

echo "======================================================="
echo "   Building Bobalytics Desktop Widget (macOS)"
echo "======================================================="

# Verify Node.js presence
if ! command -v node &> /dev/null; then
    echo "[ERROR] Node.js is required to build." >&2
    exit 1
fi

# Verify npm presence
if ! command -v npm &> /dev/null; then
    echo "[ERROR] npm is required to build." >&2
    exit 1
fi

if [ ! -d "node_modules" ]; then
    echo "[INFO] Installing build dependencies..."
    npm install
fi

echo "[INFO] Compiling TypeScript and Vite renderer assets..."
npm run build

echo "[INFO] Packaging macOS artifacts (.dmg & .zip) via electron-builder..."
npx electron-builder --mac --config electron-builder.json

echo "[SUCCESS] macOS installer generated in release/ directory."
exit 0
