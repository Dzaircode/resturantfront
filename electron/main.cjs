const { app, BrowserWindow, ipcMain, Menu, shell, dialog } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const net = require('net');
const path = require('path');

let djangoProcess;
let mainWindow;
let stoppingBackend = false;
let backendPort = 0; // resolved dynamically at startup

// ─── Logging ────────────────────────────────────────────────────────────────

function resolvedLogDir() {
  const d = path.join(app.getPath('userData'), 'logs');
  fs.mkdirSync(d, { recursive: true });
  return d;
}

function logMain(message) {
  const line = `[${new Date().toISOString()}] [main] ${message}`;
  console.log(line);
  try { fs.appendFileSync(path.join(resolvedLogDir(), 'main.log'), line + '\n'); } catch (_) {}
}

function logBackend(message) {
  const line = `[${new Date().toISOString()}] [backend] ${String(message).trimEnd()}`;
  console.log(line);
  try { fs.appendFileSync(path.join(resolvedLogDir(), 'backend.log'), line + '\n'); } catch (_) {}
}

// ─── Free-port probe ─────────────────────────────────────────────────────────

function findFreePort(preferred) {
  return new Promise((resolve) => {
    const probe = net.createServer();
    probe.unref();
    probe.on('error', () => {
      // preferred is busy — ask the OS for any free port
      const fallback = net.createServer();
      fallback.unref();
      fallback.listen(0, '127.0.0.1', () => {
        const p = fallback.address().port;
        fallback.close(() => resolve(p));
      });
    });
    probe.listen(preferred, '127.0.0.1', () => {
      probe.close(() => resolve(preferred));
    });
  });
}

// ─── Single-instance lock ────────────────────────────────────────────────────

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

// ─── Resource path helper ────────────────────────────────────────────────────

function getResourcePath(relativePath) {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, relativePath);
  }
  return path.resolve(__dirname, '..', '..', relativePath);
}

// ─── DB / Media bootstrap ────────────────────────────────────────────────────

function copyInitialDatabase() {
  const dataDir = app.getPath('userData');
  const dbTarget = path.join(dataDir, 'db.sqlite3');
  const dbSource = getResourcePath(path.join('backend', 'db.sqlite3'));
  fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(dbTarget)) {
    try {
      fs.copyFileSync(dbSource, dbTarget);
      logMain(`Initial database copied to ${dbTarget}`);
    } catch (e) {
      logMain(`WARNING: could not copy initial database: ${e.message}`);
    }
  }
}

function copyInitialMedia() {
  const mediaTarget = path.join(app.getPath('userData'), 'media');
  const mediaSource = getResourcePath(path.join('backend', 'media'));
  fs.mkdirSync(mediaTarget, { recursive: true });
  if (fs.existsSync(mediaSource)) {
    try {
      fs.cpSync(mediaSource, mediaTarget, { recursive: true, errorOnExist: false });
    } catch (e) {
      logMain(`WARNING: could not copy initial media: ${e.message}`);
    }
  }
}

// ─── Backend health-check ────────────────────────────────────────────────────
// Polls every 200 ms (was 500 ms) so we notice readiness ~300 ms sooner on average.

function waitForBackend(port, retries = 75) {
  return new Promise((resolve, reject) => {
    const attempt = (remaining) => {
      const req = http.get(
        { host: '127.0.0.1', port, path: '/admin/login/' },
        (res) => {
          res.resume();
          if (res.statusCode && res.statusCode < 500) {
            resolve();
          } else if (remaining <= 0) {
            reject(new Error(`Backend returned HTTP ${res.statusCode}`));
          } else {
            setTimeout(() => attempt(remaining - 1), 200);
          }
        }
      );
      req.on('error', () => {
        if (remaining <= 0) reject(new Error('Backend did not respond after 15 s'));
        else setTimeout(() => attempt(remaining - 1), 200);
      });
      req.setTimeout(1000, () => req.destroy());
    };
    attempt(retries);
  });
}

// ─── Backend spawn / stop ────────────────────────────────────────────────────
// onedir layout: resources/backend/daroui-backend/daroui-backend.exe
// The exe loads its DLLs from the same directory — no temp-dir extraction needed.

