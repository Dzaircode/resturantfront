const { app, BrowserWindow } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

let djangoProcess;
let mainWindow;

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (!mainWindow.isVisible()) mainWindow.show();
    mainWindow.focus();
  });
}

function getResourcePath(relativePath) {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, relativePath);
  }
  return path.resolve(__dirname, '..', '..', relativePath);
}

function copyInitialDatabase() {
  const dataDir = app.getPath('userData');
  const dbTarget = path.join(dataDir, 'db.sqlite3');
  const dbSource = getResourcePath(path.join('backend', 'db.sqlite3'));

  fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(dbTarget)) {
    fs.copyFileSync(dbSource, dbTarget);
  }
}

function copyInitialMedia() {
  const mediaTarget = path.join(app.getPath('userData'), 'media');
  const mediaSource = getResourcePath(path.join('backend', 'media'));

  fs.mkdirSync(mediaTarget, { recursive: true });
  if (fs.existsSync(mediaSource)) {
    fs.cpSync(mediaSource, mediaTarget, { recursive: true, errorOnExist: false });
  }
}

function waitForBackend(port, retries = 60) {
  return new Promise((resolve, reject) => {
    const attempt = (remaining) => {
      const request = http.get(
        { host: '127.0.0.1', port, path: '/admin/login/' },
        (response) => {
          response.resume();
          if (response.statusCode && response.statusCode < 500) {
            resolve();
          } else if (remaining <= 0) {
            reject(new Error(`Backend returned HTTP ${response.statusCode}`));
          } else {
            setTimeout(() => attempt(remaining - 1), 500);
          }
        }
      );
      request.on('error', () => {
        if (remaining <= 0) {
          reject(new Error('Backend did not start'));
        } else {
          setTimeout(() => attempt(remaining - 1), 500);
        }
      });
      request.setTimeout(2000, () => request.destroy());
    };
    attempt(retries);
  });
}

function startBackend() {
  copyInitialDatabase();
  copyInitialMedia();
  const backendPath = getResourcePath(path.join('backend', 'daroui-backend.exe'));
  djangoProcess = spawn(backendPath, [], {
    cwd: path.dirname(backendPath),
    env: {
      ...process.env,
      DAROUI_DATA_DIR: app.getPath('userData')
    },
    windowsHide: true
  });

  djangoProcess.stdout.on('data', (data) => console.log(`[django] ${data}`));
  djangoProcess.stderr.on('data', (data) => console.error(`[django-err] ${data}`));
  djangoProcess.on('error', (error) => console.error('Failed to start backend:', error));
}

function stopBackend() {
  if (!djangoProcess || djangoProcess.killed) return;
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(djangoProcess.pid), '/f', '/t'], {
      windowsHide: true
    });
  } else {
    djangoProcess.kill();
  }
  djangoProcess = undefined;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  if (process.env.NODE_ENV === 'development' && !app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.resolve(__dirname, '..', 'build', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = undefined;
  });
}

if (gotSingleInstanceLock) {
  app.whenReady().then(async () => {
    startBackend();
    await waitForBackend(8765);
    createWindow();
    app.on('activate', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        if (!mainWindow.isVisible()) mainWindow.show();
        mainWindow.focus();
      } else {
        createWindow();
      }
    });
  }).catch((error) => {
    console.error('Failed to start Daroui Desktop:', error);
    stopBackend();
    app.quit();
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    stopBackend();
    app.quit();
  }
});

app.on('will-quit', stopBackend);
