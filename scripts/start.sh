#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$ROOT_DIR"

echo "=== Starting Bobalytics Desktop Widget ==="

# Check if node_modules exists, install if missing
if [ ! -d "node_modules" ]; then
  echo "Installing dependencies..."
  npm install
fi

echo "Starting Electron application in detached mode..."
nohup npm run dev > output/app.log 2>&1 &
APP_PID=$!

echo "Bobalytics Desktop Widget started in detached mode (PID: $APP_PID)."
echo "Logs are available at: output/app.log"
