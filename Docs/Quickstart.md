# Quickstart Guide

## Prerequisites

- Node.js (v20+ recommended)
- npm or yarn

## Installation

```bash
# Install dependencies
npm install

# Start development widget (macOS / Linux)
./scripts/start.sh
# or: ./scripts/macos/start.sh
# or: npm run dev

# Start development widget (Windows CMD / PowerShell)
scripts\windows\start.bat
# or: npm run dev
```

## Stopping the Widget

```bash
# Stop widget (macOS / Linux)
./scripts/stop.sh
# or: ./scripts/macos/stop.sh

# Stop widget (Windows CMD / PowerShell)
scripts\windows\stop.bat
```

## Cleanup

```bash
# Cleanup node_modules and builds (macOS / Linux)
./scripts/cleanup.sh
# or: ./scripts/macos/cleanup.sh

# Cleanup node_modules and builds (Windows CMD / PowerShell)
scripts\windows\cleanup.bat
```

## Building & Packaging

```bash
# Build for macOS (DMG & ZIP)
npm run package:mac
# or: ./scripts/build/build-macos.sh

# Build for Windows (NSIS Installer & Portable EXE)
npm run package:win
# or: scripts\build\build-windows.bat

# Build all platforms
npm run package:all
# or: ./scripts/build/build-all.sh / scripts\build\build-all.bat
```

## Ingesting Bobalytics Data

1. **Option A (File Watcher)**: Download the Export ZIP archive from `bob.ibm.com/admin/bobalytics` (Export -> All tables) and drop the `.zip` file into the `input/` folder. The widget will detect and refresh automatically.
2. **Option B (Live SSO)**: Click the key icon (🔑) in the widget header to authenticate via IBM Single Sign-On.
