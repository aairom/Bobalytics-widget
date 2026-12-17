#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$(dirname "$SCRIPT_DIR")")"

cd "$ROOT_DIR"

echo "======================================================="
echo "   Starting Bobalytics Desktop Widget (macOS)"
echo "======================================================="

# Verify Node.js presence
if ! command -v node &> /dev/null; then
    echo "[ERROR] Node.js is not installed or not found in PATH." >&2
    echo "Please install Node.js v20+ (e.g. brew install node)" >&2
    exit 1
fi

# Verify npm presence
if ! command -v npm &> /dev/null; then
    echo "[ERROR] npm is not installed or not found in PATH." >&2
    exit 1
fi

# Ensure output directory exists
mkdir -p output

# Install dependencies if node_modules is missing
if [ ! -d "node_modules" ]; then
    echo "[INFO] Installing project dependencies..."
    npm install
fi

echo "[INFO] Launching Bobalytics Widget in detached mode..."
nohup npm run dev > output/app.log 2>&1 &
APP_PID=$!

echo "[SUCCESS] Bobalytics Desktop Widget started (PID: $APP_PID)."
echo "[INFO] Runtime logs streaming to output/app.log"
exit 0
