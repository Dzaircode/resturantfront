/**
 * Shared thermal-receipt printing utilities.
 *
 * In Electron: delegates to the main process via IPC (webContents.print).
 * In browser/dev: falls back to window.open + window.print.
 */

import { useState, useEffect } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PrinterInfo {
  name: string;
  isDefault: boolean;
  status?: number;
  description?: string;
}

export interface PrinterSettings {
  deviceName: string;  // '' = use system default
  paperWidth: 58 | 80; // millimetres
}

// ─── IPC wrappers (gracefully degrade outside Electron) ──────────────────────

export async function getPrinters(): Promise<PrinterInfo[]> {
  const d = (window as any).daroui;
  if (d?.getPrinters) return d.getPrinters();
  return [];
}

export async function loadPrinterSettings(): Promise<PrinterSettings> {
  const d = (window as any).daroui;
  const s = d?.getPrinterSettings ? await d.getPrinterSettings() : null;
  return {
    deviceName: s?.deviceName ?? '',
    paperWidth: (s?.paperWidth === 58 ? 58 : 80),
  };
}

export async function storePrinterSettings(s: PrinterSettings): Promise<void> {
  const d = (window as any).daroui;
  if (d?.savePrinterSettings) await d.savePrinterSettings(s);
}

/**
 * Send an HTML string to the main process for silent thermal printing.
 * Falls back to window.open if not running inside Electron.
 */
export async function printViaIPC(
  html: string,
  settings: PrinterSettings,
): Promise<void> {
  const d = (window as any).daroui;
  if (d?.printReceipt) {
    const result = await d.printReceipt(html, {
      deviceName: settings.deviceName,
      paperWidth: settings.paperWidth,
    });
    if (!result?.success) {
      console.warn('[printReceipt] failed:', result?.errorType);
    }
    return;
  }
  // Non-Electron fallback
  const w = window.open('', '_blank', 'width=400,height=600');
  if (w) { w.document.write(html); w.document.close(); }
}

// ─── Thermal print CSS ────────────────────────────────────────────────────────

/**
 * Returns a <style> body optimised for 58 mm or 80 mm thermal paper.
 * Inject this directly into the receipt HTML's <style> tag.
 */
export function thermalStyles(widthMm: 58 | 80 = 80): string {
  const bodyMm = widthMm - 8; // 4 mm each side
  return `
    @page { size: ${widthMm}mm auto; margin: 0; }
    *, *::before, *::after { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #fff; }
    body {
      font-family: 'Courier New', Courier, monospace;
      font-size: 11px;
      color: #000;
      background: #fff;
      width: ${bodyMm}mm;
      margin: 0 auto;
      padding: 3mm 0;
    }
    /* Force black text and white/transparent backgrounds for thermal paper */
    * { color: #000 !important; }
    .notes { background: #f0f0f0 !important; }
    .header {
      text-align: center;
      border-bottom: 2px dashed #000;
      padding-bottom: 6px;
      margin-bottom: 10px;
    }
    .title { font-size: 15px; font-weight: bold; margin: 0; text-transform: uppercase; }
    .subtitle { font-size: 10px; margin: 2px 0; }
    .info { font-size: 10px; margin-bottom: 10px; }
    .info p { margin: 1px 0; }
    .notes {
      border: 2px solid #000;
      padding: 4px;
      margin-bottom: 10px;
      font-size: 11px;
      font-weight: bold;
      text-align: center;
      page-break-inside: avoid;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10px;
      margin-bottom: 10px;
      page-break-inside: avoid;
    }
    th { text-align: left; border-bottom: 1px solid #000; padding: 3px 0; }
    td { padding: 2px 0; vertical-align: top; }
    .qty { width: 24px; font-weight: bold; text-align: center; }
    .price { text-align: right; white-space: nowrap; }
    .totals {
      border-top: 2px dashed #000;
      padding-top: 6px;
      margin-bottom: 12px;
      page-break-inside: avoid;
    }
    .row { display: flex; justify-content: space-between; margin: 1px 0; font-size: 11px; }
    .grand-total { font-weight: bold; font-size: 13px; margin-top: 3px; }
    .footer {
      text-align: center;
      font-size: 10px;
      margin-top: 10px;
      border-top: 1px dashed #000;
      padding-top: 6px;
    }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .header, table, tr, .totals, .footer { page-break-inside: avoid; }
    }
  `;
}

// ─── Printer-settings panel (shared UI) ──────────────────────────────────────

/**
 * Compact inline panel rendered inside receipt modals.
 * Saves to userData automatically on change.
 */
export function PrinterSettingsPanel({
  settings,
  setSettings,
  printers,
}: {
  settings: PrinterSettings;
  setSettings: (s: PrinterSettings) => void;
  printers: PrinterInfo[];
}) {
  return (
    <div className="border border-gray-200 rounded-xl p-3 bg-gray-50 space-y-2">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
        Imprimante thermique
      </p>
      <select
        className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-gray-700 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-300"
        value={settings.deviceName}
        onChange={(e) => {
          const s: PrinterSettings = { ...settings, deviceName: e.target.value };
          setSettings(s);
          storePrinterSettings(s);
        }}
      >
        <option value="">— Imprimante par défaut —</option>
        {printers.map((p) => (
          <option key={p.name} value={p.name}>
            {p.name}{p.isDefault ? ' ✓' : ''}
          </option>
        ))}
      </select>
      <div className="flex gap-2">
        {([58, 80] as const).map((w) => (
          <button
            key={w}
            type="button"
            className={`flex-1 py-1 rounded-lg text-xs font-semibold border transition-all ${
              settings.paperWidth === w
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'
            }`}
            onClick={() => {
              const s: PrinterSettings = { ...settings, paperWidth: w };
              setSettings(s);
              storePrinterSettings(s);
            }}
          >
            {w} mm
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── usePrinterSettings hook ──────────────────────────────────────────────────

/** Convenience hook: loads printers + settings, ready for use in any component. */
export function usePrinterSetup() {
  const [printers, setPrinters] = useState<PrinterInfo[]>([]);
  const [printerSettings, setPrinterSettings] = useState<PrinterSettings>({
    deviceName: '',
    paperWidth: 80,
  });

  useEffect(() => {
    loadPrinterSettings().then(setPrinterSettings);
    getPrinters().then(setPrinters);
  }, []);

  return { printers, printerSettings, setPrinterSettings };
}
