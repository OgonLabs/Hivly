import { renderEditedCanvas, encodeCanvas } from './pipeline.js';
import { formatOutputName } from './presets.js';

let jszipPromise = null;

export function loadJSZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip);
  if (!jszipPromise) {
    jszipPromise = new Promise((resolve, reject) => {
      const sc = document.createElement('script');
      sc.src = '/js/jszip.min.js';
      sc.async = true;
      sc.onload = () => (window.JSZip ? resolve(window.JSZip) : reject(new Error('ZIP library failed to load')));
      sc.onerror = () => {
        jszipPromise = null;
        reject(new Error('Could not load ZIP library'));
      };
      document.head.appendChild(sc);
    });
  }
  return jszipPromise;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function uniqueFilename(name, used) {
  if (!used.has(name)) {
    used.add(name);
    return name;
  }
  const dot = name.lastIndexOf('.');
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';
  let n = 2;
  while (used.has(`${stem}-${n}${ext}`)) n++;
  const finalName = `${stem}-${n}${ext}`;
  used.add(finalName);
  return finalName;
}

export function fmtBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(2)} MB`;
}

export async function exportSingle(item, settings, logoImg, idx = 0) {
  const { canvas, fullW, fullH, mime } = renderEditedCanvas(item, settings, logoImg, 0);
  const blob = await encodeCanvas(canvas, mime, settings.quality);
  const name = formatOutputName(item.name, settings, idx, fullW, fullH, mime);
  downloadBlob(blob, name);
  return { name, bytes: blob.size, w: fullW, h: fullH };
}

export async function exportBatchZip(items, settings, logoImg, opts = {}) {
  const { onProgress, signal } = opts;
  const JSZip = await loadJSZip();
  const zip = new JSZip();
  const used = new Set();
  let totalBytes = 0;

  for (let i = 0; i < items.length; i++) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const item = items[i];
    if (onProgress) onProgress({ done: i, total: items.length, name: item.name });
    const { canvas, fullW, fullH, mime } = renderEditedCanvas(item, settings, logoImg, 0);
    const blob = await encodeCanvas(canvas, mime, settings.quality);
    const name = uniqueFilename(formatOutputName(item.name, settings, i, fullW, fullH, mime), used);
    zip.file(name, blob);
    totalBytes += blob.size;
    await new Promise(r => setTimeout(r, 0));
  }

  if (onProgress) onProgress({ done: items.length, total: items.length, name: 'Packing ZIP…' });
  const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 5 } });
  const zipName = `hivly-bulk-images-${items.length}.zip`;
  downloadBlob(zipBlob, zipName);
  return { zipName, zipBytes: zipBlob.size, totalBytes, count: items.length };
}
