# Bobalytics Desktop Widget — Technical Specification & Implementation Plan

## Top-Level Overview

This project delivers a cross-platform (macOS and Windows) native desktop widget application for IBM Bobalytics built with **Electron**, **TypeScript**, and **React** (styled with Carbon Design System components/tokens).

Because IBM Bobalytics operates within an enterprise web portal (`bob.ibm.com/admin/bobalytics`) without public external REST endpoints, the widget employs a **hybrid dual-engine ingestion architecture**:
1. **Automated Session / Portal Ingestion Engine:** An embedded, secure Electron Webview / Session worker that handles IBM SSO/OIDC authentication to `bob.ibm.com`, extracting real-time metrics and board KPIs directly from the active Bobalytics session state.
2. **Automated Export Pipeline Engine:** A background directory watcher that ingests and parses manual or scripted Bobalytics CSV/ZIP exports dropped into `input/`, providing zero-configuration offline fallback and historical analytics.

The application features a compact, pinnable widget UI (frameless/translucent window, system tray integration, always-on-top toggle, multi-metric view for *Today*, *My Board*, *Bob Factor*, *Modes*, and *Repository Impact*), local caching with SQLite/IndexedDB, and configurable synchronization intervals.

---

## Sub-Tasks

### Sub-Task 1: Project Scaffolding & Dual-Platform Electron Configuration
- **Intent**: Establish the project foundation with TypeScript, Electron Forge / electron-builder, React, Vite, and Carbon Design System dependencies configured for both macOS (universal binary / dmg / zip) and Windows (nsis / portable).
- **Expected Outcomes**:
  - `package.json`, `tsconfig.json`, and Vite/Electron configurations created.
  - Development build commands and scripts configured (`npm run dev`, `npm run build`, `npm run package`).
  - Project lifecycle scripts in `scripts/` (`start.sh`, `stop.sh`, `cleanup.sh`) created and marked executable.
- **Status**: `[x] done`

---

### Sub-Task 2: Main Process & Window Management (Widget + Tray UI)
- **Intent**: Implement the Electron Main process controlling window states, framing, system tray integration, always-on-top behavior, and IPC communications.
- **Expected Outcomes**:
  - Main process running with compact frameless widget window (380x600px, resizable/collapsible).
  - Native system tray with quick stats, refresh triggers, toggle visibility, and settings launcher.
  - Multi-window handling for main widget and authentication login window.
- **Status**: `[x] done`

---

### Sub-Task 3: Dual-Engine Data Ingestion & Caching Layer
- **Intent**: Build the core data acquisition and transformation modules for both live session data from `bob.ibm.com` and local CSV/ZIP exports.
- **Expected Outcomes**:
  - Session manager capable of performing interactive IBM SSO login in a secure webview session and intercepting Bobalytics API metrics.
  - File watcher module monitoring `input/` for Bobalytics ZIP exports and parsing all four core tables (*Bob Factor*, *Repository Impact*, *Modes*, *Language Contributions*).
  - Local cache storing parsed timeseries snapshots with offline availability.
- **Status**: `[x] done`

---

### Sub-Task 4: Renderer Process — Compact Carbon Widget UI
- **Intent**: Build the React front-end optimized for desktop widget form factors, supporting customizable boards, KPI cards, charts, and dark/light themes.
- **Expected Outcomes**:
  - Compact dashboard view displaying *Today's KPIs*, *Bob Factor Gauge*, *Active Modes Donut/Bar*, and *Repository Impact List*.
  - Configurable view switcher (*Today*, *Bob Factor*, *Modes*, *Repositories*).
  - Configurable sync settings (auto-refresh frequency, manual trigger, file-drop zone).
- **Status**: `[x] done`

---

### Sub-Task 5: Documentation, Testing & Packaging
- **Intent**: Provide full test coverage, comprehensive architectural and quickstart documentation, and build configurations for macOS and Windows.
- **Expected Outcomes**:
  - Automated unit tests covering data parsing, ingestion, and state normalization.
  - `README.md`, `Docs/Quickstart.md`, and `Docs/Architecture.md` complete with setup steps and architecture flow.
  - Packaging scripts producing platform-specific binaries (`.dmg`, `.zip` for macOS, `.exe`, portable for Windows).
- **Status**: `[x] done`
