import type { RefItem } from '../http-status/ref';

type Head = { label: string; value: string; sub?: string } | null;

/** Extension from ".webp", "webp", "photo.final.WEBP" or "C:/x/y.tar.gz" (gives "gz"). */
export function extOf(q: string): { ext: string; dotted: boolean } | null {
  const s = q.trim().toLowerCase().split(/[\\/]/).pop() ?? '';
  if (!s || /\s/.test(s)) return null;
  const i = s.lastIndexOf('.');
  const ext = i >= 0 ? s.slice(i + 1) : s;
  return /^[a-z0-9+_-]{1,16}$/.test(ext) ? { ext, dotted: i >= 0 } : null;
}

/** Headline: the type for an extension or file name, or the extensions for a type. */
export function mimeHeadline(q: string, items: RefItem[]): Head {
  const t = q.trim().toLowerCase();
  if (!t) return null;
  if (/^[a-z]+\/[\w.+-]+$/.test(t)) {
    const exts = items.filter((i) => i.code === t).flatMap((i) => (i.terms ?? '').split(' ').map((e) => `.${e}`));
    if (!exts.length) return null;
    return { label: `Extensions for ${t}`, value: [...new Set(exts)].join(' '), sub: items.find((i) => i.code === t)?.summary };
  }
  const e = extOf(t);
  if (!e) return null;
  const hits = items.filter((i) => (i.terms ?? '').split(' ').includes(e.ext));
  if (hits.length) {
    return { label: `Media type for .${e.ext}`, value: [...new Set(hits.map((h) => h.code))].join(' or '), sub: hits.map((h) => h.summary).join('; ') };
  }
  return e.dotted
    ? { label: `Media type for .${e.ext}`, value: 'application/octet-stream', sub: 'Not in this list. Servers usually fall back to application/octet-stream (generic binary).' }
    : null;
}
