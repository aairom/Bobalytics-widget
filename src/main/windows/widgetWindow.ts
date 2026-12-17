import { BrowserWindow, app } from 'electron';
import path from 'node:path';

let widgetWindow: BrowserWindow | null = null;

export function createWidgetWindow(): BrowserWindow {
  if (widgetWindow && !widgetWindow.isDestroyed()) {
    widgetWindow.focus();
    return widgetWindow;
  }

  widgetWindow = new BrowserWindow({
    width: 380,
    height: 600,
    minWidth: 320,
    minHeight: 400,
    maxWidth: 500,
    maxHeight: 900,
    frame: false,
    transparent: true,
    hasShadow: true,
    alwaysOnTop: true,
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    widgetWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    widgetWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  widgetWindow.on('closed', () => {
    widgetWindow = null;
  });

  return widgetWindow;
}

export function getWidgetWindow(): BrowserWindow | null {
  return widgetWindow;
}
