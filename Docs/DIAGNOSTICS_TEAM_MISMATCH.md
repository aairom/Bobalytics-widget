# Bobalytics Desktop Widget — Team Membership Discrepancy Diagnostics Guide

## 1. Overview & Visual Evidence Analysis

Based on comparing the **Bobalytics Desktop Widget** against the **IBM Bob Account Settings**:

| Source | Displayed User Email | Displayed Teams / Squads |
|---|---|---|
| **Bobalytics Widget UI** (Image 1) | `user@example.com` *(default)* | 1. **IBM Internal** (Internal, 2000 🪙/mo)<br>2. **Enterprise Dev Team** (Admin, 5000 🪙/mo)<br>3. **IBM Z Infrastructure Squad** (Architect, 3500 🪙/mo)<br>4. **AI Innovation Lab** (Lead Developer, 8000 🪙/mo) |
| **IBM Bob Account Settings** (Image 2) | `alain.airom@fr.ibm.com` | 1. **IBM Internal** (Selected)<br>2. **java-mod-pp** (Region: `us-east`)<br>3. **TECHZONE-BobathonV2** (Region: `us-east`) |

### Discrepancy Delta:
- **Missing Teams in Widget**: `java-mod-pp (Region: us-east)`, `TECHZONE-BobathonV2 (Region: us-east)`.
- **Phantom / Mock Teams in Widget**: `Enterprise Dev Team`, `IBM Z Infrastructure Squad`, `AI Innovation Lab`.

---

## 2. Systematic Troubleshooting & Root Cause Analysis

```mermaid
flowchart TD
    A[SSO Authenticated User: alain.airom@fr.ibm.com] --> B[LiveRestService.fetchLiveBobalyticsMetrics]
    B -->|Probing Candidate REST Endpoints| C{Endpoints 200 OK?}
    C -->|No / 404 Not Found| D[Fallback: Scrape DOM / Return Fallback Arrays]
    D --> E[LiveRestService.fetchUserAccounts]
    E -->|Returns Hardcoded Demo Squads| F[CacheService: bobalytics-cache.json]
    F --> G[IPC Bridge: accountHandler.ts]
    G --> H[Renderer UI: AccountDropdown.tsx]
    H -->|Renders 4 Demo Teams| I[Visual Discrepancy in Widget]
```

### Step 1: Verify Live SSO Session State
- **Implementation**: [`LiveRestService.getSessionCookies()`](src/main/services/liveRestService.ts:11) and [`LiveRestService.getSessionToken()`](src/main/services/liveRestService.ts:22).
- **Behavior**: The widget checks Electron's `session.defaultSession.cookies` for domain `bob.ibm.com`.
- **Diagnostic Finding**: If the OIDC session is unauthenticated, expired, or isolated in an external browser profile, `LiveRestService` fails REST calls and falls back to offline mock state.

### Step 2: Audit CSV/ZIP Import Pipeline
- **Implementation**: [`CsvParserService`](src/main/services/csvParserService.ts:20) and [`CsvWatcherService`](src/main/services/csvWatcherService.ts:1).
- **Behavior**: The CSV parser only ingests:
  1. `bob_factor.csv` (`parseBobFactor`)
  2. `repository_impact.csv` (`parseRepoImpact`)
  3. `mode_usage.csv` (`parseModeUsage`)
  4. `language_contribution.csv` (`parseLanguageContribution`)
- **Diagnostic Finding**: Bobalytics ZIP exports do **not** contain team membership or account plan metadata. As a result, file imports cannot update the team dropdown.

### Step 3: Inspect Widget Data Cache & Persistence
- **Implementation**: [`CacheService.loadMetrics()`](src/main/services/cacheService.ts:25) reading `output/bobalytics-cache.json` or `app.getPath('userData')/bobalytics-cache.json`.
- **Diagnostic Finding**: The initial `defaultState` defined in [`src/main/index.ts`](src/main/index.ts:53) is written to cache upon first launch. If live sync does not override `availableTeams`, the cached mock list persists indefinitely.

### Step 4: Backend API Response vs. Widget Rendering
- **Endpoints Probed by Widget**:
  - `GET https://bob.ibm.com/api/admin/bobalytics/summary`
  - `GET https://bob.ibm.com/api/v1/bobalytics/analytics`
  - `GET https://bob.ibm.com/api/v1/user/teams` *(Recommended team discovery endpoint)*
- **Diagnostic Finding**: In [`LiveRestService.fetchUserAccounts()`](src/main/services/liveRestService.ts:189), when candidate endpoints fail, the service returns static mock objects (`ibm-enterprise-dev`, `ibm-infrastructure-z`, `ibm-ai-innovation-lab`).

### Step 5: Multi-Team Logic in Renderer
- **Implementation**: [`AccountDropdown.tsx`](src/renderer/components/AccountDropdown.tsx:99).
- **Code Line**:
  ```typescript
  const teams = availableTeams && availableTeams.length > 0 ? availableTeams : defaultTeamsList;
  ```
- **Diagnostic Finding**: If `availableTeams` is empty, `AccountDropdown` falls back to `defaultTeamsList` (lines 11–88), rendering the hardcoded squads.

---

## 3. Remediation & Action Plan

1. **Clear Local Cache**:
   Remove stale persisted cache to force clean state hydration:
   ```bash
   rm -f output/bobalytics-cache.json
   ```

2. **Hook Up Dynamic Team Endpoint**:
   Update [`LiveRestService.fetchUserAccounts()`](src/main/services/liveRestService.ts:189) to fetch teams directly from `https://bob.ibm.com/api/v1/user/teams` or scrape `.account-team-selector` from the authenticated settings page.

3. **Align Default Email**:
   Update fallback identity in [`LiveRestService`](src/main/services/liveRestService.ts:156) and [`src/main/index.ts`](src/main/index.ts:12) to dynamically use the user profile retrieved during SSO.

---

## 4. Diagnostics Output Artifacts

- **Structured JSON Report**: [`output/diagnostics/team_mismatch_diagnostic_report.json`](output/diagnostics/team_mismatch_diagnostic_report.json)
