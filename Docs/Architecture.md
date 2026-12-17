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
    Preload->>UI: Update React Zustand Store
    UI->>UI: Re-render Today, Bob Factor & Repo Stats
```

## Security & Privacy Considerations

1. **Context Isolation**: `contextIsolation: true` and `nodeIntegration: false` are strictly enforced. All renderer-to-main communication passes through typed IPC endpoints in `src/preload/index.ts`.
2. **Telemetry Anonymization**: Team-level comparisons preserve the anonymized user hashing implemented by IBM Bob Enterprise.
3. **Local-First Caching**: Stored telemetry resides locally in the operating system's application data directory.