function startBackend(port) {
  copyInitialDatabase();
  copyInitialMedia();

  const backendExe = getResourcePath(
    path.join('backend', 'daroui-backend', 'daroui-backend.exe')
  );
  logMain(`spawn: ${backendExe}  port=${port}`);

  djangoProcess = spawn(backendExe, [], {
    cwd: path.dirname(backendExe), // must be the onedir folder so DLLs resolve
    env: {
      ...process.env,
      DAROUI_DATA_DIR: app.getPath('userData'),
      DAROUI_PORT: String(port),
    },
    detached: false,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  djangoProcess.stdout.on('data', (d) => logBackend(d));
  djangoProcess.stderr.on('data', (d) => logBackend(`STDERR: ${d}`));
  djangoProcess.on('error', (e) => logBackend(`spawn error: ${e.message}`));

  const onExit = (code, signal) => {
    logBackend(`exited code=${code} signal=${signal}`);
    if (stoppingBackend) return;
    logBackend('unexpected exit — restarting in 1 s');
    djangoProcess = undefined;
    setTimeout(() => { if (!stoppingBackend) startBackend(port); }, 1000);
  };
  djangoProcess.on('exit', onExit);
  djangoProcess.on('close', onExit);
}

function stopBackend() {
  if (!djangoProcess || djangoProcess.killed) return;
  stoppingBackend = true;
  logMain('Stopping backend…');
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(djangoProcess.pid), '/f', '/t'], { windowsHide: true });
  } else {
    djangoProcess.kill();
  }
  djangoProcess = undefined;
}

// ─── Backup ──────────────────────────────────────────────────────────────────

const BACKUP_KEEP = 14;
const dbPath = () => path.join(app.getPath('userData'), 'db.sqlite3');
const backupsDir = () => path.join(app.getPath('userData'), 'backups');

