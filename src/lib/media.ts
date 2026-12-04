// The one vetted place where media elements get a URL. Only object URLs of in-memory Blobs are
// accepted (checked at runtime), so these helpers can never point a request at the network.
const isLocal = (url: string) => url.startsWith('blob:') || url.startsWith('data:');

function assign(el: HTMLImageElement | HTMLMediaElement, url: string) {
  if (!isLocal(url)) throw new Error('Only local blob: or data: URLs are allowed.');
  // eslint-disable-next-line no-restricted-syntax -- local object/data URL, checked above
  el.src = url;
}

/** Decode a Blob into an <img> (needed for SVG, which createImageBitmap can't always read). Revoke with `URL.revokeObjectURL(img.src)` when done, or pass `keep: false`. */
export function blobImage(blob: Blob, keep = false): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  const img = document.createElement('img');
  return new Promise((resolve, reject) => {
    img.onload = () => { if (!keep) URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This image could not be read.')); };
    assign(img, url);
  });
}

/** A <video> (or <audio>) element for a Blob, resolved once metadata is loaded. Call `release(el)` when done. */
export function blobMedia<K extends 'video' | 'audio'>(blob: Blob, kind: K): Promise<HTMLElementTagNameMap[K]> {
  const el = document.createElement(kind);
  el.preload = 'auto';
  el.muted = true;
  (el as HTMLMediaElement & { playsInline?: boolean }).playsInline = true;
  const url = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    el.onloadedmetadata = () => resolve(el);
    el.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`This ${kind} file could not be read by your browser.`)); };
    assign(el, url);
  });
}

export function release(el: HTMLImageElement | HTMLMediaElement): void {
  const url = el.currentSrc || el.getAttribute('src') || '';
  if (url.startsWith('blob:')) URL.revokeObjectURL(url);
  el.removeAttribute('src');
  if (el instanceof HTMLMediaElement) el.load();
}

/** Set a media element's source to a local object URL (or clear it with null). */
export function setLocalSrc(el: HTMLImageElement | HTMLMediaElement, url: string | null): void {
  if (url === null) { el.removeAttribute('src'); return; }
  assign(el, url);
}
