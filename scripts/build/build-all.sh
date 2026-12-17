#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$(dirname "$SCRIPT_DIR")")"

cd "$ROOT_DIR"
mkdir -p output

echo "======================================================="
echo "   Master Build Orchestrator (macOS Host)"
echo "======================================================="

echo "[INFO] Compiling and packaging macOS binaries..."
bash "$SCRIPT_DIR/build-macos.sh" > output/build-macos.log 2>&1
if [ $? -eq 0 ]; then
    echo "[SUCCESS] macOS release completed. Log: output/build-macos.log"
else
    echo "[ERROR] macOS release failed. Check output/build-macos.log" >&2
    exit 1
fi

echo "[SUCCESS] Build orchestration completed. Binaries located in release/"
exit 0
