# Bobalytics Desktop Widget

A native, cross-platform (macOS & Windows) desktop widget application connecting to IBM Bob's Bobalytics telemetry and insights platform.

## Architecture

The application uses Electron with TypeScript and React (Carbon Design System tokens), featuring a dual-engine data ingestion pipeline:

1. **Live Portal & OIDC Session Ingestion**: Embedded session bridge capturing authenticated telemetry from `bob.ibm.com/admin/bobalytics`.
2. **File Ingestion Pipeline**: Auto-watcher monitoring `input/` for ZIP or CSV archives exported from Bobalytics.

```mermaid
graph TD
    A[Bobalytics Portal / Input ZIP] --> B[Ingestion Engine]
    B --> C[Local Encrypted Cache]
    C --> D[Electron Main Process]
    D <--> E[Electron Preload IPC Bridge]
    E <--> F[Renderer: Carbon Widget UI]
```

## Features

- **Pinnable Frameless Widget**: Always-on-top, translucent blur, draggable header, system tray minimization.
- **Tabbed Analytics**:
  - **Account & Plan**: Multi-team switcher, monthly token/Bobcoin budget and spend, active Add-ons, and renewal dates.
  - **Today**: Streak, completed tasks, Bobcoins budget spend, code acceptance rate.
  - **Bob Factor**: PR cycle time, AI lines contribution, test quality metrics compared with team averages.
  - **Modes**: Invocations & usage breakdown across Agent, Plan, Ask, and Code Reviewer.
  - **Repositories**: Total commits, lines accepted, and adoption percentages per repository.
- **Model Context Protocol (MCP)**: Embedded JSON-RPC stdio server exposing telemetry tools to AI assistants.
- **Offline Resilience**: Local JSON cache preservation.

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
