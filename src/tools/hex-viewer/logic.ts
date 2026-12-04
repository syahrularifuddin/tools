// Pure helpers for the hex viewer: value decoding at a byte offset, offset parsing and the
// mapping between scroll position and row index for files taller than a browser can scroll.

export interface Decoded { label: string; le: string; be: string }

const fmtF32 = (v: number) => (Number.isFinite(v) ? String(Number(v.toPrecision(7))) : String(v));

/** Integer and float readings of the bytes at the start of `b` (up to 8 bytes), little and big endian. */
export function decodeValues(b: Uint8Array): Decoded[] {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const n = b.length;
  const row = (label: string, size: number, read: (le: boolean) => string): Decoded =>
    n >= size ? { label, le: read(true), be: read(false) } : { label, le: '—', be: '—' };
  return [
    row('int8', 1, () => String(dv.getInt8(0))),
    row('uint8', 1, () => String(dv.getUint8(0))),
    row('int16', 2, (le) => String(dv.getInt16(0, le))),
    row('uint16', 2, (le) => String(dv.getUint16(0, le))),
    row('int32', 4, (le) => String(dv.getInt32(0, le))),
    row('uint32', 4, (le) => String(dv.getUint32(0, le))),
    row('int64', 8, (le) => String(dv.getBigInt64(0, le))),
    row('uint64', 8, (le) => String(dv.getBigUint64(0, le))),
    row('float32', 4, (le) => fmtF32(dv.getFloat32(0, le))),
    row('float64', 8, (le) => String(dv.getFloat64(0, le))),
  ];
}

/** "0x1F", "1f" (has hex letters) or "31" → 31. Returns null for junk. */
export function parseOffset(s: string): number | null {
  const t = s.trim().toLowerCase().replace(/[\s_]/g, '');
  if (!t) return null;
  const m = /^(?:0x|\$)?([0-9a-f]+)h?$/.exec(t);
  if (!m) return null;
  const isHex = /^(0x|\$)/.test(t) || t.endsWith('h') || /[a-f]/.test(m[1]);
  const v = isHex ? parseInt(m[1], 16) : Number(m[1]);
  return Number.isSafeInteger(v) ? v : null;
}

/** Browsers stop scrolling somewhere above 16 million px, so very tall content is scaled. */
export const MAX_SCROLL_PX = 8_000_000;

export interface Scroller { rows: number; rowH: number; viewRows: number }

export const scrollHeight = ({ rows, rowH }: Scroller) => Math.min(rows * rowH, MAX_SCROLL_PX);

/** First visible row for a scrollTop. Exact when the content fits; proportional when it's scaled. */
export function rowAt(s: Scroller, scrollTop: number, viewH: number): number {
  const maxFirst = Math.max(0, s.rows - s.viewRows);
  const h = scrollHeight(s);
  if (s.rows * s.rowH <= MAX_SCROLL_PX) return Math.min(maxFirst, Math.max(0, Math.floor(scrollTop / s.rowH)));
  const range = h - viewH;
  return range > 0 ? Math.min(maxFirst, Math.max(0, Math.round((scrollTop / range) * maxFirst))) : 0;
}

/** The scrollTop that shows `row` first (inverse of rowAt). */
export function scrollFor(s: Scroller, row: number, viewH: number): number {
  const maxFirst = Math.max(0, s.rows - s.viewRows);
  const r = Math.min(maxFirst, Math.max(0, row));
  if (s.rows * s.rowH <= MAX_SCROLL_PX) return r * s.rowH;
  return maxFirst ? (r / maxFirst) * (scrollHeight(s) - viewH) : 0;
}
