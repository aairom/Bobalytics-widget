"use strict";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const electron = require("electron");
const IPC_CHANNELS = {
  GET_METRICS: "bobalytics:get-metrics",
  TRIGGER_SYNC: "bobalytics:trigger-sync",
  SELECT_TEAM: "bobalytics:select-team",
  GET_SETTINGS: "bobalytics:get-settings",
  UPDATE_SETTINGS: "bobalytics:update-settings",
  METRICS_UPDATED: "bobalytics:metrics-updated",
  OPEN_AUTH_WINDOW: "bobalytics:open-auth-window",
  MINIMIZE_WINDOW: "window:minimize",
  CLOSE_WINDOW: "window:close",
  TOGGLE_ALWAYS_ON_TOP: "window:toggle-always-on-top"
};
const electronApi = {
  getMetrics: () => {
    return electron.ipcRenderer.invoke(IPC_CHANNELS.GET_METRICS);
  },
  triggerSync: () => {
    return electron.ipcRenderer.invoke(IPC_CHANNELS.TRIGGER_SYNC);
  },
  getSettings: () => {
    return electron.ipcRenderer.invoke(IPC_CHANNELS.GET_SETTINGS);
  },
  updateSettings: (settings) => {
    return electron.ipcRenderer.invoke(IPC_CHANNELS.UPDATE_SETTINGS, settings);
  },
  selectTeam: (teamId) => {
    return electron.ipcRenderer.invoke(IPC_CHANNELS.SELECT_TEAM, teamId);
  },
  openAuthWindow: () => {
    return electron.ipcRenderer.invoke(IPC_CHANNELS.OPEN_AUTH_WINDOW);
  },
  toggleAlwaysOnTop: (enabled) => {
    return electron.ipcRenderer.invoke(IPC_CHANNELS.TOGGLE_ALWAYS_ON_TOP, enabled);
  },
  minimizeWindow: () => {
    electron.ipcRenderer.send(IPC_CHANNELS.MINIMIZE_WINDOW);
  },
  closeWindow: () => {
    electron.ipcRenderer.send(IPC_CHANNELS.CLOSE_WINDOW);
  },
  onMetricsUpdated: (callback) => {
    const subscription = (_event, metrics) => callback(metrics);
    electron.ipcRenderer.on(IPC_CHANNELS.METRICS_UPDATED, subscription);
    return () => {
      electron.ipcRenderer.removeListener(IPC_CHANNELS.METRICS_UPDATED, subscription);
    };
  }
};
electron.contextBridge.exposeInMainWorld("electronApi", electronApi);
exports.electronApi = electronApi;
