import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/constants';
import type { BobalyticsMetricsState, SyncSettings } from '../shared/types';

export const electronApi = {
  getMetrics: (): Promise<BobalyticsMetricsState> => {
    return ipcRenderer.invoke(IPC_CHANNELS.GET_METRICS);
  },
  triggerSync: (): Promise<BobalyticsMetricsState> => {
    return ipcRenderer.invoke(IPC_CHANNELS.TRIGGER_SYNC);
  },
  getSettings: (): Promise<SyncSettings> => {
    return ipcRenderer.invoke(IPC_CHANNELS.GET_SETTINGS);
  },
  updateSettings: (settings: Partial<SyncSettings>): Promise<SyncSettings> => {
    return ipcRenderer.invoke(IPC_CHANNELS.UPDATE_SETTINGS, settings);
  },
  selectTeam: (teamId: string): Promise<BobalyticsMetricsState> => {
    return ipcRenderer.invoke(IPC_CHANNELS.SELECT_TEAM, teamId);
  },
  openAuthWindow: (): Promise<boolean> => {
    return ipcRenderer.invoke(IPC_CHANNELS.OPEN_AUTH_WINDOW);
  },
  toggleAlwaysOnTop: (enabled: boolean): Promise<boolean> => {
    return ipcRenderer.invoke(IPC_CHANNELS.TOGGLE_ALWAYS_ON_TOP, enabled);
  },
  minimizeWindow: (): void => {
    ipcRenderer.send(IPC_CHANNELS.MINIMIZE_WINDOW);
  },
  closeWindow: (): void => {
    ipcRenderer.send(IPC_CHANNELS.CLOSE_WINDOW);
  },
  onMetricsUpdated: (callback: (metrics: BobalyticsMetricsState) => void) => {
    const subscription = (_event: Electron.IpcRendererEvent, metrics: BobalyticsMetricsState) => callback(metrics);
    ipcRenderer.on(IPC_CHANNELS.METRICS_UPDATED, subscription);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.METRICS_UPDATED, subscription);
    };
  },
};

contextBridge.exposeInMainWorld('electronApi', electronApi);

export type ElectronApi = typeof electronApi;
