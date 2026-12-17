# Quickstart Guide

## Prerequisites

- Node.js (v20+ recommended)
- npm or yarn

## Installation

```bash
# Install dependencies
npm install

# Start development widget
./scripts/start.sh
# or: npm run dev
```

## Stopping the Widget

```bash
./scripts/stop.sh
```

## Building & Packaging

```bash
# Build for macOS (DMG & ZIP)
npm run package:mac

# Build for Windows (NSIS Installer & Portable EXE)
npm run package:win
```

## Ingesting Bobalytics Data

1. **Option A (File Watcher)**: Download the Export ZIP archive from `bob.ibm.com/admin/bobalytics` (Export -> All tables) and drop the `.zip` file into the `input/` folder. The widget will detect and refresh automatically.
2. **Option B (Live SSO)**: Click the key icon (🔑) in the widget header to authenticate via IBM Single Sign-On.
