// QR payload builders and an SVG renderer for a boolean module matrix.
// Encoding itself is done by the lazily loaded `uqr` library.

export type Mode = 'text' | 'url' | 'wifi' | 'vcard' | 'email' | 'phone' | 'sms';

/** Wi-Fi fields escape \ ; , : " with a backslash (ZXing / Android convention). */
export function escapeWifi(s: string): string {
  return s.replace(/([\\;,:"])/g, '\\$1');
}

export interface Wifi { ssid: string; password: string; security: 'WPA' | 'WEP' | 'nopass'; hidden: boolean }
export function wifiPayload(w: Wifi): string {
  const parts = [`T:${w.security}`, `S:${escapeWifi(w.ssid)}`];
  if (w.security !== 'nopass') parts.push(`P:${escapeWifi(w.password)}`);
  if (w.hidden) parts.push('H:true');
  return `WIFI:${parts.join(';')};;`;
}

/** vCard 3.0 text escaping: backslash, comma, semicolon, newline. */
export function escapeVcard(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\r?\n/g, '\\n');
}

export interface Contact { first: string; last: string; org: string; title: string; phone: string; email: string; url: string; address: string; note: string }
export function vcardPayload(c: Contact): string {
  const e = escapeVcard;
  const fn = [c.first, c.last].map((x) => x.trim()).filter(Boolean).join(' ') || c.org.trim();
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${e(c.last.trim())};${e(c.first.trim())};;;`, `FN:${e(fn)}`];
  if (c.org.trim()) lines.push(`ORG:${e(c.org.trim())}`);
  if (c.title.trim()) lines.push(`TITLE:${e(c.title.trim())}`);
  if (c.phone.trim()) lines.push(`TEL;TYPE=CELL:${e(c.phone.trim())}`);
  if (c.email.trim()) lines.push(`EMAIL:${e(c.email.trim())}`);
  if (c.url.trim()) lines.push(`URL:${e(c.url.trim())}`);
  if (c.address.trim()) lines.push(`ADR;TYPE=HOME:;;${e(c.address.trim())};;;;`);
  if (c.note.trim()) lines.push(`NOTE:${e(c.note.trim())}`);
  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export function emailPayload(to: string, subject: string, body: string): string {
  const q = new URLSearchParams();
  if (subject) q.set('subject', subject);
  if (body) q.set('body', body);
  const qs = q.toString().replace(/\+/g, '%20');
  return `mailto:${to.trim()}${qs ? `?${qs}` : ''}`;
}

export const phonePayload = (n: string) => `tel:${n.replace(/[^\d+*#]/g, '')}`;
export const smsPayload = (n: string, body: string) => `SMSTO:${n.replace(/[^\d+]/g, '')}:${body}`;

/** Add https:// to bare domains so phones open them as links. */
export function normalizeUrl(u: string): string {
  const t = u.trim();
  if (!t) return '';
  return /^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`;
}

/** One SVG path for all dark modules; horizontal runs merged to keep it small. */
export function matrixPath(data: boolean[][], margin = 0): string {
  let d = '';
  data.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (!row[x]) { x++; continue; }
      const start = x;
      while (x < row.length && row[x]) x++;
      d += `M${start + margin} ${y + margin}h${x - start}v1h${start - x}z`;
    }
  });
  return d;
}

export function toSvg(data: boolean[][], { margin = 4, fg = '#000000', bg = '#ffffff', px = 0 } = {}): string {
  const n = data.length + margin * 2;
  const size = px ? ` width="${px}" height="${px}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}"${size} shape-rendering="crispEdges">` +
    `<rect width="${n}" height="${n}" fill="${bg}"/><path fill="${fg}" d="${matrixPath(data, margin)}"/></svg>`;
}

/** Relative luminance contrast ratio between two #rrggbb colours. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return NaN;
    const [r, g, bl] = [0, 2, 4].map((i) => {
      const c = parseInt(m[1].slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
