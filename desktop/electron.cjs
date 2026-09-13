const { app, BrowserWindow, ipcMain, net, dialog } = require('electron');
const path = require('node:path');
const { autoUpdater } = require('electron-updater');

const isDev = !app.isPackaged;

// Where updates are fetched from: the same backend that serves the website
// and the installer download. Override with ORBIX_UPDATE_URL for production.
const UPDATE_SERVER_URL = process.env.ORBIX_UPDATE_URL || 'http://localhost:5000';
// In production the window loads the live website so every website change is
// instantly reflected in the desktop app — no reinstall required.
const WEB_APP_URL = process.env.ORBIX_WEB_URL || '';

// Only the NSIS install target supports in-place auto-updates; the portable
// build is expected to be replaced manually.
const canAutoUpdate = !isDev && process.platform === 'win32' && !process.argv.includes('--portable');

autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;
autoUpdater.logger = console;
autoUpdater.logger.transports.file.level = 'info';

let mainWindow = null;
let updateState = { status: 'idle', version: null, progress: 0 };

const sendUpdateState = (patch) => {
  updateState = { ...updateState, ...patch };
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('orbix:update-state', updateState);
  }
};

const setUpdaterListeners = () => {
  autoUpdater.on('checking-for-update', () => {
    sendUpdateState({ status: 'checking' });
  });

  autoUpdater.on('update-available', (info) => {
    console.log(`[Orbix] Update available: ${app.getVersion()} -> ${info.version}. Downloading...`);
    sendUpdateState({ status: 'downloading', version: info.version, progress: 0 });
  });

  autoUpdater.on('update-not-available', (info) => {
    console.log(`[Orbix] Up to date (${app.getVersion()}).`);
    sendUpdateState({ status: 'idle', version: info?.version || null, progress: 0 });
  });

  autoUpdater.on('download-progress', (progress) => {
    sendUpdateState({
      status: 'downloading',
      version: progress.version || updateState.version,
      progress: Math.round(progress.percent || 0),
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    console.log(`[Orbix] Update ${info.version} downloaded. Will install on quit (or on user action).`);
    sendUpdateState({ status: 'ready', version: info.version, progress: 100 });
  });

  autoUpdater.on('error', (error) => {
    console.warn('[Orbix] Auto-update error:', error?.message || error);
    sendUpdateState({ status: 'error', message: error?.message || String(error) });
  });
};

const checkForUpdates = () => {
  if (!canAutoUpdate) {
    // Dev and portable builds: fall back to the lightweight web-version poll
    // so the running window still picks up website changes by reloading.
    void (async () => {
      try {
        const response = await net.fetch(`${UPDATE_SERVER_URL}/api/v1/meta/client-version`);
        if (!response.ok) return;
        const payload = await response.json();
        const latest = String(payload?.data?.version || '').trim();
        const match = latest.match(/\d+(\.\d+)*/);
        if (match && compareVersions(match[0], app.getVersion()) > 0 && mainWindow && !mainWindow.isDestroyed()) {
          console.log(`[Orbix] Newer web build ${match[0]} available. Reloading window.`);
          mainWindow.webContents.reload();
        }
      } catch (error) {
        console.warn('[Orbix] Web update check skipped:', error.message);
      }
    })();
    return;
  }

  autoUpdater.setFeedURL({
    provider: 'generic',
    url: `${UPDATE_SERVER_URL}/downloads/`,
  });

  void autoUpdater.checkForUpdates().catch((error) => {
    console.warn('[Orbix] Update check failed:', error?.message || error);
  });
};

const compareVersions = (a, b) => {
  const partsA = String(a).split('.').map(Number);
  const partsB = String(b).split('.').map(Number);
  const length = Math.max(partsA.length, partsB.length);

  for (let index = 0; index < length; index += 1) {
    const partA = partsA[index] || 0;
    const partB = partsB[index] || 0;
    if (partA > partB) return 1;
    if (partA < partB) return -1;
  }

  return 0;
};

function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1280,
    minHeight: 800,
    backgroundColor: '#0d0d0d',
    title: 'Orbix Inventory',
    show: false,
       webPreferences: {
         contextIsolation: true,
         nodeIntegration: false,
         sandbox: true,
         preload: path.join(__dirname, 'preload.cjs'),
       },
  });

  mainWindow = window;
  window.once('ready-to-show', () => window.show());
  window.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    console.error(`[Orbix] Renderer failed to load (${errorCode}): ${errorDescription} - ${validatedURL}`);
  });
  window.webContents.on('render-process-gone', (_event, details) => {
    console.error(`[Orbix] Renderer process exited: ${details.reason}`);
  });
  window.webContents.on('did-finish-load', () => {
    console.log(`[Orbix] Renderer loaded: ${window.webContents.getURL()}`);
    if (isDev || process.argv.includes('--orbix-debug')) {
      window.webContents.openDevTools({ mode: 'detach' });
    }
  });

  if (isDev) {
    void window.loadURL('http://localhost:5173').catch((error) => console.error('[Orbix] Dev load failed:', error));
  } else if (WEB_APP_URL) {
    console.log(`[Orbix] Loading live web app from ${WEB_APP_URL}`);
    void window.loadURL(WEB_APP_URL).catch((error) => console.error('[Orbix] Remote load failed:', error));
  } else {
    const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
    console.log(`[Orbix] Loading frontend from ${indexPath}`);
    void window.loadFile(indexPath).catch((error) => console.error('[Orbix] Production load failed:', error));
  }
}

const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes

app.whenReady().then(() => {
  setUpdaterListeners();

  ipcMain.handle('orbix:get-update-state', () => updateState);
  ipcMain.handle('orbix:install-update', async () => {
    if (updateState.status !== 'ready') {
      return { ok: false, message: 'No downloaded update to install.' };
    }

    const { response } = await dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Install update',
      message: `Install Orbix Inventory ${updateState.version} now?`,
      detail: 'The app will restart to finish installing.',
      buttons: ['Restart now', 'Later'],
      defaultId: 0,
      cancelId: 1,
    });

    if (response === 0) {
      autoUpdater.quitAndInstall(false, true);
    }

    return { ok: true };
  });

  createWindow();
  checkForUpdates();
  setInterval(checkForUpdates, UPDATE_CHECK_INTERVAL_MS);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
