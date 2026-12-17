#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$ROOT_DIR"

echo "=== Cleaning up Bobalytics Desktop Widget artifacts ==="

rm -rf node_modules
rm -rf dist
rm -rf dist-electron
rm -rf release
rm -rf .vite

echo "Cleanup complete."
