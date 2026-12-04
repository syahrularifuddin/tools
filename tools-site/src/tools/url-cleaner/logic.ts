// Strip tracking parameters from URLs inside any text. Works on the string itself, so the
// rest of each URL keeps its exact original encoding.

export const UTM_PARAMS = ['utm_*'];
export const TRACKING_PARAMS = [
  'utm_*', 'fbclid', 'gclid', 'gclsrc', 'dclid', 'gbraid', 'wbraid', 'msclkid', 'mc_cid', 'mc_eid',
  'igshid', 'igsh', 'yclid', 'twclid', 'ttclid', 'li_fat_id', 'epik', '_hsenc', '_hsmi', '__hstc', '__hssc',
  '__hsfp', 'hsCtaTracking', 'mkt_tok', '_ga', '_gl', 'oly_anon_id', 'oly_enc_id', 'vero_id', 'vero_conv',
  'rb_clickid', 's_cid', 'ref_src', 'srsltid', 'si',
];

/** One pattern per line (commas also work); blank lines ignored. */
export function parseList(text: string): string[] {
  return text.split(/[\n,]/).map((p) => p.trim()).filter(Boolean);
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** `*` matches any run of characters; matching ignores case. */
export function matcher(patterns: string[]): (key: string) => boolean {
  const res = patterns.map((p) => new RegExp(`^${p.split('*').map(escapeRe).join('.*')}$`, 'i'));
  return (key) => res.some((r) => r.test(key));
}

export function decodePart(s: string): string {
  try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s; }
}

/** Remove matching query parameters (and optionally the #fragment) from one URL string. */
export function cleanUrl(url: string, drop: (key: string) => boolean, dropHash = false): { url: string; removed: string[] } {
  const h = url.indexOf('#');
  const hash = h >= 0 ? url.slice(h) : '';
  const rest = h >= 0 ? url.slice(0, h) : url;
  const q = rest.indexOf('?');
  if (q < 0) return { url: dropHash ? rest : url, removed: [] };
  const removed: string[] = [];
  const kept: string[] = [];
  for (const part of rest.slice(q + 1).split('&')) {
    const key = decodePart(part.split('=')[0]);
    if (part && drop(key)) removed.push(key);
    else kept.push(part);
  }
  if (!removed.length) return { url: dropHash ? rest : url, removed };
  const query = kept.filter(Boolean).join('&');
  return { url: rest.slice(0, q) + (query ? `?${query}` : '') + (dropHash ? '' : hash), removed };
}

const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;

/** Drop punctuation that ends a sentence rather than the URL, and an unmatched closing bracket. */
function trimUrl(u: string): string {
  for (;;) {
    const t = u.replace(/[.,;:!?]+$/, '');
    const last = t.at(-1);
    const pairs: Record<string, string> = { ')': '(', ']': '[' };
    if (last && pairs[last] && t.split(last).length > t.split(pairs[last]).length) { u = t.slice(0, -1); continue; }
    return t;
  }
}

export interface CleanResult { text: string; urls: number; changed: number; removed: string[] }

export function cleanText(text: string, patterns: string[], dropHash = false): CleanResult {
  const drop = matcher(patterns);
  let urls = 0, changed = 0;
  const removed: string[] = [];
  const one = (u: string) => {
    urls++;
    const r = cleanUrl(u, drop, dropHash);
    if (r.url !== u) changed++;
    removed.push(...r.removed);
    return r.url;
  };
  // A lone token without a scheme ("example.com/p?utm_source=x") is treated as one URL.
  const t = text.trim();
  if (t && !/\s/.test(t) && !URL_RE.test(t)) { const u = one(t); return { text: text.replace(t, () => u), urls, changed, removed }; }
  URL_RE.lastIndex = 0;
  const out = text.replace(URL_RE, (m) => { const u = trimUrl(m); return one(u) + m.slice(u.length); });
  return { text: out, urls, changed, removed };
}
