import { app, BrowserWindow, ipcMain, session } from 'electron';
import { createWidgetWindow, getWidgetWindow } from './windows/widgetWindow';
import { openAuthWindow } from './windows/authWindow';
import { setupTray } from './tray';
import { CsvWatcherService } from './services/csvWatcherService';
import { CacheService } from './services/cacheService';
import { LiveRestService } from './services/liveRestService';
import { registerAccountHandlers } from './ipc/accountHandler';
import { IPC_CHANNELS } from '../shared/constants';
import type { BobalyticsMetricsState, SyncSettings } from '../shared/types';

const defaultAccountPlan = {
  teamId: 'ibm-internal',
  teamName: 'IBM Internal',
  accountEmail: 'alain.airom@fr.ibm.com',
  role: 'User',
  plan: 'Internal',
  monthlyBudget: 2000,
  monthlyUsage: 1262.80,
  budgetUsedPercent: 64,
  budgetResetDate: 'Jan 1',
  addons: [
    'IBM Bob Premium Package for i',
    'IBM Bob Premium Package for DevSecOps',
  ],
  activeMembersCount: 24,
  storageUsedGb: 48.5,
  storageAllocatedGb: 100,
};

const defaultJavaModPlan = {
  teamId: 'java-mod-pp',
  teamName: 'java-mod-pp (Region: us-east)',
  accountEmail: 'alain.airom@fr.ibm.com',
  role: 'Member',
  plan: 'Enterprise',
  monthlyBudget: 2000,
  monthlyUsage: 0,
  budgetUsedPercent: 0,
  budgetResetDate: 'Jan 1',
  addons: [
    'IBM Bob Premium Package for Java Modernization',
    'IBM Bob Premium Package for DevSecOps',
  ],
  activeMembersCount: 12,
  storageUsedGb: 15.0,
  storageAllocatedGb: 100,
};

const defaultTechzonePlan = {
  teamId: 'techzone-bobathonv2',
  teamName: 'TECHZONE-BobathonV2 (Region: us-east)',
  accountEmail: 'alain.airom@fr.ibm.com',
  role: 'Participant',
  plan: 'Enterprise',
  monthlyBudget: 2000,
  monthlyUsage: 0,
  budgetUsedPercent: 0,
  budgetResetDate: 'Jan 1',
  addons: [
    'IBM Bob Premium Package for i',
    'IBM Bob Premium Package for DevSecOps',
  ],
  activeMembersCount: 45,
  storageUsedGb: 35.0,
  storageAllocatedGb: 200,
};

// Initial default state
const defaultState: BobalyticsMetricsState = {
  today: {
    streakDays: 14,
    tasksCompletedToday: 8,
    bobcoinsSpentToday: 124.5,
    acceptanceRateToday: 84,
    lastSyncTimestamp: new Date().toLocaleTimeString(),
  },
  bobFactor: [
    { category: 'Code Velocity', metric: 'PR Cycle Time', userValue: 1.8, teamAverage: 3.4, deltaPercent: 47 },
    { category: 'AI Contribution', metric: 'Accepted AI Lines', userValue: 620, teamAverage: 310, deltaPercent: 100 },
    { category: 'Test Quality', metric: 'Unit Test Coverage', userValue: 88, teamAverage: 72, deltaPercent: 22 },
  ],
  repoImpact: [
    { repository: 'Bobalytics-widget', commitsWithBob: 18, linesAccepted: 1420, totalLines: 1650, adoptionRate: 86 },
    { repository: 'core-backend-api', commitsWithBob: 32, linesAccepted: 4100, totalLines: 5800, adoptionRate: 71 },
    { repository: 'cloud-infra-orchestrator', commitsWithBob: 12, linesAccepted: 980, totalLines: 1400, adoptionRate: 70 },
  ],
  modeUsage: [
    { mode: 'Agent', invocations: 142, percentage: 60 },
    { mode: 'Plan', invocations: 45, percentage: 19 },
    { mode: 'Ask', invocations: 28, percentage: 12 },
    { mode: 'Code Reviewer', invocations: 21, percentage: 9 },
  ],
  languages: [
    { language: 'TypeScript', linesSuggested: 4200, linesAccepted: 3600, acceptanceRate: 86 },
    { language: 'Python', linesSuggested: 2100, linesAccepted: 1800, acceptanceRate: 85 },
    { language: 'Go', linesSuggested: 800, linesAccepted: 620, acceptanceRate: 78 },
  ],
  accountPlan: defaultAccountPlan,
  availableTeams: [defaultAccountPlan, defaultJavaModPlan, defaultTechzonePlan],
  selectedTeamId: 'ibm-internal',
  syncStatus: 'idle',
  dataSource: 'mock',
  pinnedKpis: ['streakDays', 'tasksCompletedToday', 'bobcoinsSpentToday', 'acceptanceRateToday'],
};

