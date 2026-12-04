// Local file helpers. Files are read with the File API and stay in memory; nothing is uploaded.
import { downloadBlob } from './download';

/** "1.2 MB" (decimal units, like file managers on macOS and phones). */
export function fmtBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '—';
  if (n < 1000) return `${n} B`;
  const units = ['kB', 'MB', 'GB', 'TB'];
  let v = n, i = -1;
  do { v /= 1000; i++; } while (v >= 1000 && i < units.length - 1);
  return `${v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0)} ${units[i]}`;
}

/** "photo.final.jpg" -> "photo.final" */
export const baseName = (name: string) => name.replace(/\.[^./\\]+$/, '') || name;
/** Replace the extension: withExt("a.png", "webp") -> "a.webp" */
export const withExt = (name: string, ext: string) => `${baseName(name)}.${ext.replace(/^\./, '')}`;
export const extOf = (name: string) => (/\.([^./\\]+)$/.exec(name)?.[1] ?? '').toLowerCase();

/** Decode an image file with its EXIF orientation applied. */
export function loadBitmap(src: Blob): Promise<ImageBitmap> {
  return createImageBitmap(src, { imageOrientation: 'from-image' });
}

/** A canvas of the given size (OffscreenCanvas is not used: toBlob types differ and Safari support lags). */
export function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext('2d', { willReadFrequently: false });
  if (!ctx) throw new Error('Canvas is not available in this browser.');
  return { canvas, ctx };
}

/** canvas.toBlob as a promise. Rejects when the browser can't encode the type (e.g. AVIF in most browsers). */
export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b && (b.type === type || type === 'image/png') ? resolve(b) : reject(new Error(`This browser can't save ${type.replace('image/', '').toUpperCase()} images.`))), type, quality));
}

export interface OutFile { name: string; data: Blob | Uint8Array | string }

const toBytes = async (d: OutFile['data']) =>
  typeof d === 'string' ? new TextEncoder().encode(d) : d instanceof Uint8Array ? d : new Uint8Array(await d.arrayBuffer());

/** Unique entry names: a repeated name gets " (2)", " (3)"… skipping any name already used (case-insensitive). */
export function zipNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const base = baseName(name), ext = name.slice(base.length);
    let out = name;
    for (let n = 2; used.has(out.toLowerCase()); n++) out = `${base} (${n})${ext}`;
    used.add(out.toLowerCase());
    return out;
  });
}

/** Zip files in the browser (fflate, loaded on first use), one file at a time and stored without
 *  compression (contents are usually compressed already), so memory stays near the output size. */
export async function zipFiles(files: OutFile[]): Promise<Blob> {
  const { Zip, ZipPassThrough } = await import('fflate');
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let failed: Error | null = null;
  const zip = new Zip((err, chunk) => { if (err) failed = err; else parts.push(chunk as Uint8Array<ArrayBuffer>); });
  const names = zipNames(files.map((f) => f.name));
  for (const [i, f] of files.entries()) {
    const entry = new ZipPassThrough(names[i]);
    zip.add(entry);
    if (f.data instanceof Blob) {
      const reader = f.data.stream().getReader();
      for (let r = await reader.read(); !r.done; r = await reader.read()) entry.push(r.value);
      entry.push(new Uint8Array(0), true);
    } else entry.push(await toBytes(f.data), true);
    if (failed) throw failed;
  }
  zip.end();
  if (failed) throw failed;
  return new Blob(parts, { type: 'application/zip' });
}

/** One file downloads as itself; several download as one ZIP. */
export async function downloadFiles(files: OutFile[], zipName = 'files.zip'): Promise<void> {
  if (files.length === 1) {
    const f = files[0];
    downloadBlob(f.data instanceof Blob ? f.data : new Blob([await toBytes(f.data) as Uint8Array<ArrayBuffer>]), f.name);
  } else if (files.length) downloadBlob(await zipFiles(files), zipName);
}

/** Read a text file as UTF-8 (BOM stripped). */
export async function readText(file: Blob): Promise<string> {
  return (await file.text()).replace(/^﻿/, '');
}
