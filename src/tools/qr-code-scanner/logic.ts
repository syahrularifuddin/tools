// Recognise what a decoded QR payload is (link, Wi-Fi, contact…) and pull out its fields.
// Decoding pixels is done by BarcodeDetector or the lazily loaded `jsqr`.

export type Kind = 'url' | 'wifi' | 'vcard' | 'email' | 'phone' | 'sms' | 'geo' | 'text';

export interface Parsed {
  kind: Kind;
  label: string;
  fields: { name: string; value: string }[];
  /** Set only for http(s) links, the only URLs we ever offer to open. */
  href?: string;
}

const labels: Record<Kind, string> = {
  url: 'Link', wifi: 'Wi-Fi network', vcard: 'Contact (vCard)', email: 'Email', phone: 'Phone number', sms: 'Text message', geo: 'Location', text: 'Text',
};

/** Split on a separator that is not escaped with a backslash, then unescape. */
function splitEscaped(s: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\' && i + 1 < s.length) { cur += s[++i]; continue; }
    if (c === sep) { out.push(cur); cur = ''; continue; }
    cur += c;
  }
  out.push(cur);
  return out;
}

/** WIFI:T:WPA;S:name;P:pass;H:true;; (fields in any order, \ escapes ; , : " \). */
export function parseWifi(text: string): Record<string, string> | null {
  if (!/^WIFI:/i.test(text)) return null;
  const out: Record<string, string> = {};
  // Split on unescaped ';' but keep escapes until the value is cut at its first ':'.
  const parts: string[] = [];
  let cur = '';
  const body = text.slice(5);
  for (let i = 0; i < body.length; i++) {
    if (body[i] === '\\' && i + 1 < body.length) { cur += body[i] + body[++i]; continue; }
    if (body[i] === ';') { parts.push(cur); cur = ''; continue; }
    cur += body[i];
  }
  parts.push(cur);
  for (const p of parts) {
    const k = p.indexOf(':');
    if (k < 1) continue;
    out[p.slice(0, k).toUpperCase()] = p.slice(k + 1).replace(/\\(.)/g, '$1');
  }
  return out;
}

function unescapeVcard(s: string): string {
  return s.replace(/\\([nN,;\\])/g, (_, c: string) => (c === 'n' || c === 'N' ? '\n' : c));
}

/** vCard 2.1–4.0: unfold lines, read the common properties. Repeated properties are kept in order. */
export function parseVcard(text: string): { name: string; value: string }[] | null {
  if (!/^BEGIN:VCARD/i.test(text.trim())) return null;
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const names: Record<string, string> = { FN: 'Name', ORG: 'Organisation', TITLE: 'Job title', TEL: 'Phone', EMAIL: 'Email', URL: 'Website', ADR: 'Address', NOTE: 'Note', BDAY: 'Birthday' };
  const out: { name: string; value: string }[] = [];
  let n = '';
  for (const line of lines) {
    const k = line.indexOf(':');
    if (k < 1) continue;
    const prop = line.slice(0, k).split(';')[0].replace(/^item\d+\./i, '').toUpperCase();
    const raw = line.slice(k + 1);
    if (prop === 'N') {
      const [last = '', first = ''] = splitEscaped(raw, ';');
      n = [first, last].map((x) => x.trim()).filter(Boolean).join(' ');
      continue;
    }
    if (!names[prop]) continue;
    const value = prop === 'ADR' || prop === 'ORG'
      ? splitEscaped(raw, ';').map((x) => unescapeVcard(x).trim()).filter(Boolean).join(', ')
      : unescapeVcard(raw).trim();
    if (value) out.push({ name: names[prop], value });
  }
  if (n && !out.some((f) => f.name === 'Name')) out.unshift({ name: 'Name', value: n });
  return out;
}

function decodeParam(s: string): string {
  try { return decodeURIComponent(s); } catch { return s; }
}

export function classify(raw: string): Parsed {
  const text = raw.trim();
  const make = (kind: Kind, fields: Parsed['fields'] = [], href?: string): Parsed => ({ kind, label: labels[kind], fields: fields.filter((f) => f.value), href });

  if (/^https?:\/\/[^\s]+$/i.test(text)) {
    let host = '';
    try { host = new URL(text).hostname; } catch { return make('text'); }
    return make('url', [{ name: 'Site', value: host }], text);
  }
  const wifi = parseWifi(text);
  if (wifi) {
    const sec = wifi.T || 'nopass';
    return make('wifi', [
      { name: 'Network', value: wifi.S ?? '' },
      { name: 'Security', value: sec.toLowerCase() === 'nopass' ? 'None (open)' : sec },
      { name: 'Password', value: wifi.P ?? '' },
      { name: 'Hidden', value: wifi.H?.toLowerCase() === 'true' ? 'Yes' : '' },
    ]);
  }
  const vcard = parseVcard(text);
  if (vcard) return make('vcard', vcard);
  let m = /^mailto:([^?]*)(?:\?(.*))?$/is.exec(text);
  if (m) {
    const q = new URLSearchParams(m[2] ?? '');
    return make('email', [{ name: 'To', value: decodeParam(m[1]) }, { name: 'Subject', value: q.get('subject') ?? '' }, { name: 'Message', value: q.get('body') ?? '' }]);
  }
  m = /^tel:(.+)$/i.exec(text);
  if (m) return make('phone', [{ name: 'Number', value: decodeParam(m[1]) }]);
  m = /^(?:smsto|sms):([^:?]*)(?:[:?](?:body=)?([\s\S]*))?$/i.exec(text);
  if (m) return make('sms', [{ name: 'Number', value: m[1] }, { name: 'Message', value: decodeParam(m[2] ?? '') }]);
  m = /^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i.exec(text);
  if (m) return make('geo', [{ name: 'Latitude', value: m[1] }, { name: 'Longitude', value: m[2] }]);
  return make('text');
}

/** Scale for jsQR: still images up to 1600 px on the long side, camera frames up to 800 px. Never upscales. */
export const scanScale = (w: number, h: number, still: boolean) => Math.min(1, (still ? 1600 : 800) / Math.max(w, h));
