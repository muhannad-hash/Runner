import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';
import { ConfigStore } from './lib/config-store';
import { parseEnvFile } from './lib/env-parser';
import { ProcessManager } from './lib/process-manager';

if (started) {
  app.quit();
}

const configStore = new ConfigStore();
const processManager = new ProcessManager();
let mainWindow: BrowserWindow | null = null;

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }
};

// --- IPC Handlers ---

// Config CRUD
ipcMain.handle('config:loadAll', () => {
  return configStore.loadAll();
});

ipcMain.handle('config:save', (_event, config) => {
  return configStore.save(config);
});

ipcMain.handle('config:delete', (_event, id: string) => {
  configStore.delete(id);
});

// Env file loading
ipcMain.handle('env:load', (_event, dirPath: string) => {
  return parseEnvFile(dirPath);
});

// Process management
ipcMain.handle('process:start', (_event, config) => {
  processManager.start(
    config,
    (configId, data) => {
      mainWindow?.webContents.send('process:output', configId, data);
    },
    (configId, code) => {
      mainWindow?.webContents.send('process:exit', configId, code);
    },
  );
});

ipcMain.handle('process:stop', (_event, id: string) => {
  processManager.stop(id);
});

ipcMain.handle('process:isRunning', (_event, id: string) => {
  return processManager.isRunning(id);
});

// Dialog
ipcMain.handle('dialog:open-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openDirectory'],
  });
  if (result.canceled) return null;
  return result.filePaths[0];
});

// --- App Lifecycle ---

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('before-quit', () => {
  processManager.stopAll();
});
