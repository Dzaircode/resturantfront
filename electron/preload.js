const { contextBridge, ipcRenderer } = require('electron');

// Main process passes the dynamically-chosen port via additionalArguments.
// process.argv in the preload context contains those extra flags.
const portArg = process.argv.find((a) => a.startsWith('--daroui-port='));
const apiPort = portArg ? parseInt(portArg.split('=')[1], 10) : 8765;

contextBridge.exposeInMainWorld('electron', {
  platform: process.platform,
});

contextBridge.exposeInMainWorld('daroui', {
  apiPort,
  apiBaseUrl: `http://127.0.0.1:${apiPort}`,
  wsBaseUrl:  `ws://127.0.0.1:${apiPort}`,

  // ── Thermal receipt printing ──────────────────────────────────────────────
  // html       : complete HTML document string
  // opts.deviceName : printer name ('' = system default)
  // opts.paperWidth : 58 | 80  (millimetres)
  // Returns Promise<{ success: boolean; errorType: string }>
  printReceipt: (html, opts = {}) =>
    ipcRenderer.invoke('print-receipt', { html, ...opts }),

  // Returns Promise<Array<{ name, isDefault, status, description }>>
  getPrinters: () => ipcRenderer.invoke('get-printers'),

  // Returns Promise<{ deviceName: string; paperWidth: 58 | 80 }>
  getPrinterSettings: () => ipcRenderer.invoke('get-printer-settings'),

  // Persists settings to userData/printer-settings.json
  // Returns Promise<void>
  savePrinterSettings: (settings) =>
    ipcRenderer.invoke('save-printer-settings', settings),
});
