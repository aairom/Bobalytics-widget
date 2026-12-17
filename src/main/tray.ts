import { Tray, Menu, nativeImage, app } from 'electron';
import { getWidgetWindow, createWidgetWindow } from './windows/widgetWindow';

let tray: Tray | null = null;

export function setupTray(onTriggerSync: () => void): Tray {
  // Create simple 16x16 icon programmatically if file doesn't exist
  const icon = nativeImage.createEmpty();
  
  tray = new Tray(icon);
  tray.setToolTip('Bobalytics Desktop Widget');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show Bobalytics Widget',
      click: () => {
        const win = getWidgetWindow() || createWidgetWindow();
        win.show();
        win.focus();
      },
    },
    {
      label: 'Sync Data Now',
      click: () => {
        onTriggerSync();
      },
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('click', () => {
    const win = getWidgetWindow() || createWidgetWindow();
    if (win.isVisible()) {
      win.hide();
    } else {
      win.show();
      win.focus();
    }
  });

  return tray;
}