let currentSettings: SyncSettings = {
  autoRefreshIntervalSeconds: 300,
  dataSource: 'csv',
  portalUrl: 'https://bob.ibm.com/admin/bobalytics',
  alwaysOnTop: true,
  theme: 'g100',
};

const cacheService = new CacheService();
let currentState: BobalyticsMetricsState = cacheService.loadMetrics() || defaultState;
const csvWatcher = new CsvWatcherService();
const liveRestService = new LiveRestService();

function broadcastMetricsUpdate() {
  const win = getWidgetWindow();
  if (win && !win.isDestroyed()) {
    win.webContents.send(IPC_CHANNELS.METRICS_UPDATED, currentState);
  }
}

app.whenReady().then(() => {
  createWidgetWindow();

  setupTray(() => {
    triggerSync();
  });

  registerAccountHandlers(liveRestService);

  // Start watching input/ directory for dropped Bobalytics export ZIPs
  csvWatcher.startWatching((bundle) => {
    currentState = {
      ...currentState,
      bobFactor: bundle.bobFactor.length > 0 ? bundle.bobFactor : currentState.bobFactor,
      repoImpact: bundle.repoImpact.length > 0 ? bundle.repoImpact : currentState.repoImpact,
      modeUsage: bundle.modeUsage.length > 0 ? bundle.modeUsage : currentState.modeUsage,
      languages: bundle.languages.length > 0 ? bundle.languages : currentState.languages,
      dataSource: 'csv',
      syncStatus: 'idle',
      today: {
        ...currentState.today,
        lastSyncTimestamp: new Date().toLocaleTimeString(),
      },
    };
    cacheService.saveMetrics(currentState);
    broadcastMetricsUpdate();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWidgetWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handler Registrations
ipcMain.handle(IPC_CHANNELS.GET_METRICS, () => {
  return currentState;
});

ipcMain.handle(IPC_CHANNELS.GET_SETTINGS, () => {
  return currentSettings;
});

ipcMain.handle(IPC_CHANNELS.UPDATE_SETTINGS, (_event, newSettings: Partial<SyncSettings>) => {
  currentSettings = { ...currentSettings, ...newSettings };
  const win = getWidgetWindow();
  if (win && typeof newSettings.alwaysOnTop === 'boolean') {
    win.setAlwaysOnTop(newSettings.alwaysOnTop);
  }
  return currentSettings;
});

ipcMain.handle(IPC_CHANNELS.TRIGGER_SYNC, async () => {
  return triggerSync();
});

ipcMain.handle(IPC_CHANNELS.OPEN_AUTH_WINDOW, async () => {
  const authenticated = await openAuthWindow(currentSettings.portalUrl);
  if (authenticated) {
    await triggerSync();
  }
  return authenticated;
});

ipcMain.handle(IPC_CHANNELS.SELECT_TEAM, async (_event, teamId: string) => {
  const metrics = await liveRestService.fetchTeamUsageMetrics(teamId);
  if (metrics) {
    currentState = {
      ...currentState,
      accountPlan: metrics,
      selectedTeamId: teamId,
    };
    cacheService.saveMetrics(currentState);
    broadcastMetricsUpdate();
  }
  return currentState;
});

ipcMain.handle(IPC_CHANNELS.TOGGLE_ALWAYS_ON_TOP, (_event, enabled: boolean) => {
  const win = getWidgetWindow();
  if (win) {
    // On macOS, floating/status level ensures true always-on-top over other apps
    if (process.platform === 'darwin') {
      win.setAlwaysOnTop(enabled, enabled ? 'floating' : 'normal');
    } else {
      win.setAlwaysOnTop(enabled);
    }
    currentSettings.alwaysOnTop = enabled;
  }
  return enabled;
});

ipcMain.on(IPC_CHANNELS.MINIMIZE_WINDOW, () => {
  const win = getWidgetWindow();
  if (win) win.minimize();
});

ipcMain.on(IPC_CHANNELS.CLOSE_WINDOW, () => {
  const win = getWidgetWindow();
  if (win) win.hide();
});

async function triggerSync(): Promise<BobalyticsMetricsState> {
  currentState = {
    ...currentState,
    syncStatus: 'syncing',
  };
  broadcastMetricsUpdate();

  // 1. Attempt Live REST synchronization via active portal session cookies
  const liveData = await liveRestService.fetchLiveBobalyticsMetrics();
  if (liveData) {
    currentState = {
      ...liveData,
      syncStatus: 'idle',
      dataSource: 'live',
    };
  } else {
    // 2. Fall back to cached / latest state if live fetch is not available
    currentState = {
      ...currentState,
      syncStatus: 'idle',
      today: {
        ...currentState.today,
        lastSyncTimestamp: new Date().toLocaleTimeString(),
      },
    };
  }

  cacheService.saveMetrics(currentState);
  broadcastMetricsUpdate();
  return currentState;
}