function createBackup(silent = true) {
  const source = dbPath();
  if (!fs.existsSync(source)) {
    if (!silent) dialog.showErrorBox('Sauvegarde', 'Aucune base de données trouvée.');
    return false;
  }
  fs.mkdirSync(backupsDir(), { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const target = path.join(backupsDir(), `db-${stamp}.sqlite3`);
  try {
    fs.copyFileSync(source, target);
    logMain(`backup created: ${target}`);
    const files = fs.readdirSync(backupsDir())
      .filter((f) => f.startsWith('db-') && f.endsWith('.sqlite3'))
      .sort();
    while (files.length > BACKUP_KEEP) fs.unlinkSync(path.join(backupsDir(), files.shift()));
    return true;
  } catch (e) {
    logMain(`backup failed: ${e.message}`);
    if (!silent) dialog.showErrorBox('Sauvegarde', `Échec:\n${e.message}`);
    return false;
  }
}

// ─── Menu ────────────────────────────────────────────────────────────────────

function openFolder(folder) {
  fs.mkdirSync(folder, { recursive: true });
  shell.openPath(folder);
}

function buildMenu() {
  const template = [
    {
      label: 'Fichier',
      submenu: [
        {
          label: 'Créer une sauvegarde',
          accelerator: 'CmdOrCtrl+S',
          click: () => {
            if (createBackup(false)) {
              dialog.showMessageBox(mainWindow, {
                type: 'info',
                message: 'Sauvegarde créée avec succès.',
                detail: `Emplacement : ${backupsDir()}`
              });
            }
          }
        },
        {
          label: 'Ouvrir le dossier de sauvegardes',
          click: () => openFolder(backupsDir())
        },
        { type: 'separator' },
        {
          label: 'Ouvrir les journaux',
          click: () => openFolder(path.join(app.getPath('userData'), 'logs'))
        },
        { type: 'separator' },
        { label: 'Quitter', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() }
      ]
    },
    {
      label: 'Affichage',
      submenu: [
        { role: 'reload', label: 'Recharger' },
        { role: 'forceReload', label: 'Recharger (forcer)' },
        { role: 'toggleDevTools', label: 'Outils de développement' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Zoom par défaut' },
        { role: 'zoomIn', label: 'Zoom avant' },
        { role: 'zoomOut', label: 'Zoom arrière' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Plein écran' }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ─── Loading / error pages (white theme) ────────────────────────────────────

function makeLoadingPage() {
  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<title>Daroui</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#fff;color:#374151;font-family:system-ui,sans-serif;
  display:flex;justify-content:center;align-items:center;height:100vh}
.box{text-align:center}
.spinner{width:44px;height:44px;border:4px solid #e5e7eb;border-top-color:#ef4444;
  border-radius:50%;animation:spin .8s linear infinite;margin:0 auto 1.25rem}
@keyframes spin{to{transform:rotate(360deg)}}
p{color:#6b7280;font-size:.95rem}
</style></head>
<body><div class="box"><div class="spinner"></div><p>Démarrage du service…</p></div></body></html>`;
  return 'data:text/html;base64,' + Buffer.from(html).toString('base64');
}

function makeErrorPage(msg) {
  const safe = String(msg).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<title>Daroui – Erreur</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#fff;color:#374151;font-family:system-ui,sans-serif;
  display:flex;justify-content:center;align-items:center;height:100vh}
.box{max-width:520px;padding:2rem;text-align:center}
h1{color:#ef4444;font-size:1.35rem;margin-bottom:1rem}
p{color:#6b7280;line-height:1.6;margin-bottom:.75rem}
code{font-size:.8rem;color:#374151;word-break:break-all;display:block;
  background:#f3f4f6;padding:.6rem;border-radius:6px;text-align:left;margin-top:.5rem;
  border:1px solid #e5e7eb}
.hint{margin-top:1.5rem;font-size:.82rem;color:#9ca3af}
</style></head>
<body><div class="box">
<h1>&#9888; Le service backend n'a pas pu démarrer</h1>
<p>${safe}</p>
<p>Consultez les journaux pour plus de détails :
<code>%APPDATA%\\Daroui Desktop\\logs\\backend.log</code></p>
<p class="hint">Fermez et relancez l'application pour réessayer.</p>
</div></body></html>`;
  return 'data:text/html;base64,' + Buffer.from(html).toString('base64');
}

// ─── Window ──────────────────────────────────────────────────────────────────

function createWindow(port) {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    title: 'Daroui',
    icon: path.join(__dirname, '..', 'build', 'logo.png'),
    backgroundColor: '#ffffff',
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      // Port delivered to preload without any IPC round-trip
      additionalArguments: [`--daroui-port=${port}`],
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('page-title-updated', (e) => e.preventDefault());
  mainWindow.on('closed', () => { mainWindow = undefined; });
  return mainWindow;
}

function loadApp(win) {
  if (process.env.NODE_ENV === 'development' && !app.isPackaged) {
    win.loadURL('http://localhost:5173');
    win.webContents.openDevTools();
  } else {
    // base:'./' in vite.config.ts makes all asset paths relative — loadFile works from asar
    win.loadFile(path.join(__dirname, '..', 'build', 'index.html'));
  }
}

// ─── Printer settings (persisted to userData/printer-settings.json) ──────────

function printerSettingsPath() {
  return path.join(app.getPath('userData'), 'printer-settings.json');
}

function loadPrinterSettings() {
  try {
    const f = printerSettingsPath();
    if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch (e) {
    logMain(`loadPrinterSettings error: ${e.message}`);
  }
  return { deviceName: '', paperWidth: 80 };
}

function savePrinterSettings(settings) {
  try {
    fs.writeFileSync(printerSettingsPath(), JSON.stringify(settings, null, 2));
  } catch (e) {
    logMain(`savePrinterSettings error: ${e.message}`);
  }
}

// ─── Print helper ─────────────────────────────────────────────────────────────

/**
 * Create a temporary hidden (or visible) BrowserWindow, load the receipt HTML,
 * wait for layout, then call webContents.print().
 * Returns Promise<{ success, errorType }>.
 */
function runPrint(htmlBase64, printOpts, silent) {
  return new Promise((resolve) => {
    const win = new BrowserWindow({
      width: 600,
      height: 800,
      show: !silent, // hidden for silent attempts, visible for dialog fallback
      webPreferences: { nodeIntegration: false, contextIsolation: true },
    });

    win.webContents.once('did-finish-load', () => {
      // Give Chromium 350 ms to complete layout before printing
      setTimeout(() => {
        const opts = { ...printOpts, silent };
        win.webContents.print(opts, (success, errorType) => {
          logMain(
            `print silent=${silent} success=${success} ` +
            `device="${printOpts.deviceName || ''}" ` +
            `width=${Math.round((printOpts.pageSize?.width || 80000) / 1000)}mm ` +
            `error="${errorType || ''}"`
          );
          try { if (!win.isDestroyed()) win.close(); } catch (_) {}
          resolve({ success, errorType: errorType || '' });
        });
      }, 350);
    });

    win.loadURL('data:text/html;base64,' + htmlBase64);
  });
}

// ─── IPC handlers ─────────────────────────────────────────────────────────────

ipcMain.handle('get-printers', async () => {
  try {
    if (!mainWindow || mainWindow.isDestroyed()) return [];
    // getPrintersAsync added in Electron 22; fall back to sync getPrinters for older builds
    if (typeof mainWindow.webContents.getPrintersAsync === 'function') {
      return await mainWindow.webContents.getPrintersAsync();
    }
    return mainWindow.webContents.getPrinters();
  } catch (e) {
    logMain(`get-printers error: ${e.message}`);
    return [];
  }
});

ipcMain.handle('get-printer-settings', () => loadPrinterSettings());

ipcMain.handle('save-printer-settings', (_event, settings) => {
  savePrinterSettings(settings);
});

ipcMain.handle('print-receipt', async (_event, { html, deviceName, paperWidth }) => {
  const saved = loadPrinterSettings();
  const device = (deviceName !== undefined ? deviceName : saved.deviceName) || '';
  const widthMm = Number(paperWidth || saved.paperWidth || 80);
  const widthMicrons = widthMm * 1000;

  const encoded = Buffer.from(String(html)).toString('base64');

  const printOpts = {
    printBackground: true,
    margins: { marginType: 'none' },
    pageSize: { width: widthMicrons, height: 297000 }, // height: generous A4; thermal cuts automatically
    color: false,
  };
  if (device) printOpts.deviceName = device;

  // First attempt: silent (no OS dialog)
  const result = await runPrint(encoded, printOpts, true);

  if (!result.success) {
    logMain(`silent print failed (${result.errorType}) — opening system print dialog`);
    // Fallback: show the OS print dialog in a visible window
    // Remove deviceName so the dialog lets the user pick any printer
    const dialogOpts = { ...printOpts };
    delete dialogOpts.deviceName;
    return runPrint(encoded, dialogOpts, false);
  }

  return result;
});

// ─── App lifecycle ───────────────────────────────────────────────────────────

if (gotSingleInstanceLock) {
  app.whenReady().then(async () => {
    buildMenu();

    backendPort = await findFreePort(8765);
    logMain(`port=${backendPort}`);

    // Always create the window first; show spinner while backend boots
    const win = createWindow(backendPort);
    win.loadURL(makeLoadingPage());

    const spawnAt = Date.now();
    logMain(`spawn at ${new Date(spawnAt).toISOString()}`);
    startBackend(backendPort);

    try {
      await waitForBackend(backendPort);
      const readyAt = Date.now();
      logMain(`ready at ${new Date(readyAt).toISOString()}  duration=${((readyAt - spawnAt) / 1000).toFixed(2)}s`);
      loadApp(win);
      createBackup(true);
    } catch (err) {
      const failAt = Date.now();
      logMain(`failed at ${new Date(failAt).toISOString()}  duration=${((failAt - spawnAt) / 1000).toFixed(2)}s  error=${err.message}`);
      // Window stays open — user sees a helpful error instead of a blank screen
      win.loadURL(makeErrorPage(err.message));
    }

    app.on('activate', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      } else {
        const w = createWindow(backendPort);
        loadApp(w);
      }
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    stopBackend();
    app.quit();
  }
});

app.on('will-quit', stopBackend);
