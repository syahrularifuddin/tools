// Base64 and data-URI snippets for an image. Pure.

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Standard Base64 (RFC 4648) with padding. Linear time, no string-building per byte. */
export function toBase64(b: Uint8Array): string {
  const out: string[] = [];
  const CHUNK = 3 * 4096;
  for (let s = 0; s < b.length; s += CHUNK) {
    let part = '';
    const end = Math.min(b.length, s + CHUNK);
    for (let i = s; i < end; i += 3) {
      const n = (b[i] << 16) | ((i + 1 < end ? b[i + 1] : 0) << 8) | (i + 2 < end ? b[i + 2] : 0);
      part += ABC[(n >> 18) & 63] + ABC[(n >> 12) & 63] + (i + 1 < end ? ABC[(n >> 6) & 63] : '=') + (i + 2 < end ? ABC[n & 63] : '=');
    }
    out.push(part);
  }
  return out.join('');
}

/** Encoded length for n bytes: 4 characters per 3 bytes, rounded up. */
export const base64Length = (n: number) => Math.ceil(n / 3) * 4;

export type Snippet = 'uri' | 'base64' | 'css' | 'html' | 'markdown' | 'json';
export const SNIPPETS: { value: Snippet; label: string }[] = [
  { value: 'uri', label: 'Data URI' }, { value: 'base64', label: 'Base64 only' }, { value: 'css', label: 'CSS' },
  { value: 'html', label: 'HTML <img>' }, { value: 'markdown', label: 'Markdown' }, { value: 'json', label: 'JSON' },
];

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function snippet(kind: Snippet, mime: string, b64: string, o: { alt: string; width?: number; height?: number }): string {
  const uri = `data:${mime};base64,${b64}`;
  switch (kind) {
    case 'uri': return uri;
    case 'base64': return b64;
    case 'css': return `background-image: url("${uri}");`;
    case 'html': return `<img src="${uri}" alt="${attr(o.alt)}"${o.width ? ` width="${o.width}"` : ''}${o.height ? ` height="${o.height}"` : ''}>`;
    case 'markdown': return `![${o.alt.replace(/[[\]]/g, '')}](${uri})`;
    case 'json': return JSON.stringify({ mime, data: b64 });
  }
}

/** Alt text from a file name: "my_photo-01.jpg" -> "my photo 01". */
export const altFromName = (name: string) => name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'image';
