import { BrowserWindow, session } from 'electron';

let authWindow: BrowserWindow | null = null;

export async function openAuthWindow(portalUrl: string = 'https://bob.ibm.com/admin/bobalytics'): Promise<boolean> {
  if (authWindow && !authWindow.isDestroyed()) {
    authWindow.focus();
    return true;
  }

  authWindow = new BrowserWindow({
    width: 900,
    height: 700,
    title: 'IBM Bobalytics Authentication',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  await authWindow.loadURL(portalUrl);

  return new Promise((resolve) => {
    authWindow?.on('closed', async () => {
      authWindow = null;
      // Inspect cookies from default session
      const cookies = await session.defaultSession.cookies.get({ domain: 'bob.ibm.com' });
      const hasAuthCookie = cookies.some((c) => c.name.toLowerCase().includes('auth') || c.name.toLowerCase().includes('session') || c.name.toLowerCase().includes('keycloak'));
      resolve(hasAuthCookie || cookies.length > 0);
    });
  });
}
