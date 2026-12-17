# Architecture & Data Flow

## System Overview

The Bobalytics Desktop Widget is structured into an Electron Main Process (Node.js runtime) and a Renderer Process (Chromium with React).

```mermaid
sequenceDiagram
    autonumber
    participant Portal as Bob Portal / input ZIP
    participant Ingestion as Ingestion Services
    participant Cache as CacheService
    participant Main as Electron Main
    participant Preload as IPC Bridge
    participant UI as React Renderer

    Portal->>Ingestion: Export ZIP dropped or Webview SSO Login
    Ingestion->>Cache: Parse CSVs & Normalize Metrics
    Cache->>Main: Store Encrypted Snapshot
    Main->>Preload: Broadcast METRICS_UPDATED event
    Preload->>UI: Update React State
    UI->>UI: Re-render Account & Plan, Today, Bob Factor, Modes & Repositories
```

## Key Components

1. **Main Process (`src/main/`)**:
   - `index.ts`: Application lifecycle, window creation, IPC handlers registration.
   - `windows/widgetWindow.ts`: Frameless, always-on-top, draggable window setup.
   - `windows/authWindow.ts`: Dedicated OIDC / SSO authentication popup window.
   - `services/liveRestService.ts`: Active OIDC session cookie extraction, candidate REST API polling, and fallback DOM scraping for real-time team usage plans and metrics.
   - `services/csvWatcherService.ts` & `csvParserService.ts`: File watcher for ZIP/CSV export drops into `input/`.
   - `services/cacheService.ts`: Local JSON cache manager.
   - `ipc/accountHandler.ts`: Handles account & team plan fetching and team switching.
   - `tray.ts`: System tray icon, context menu, and manual sync trigger.

2. **Preload IPC Bridge (`src/preload/`)**:
   - `index.ts`: Exposes typed `window.electronApi` with strict context isolation.

3. **Renderer Process (`src/renderer/`)**:
   - `App.tsx`: Carbon-themed React container with tab navigation (*Account & Plan*, *Today*, *Bob Factor*, *Modes*, *Repositories*).
   - `components/AccountDropdown.tsx`: Dynamic multi-team switcher with token budgets, usage rates, and active add-ons.

4. **MCP Server (`src/mcp/`)**:
   - `server.ts`: Stdio JSON-RPC Model Context Protocol server exposing Bobalytics telemetry tools to AI assistants.

## Security & Privacy Considerations

1. **Context Isolation**: `contextIsolation: true` and `nodeIntegration: false` are strictly enforced. All renderer-to-main communication passes through typed IPC endpoints in `src/preload/index.ts`.
2. **Telemetry Anonymization**: Team-level comparisons preserve the anonymized user hashing implemented by IBM Bob Enterprise.
3. **Local-First Caching**: Stored telemetry resides locally in the operating system's application data directory.
