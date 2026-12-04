// A small GIF87a/89a decoder: blocks, colour tables, graphic control (delay, transparency, disposal),
// interlacing, LZW, and compositing each frame onto the full canvas the way browsers play it.

export interface GifFrame {
  /** Full-canvas RGBA snapshot after this frame is drawn. */
  rgba: Uint8ClampedArray;
  /** Delay as stored in the file, in ms. */
  delay: number;
  disposal: number;
  x: number; y: number; w: number; h: number;
}
export interface Gif { width: number; height: number; frames: GifFrame[]; loop: number | null; version: string }

export const MAX_FRAMES = 1000;
export const MAX_TOTAL_PIXELS = 150_000_000;

/** GIF LZW. Returns colour indices; stops at the end-of-information code, at `count` pixels, or when data runs out. */
export function lzwDecode(data: Uint8Array, minCodeSize: number, count: number): Uint8Array {
  const out = new Uint8Array(count);
  if (minCodeSize < 2 || minCodeSize > 8) throw new Error('Invalid LZW code size.');
  const clear = 1 << minCodeSize, eoi = clear + 1;
  const prefix = new Uint16Array(4096), suffix = new Uint8Array(4096), stack = new Uint8Array(4097);
  for (let i = 0; i < clear; i++) suffix[i] = i;
  let size = minCodeSize + 1, next = eoi + 1, prev = -1, first = 0, op = 0;
  let bits = 0, acc = 0, pos = 0;
  while (op < count) {
    while (bits < size && pos < data.length) { acc |= data[pos++] << bits; bits += 8; }
    if (bits < size) break;
    const code = acc & ((1 << size) - 1);
    acc >>>= size; bits -= size;
    if (code === clear) { size = minCodeSize + 1; next = eoi + 1; prev = -1; continue; }
    if (code === eoi) break;
    if (prev === -1) {
      if (code >= clear) break; // corrupt: first code must be a literal
      out[op++] = code; prev = first = code; continue;
    }
    if (code > next) break; // corrupt
    let sp = 0, cur = code;
    if (code === next) { stack[sp++] = first; cur = prev; } // KwKwK: the code being defined right now
    while (cur >= clear) { stack[sp++] = suffix[cur]; cur = prefix[cur]; }
    stack[sp++] = cur;
    first = cur;
    while (sp && op < count) out[op++] = stack[--sp];
    if (next < 4096) {
      prefix[next] = prev; suffix[next] = first; next++;
      if (next === 1 << size && size < 12) size++;
    }
    prev = code;
  }
  return out;
}

/** Row order of an interlaced image: passes start 0/4/2/1 with steps 8/8/4/2. */
export function interlaceRows(h: number): number[] {
  const rows: number[] = [];
  for (const [start, step] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let y = start; y < h; y += step) rows.push(y);
  return rows;
}

/** Browsers play delays of 0 or 10 ms at 100 ms. */
export const playedDelay = (ms: number) => (ms <= 10 ? 100 : ms);

export function decodeGif(bytes: Uint8Array): Gif {
  const sig = String.fromCharCode(...bytes.subarray(0, 6));
  if (sig !== 'GIF87a' && sig !== 'GIF89a') throw new Error('This is not a GIF file.');
  if (bytes.length < 13) throw new Error('This GIF is truncated.');
  let p = 6;
  const u16 = () => { const v = bytes[p] | (bytes[p + 1] << 8); p += 2; return v; };
  const width = u16(), height = u16();
  const lsd = bytes[p]; p += 3; // packed, background index, aspect
  if (!width || !height) throw new Error('This GIF has no size.');
  let gct: Uint8Array | null = null;
  if (lsd & 0x80) { const n = 3 << ((lsd & 7) + 1); gct = bytes.subarray(p, p + n); p += n; }

  const subBlocks = () => {
    const parts: Uint8Array[] = [];
    let len = 0;
    while (p < bytes.length) {
      const n = bytes[p++];
      if (!n) break;
      parts.push(bytes.subarray(p, p + n)); len += n; p += n;
    }
    const all = new Uint8Array(len);
    let o = 0;
    for (const part of parts) { all.set(part, o); o += part.length; }
    return all;
  };

  const canvas = new Uint8ClampedArray(width * height * 4);
  const frames: GifFrame[] = [];
  let loop: number | null = null;
  let gce = { delay: 0, disposal: 0, transparent: -1 };

  while (p < bytes.length) {
    const block = bytes[p++];
    if (block === 0x3b) break;
    if (block === 0x21) {
      const label = bytes[p++];
      if (label === 0xf9) {
        const data = subBlocks();
        gce = { disposal: (data[0] >> 2) & 7, delay: (data[1] | (data[2] << 8)) * 10, transparent: data[0] & 1 ? data[3] : -1 };
      } else if (label === 0xff) {
        const id = String.fromCharCode(...bytes.subarray(p + 1, p + 12));
        if (id === 'NETSCAPE2.0' || id === 'ANIMEXTS1.0') {
          p += 1 + bytes[p];
          const data = subBlocks();
          if (data[0] === 1) loop = data[1] | (data[2] << 8);
        } else { p += 1 + bytes[p]; subBlocks(); }
      } else subBlocks();
    } else if (block === 0x2c) {
      const x = u16(), y = u16(), w = u16(), h = u16();
      const flags = bytes[p++];
      let table = gct;
      if (flags & 0x80) { const n = 3 << ((flags & 7) + 1); table = bytes.subarray(p, p + n); p += n; }
      const min = bytes[p++];
      const data = subBlocks();
      if (frames.length >= MAX_FRAMES) throw new Error(`This GIF has more than ${MAX_FRAMES} frames.`);
      if ((frames.length + 1) * width * height > MAX_TOTAL_PIXELS) throw new Error('This GIF is too large to split in the browser (too many frames at this size).');
      if (!table) throw new Error('This GIF has no colour table.');
      const idx = lzwDecode(data, min, w * h);
      const saved = gce.disposal === 3 ? canvas.slice() : null;
      const rows = flags & 0x40 ? interlaceRows(h) : null;
      for (let r = 0; r < h; r++) {
        const cy = y + (rows ? rows[r] : r);
        if (cy >= height) continue;
        for (let c = 0; c < w; c++) {
          const cx = x + c;
          if (cx >= width) continue;
          const k = idx[r * w + c];
          if (k === gce.transparent || k * 3 + 2 >= table.length) continue;
          const o = (cy * width + cx) * 4;
          canvas[o] = table[k * 3]; canvas[o + 1] = table[k * 3 + 1]; canvas[o + 2] = table[k * 3 + 2]; canvas[o + 3] = 255;
        }
      }
      frames.push({ rgba: canvas.slice(), delay: gce.delay, disposal: gce.disposal, x, y, w, h });
      if (gce.disposal === 2) {
        // Restore to background: browsers clear the frame's area to transparent.
        for (let r = y; r < Math.min(height, y + h); r++) canvas.fill(0, (r * width + x) * 4, (r * width + Math.min(width, x + w)) * 4);
      } else if (saved) canvas.set(saved);
      gce = { delay: 0, disposal: 0, transparent: -1 };
    } else break; // unknown block: stop with what we have
  }
  if (!frames.length) throw new Error('No frames found in this GIF.');
  return { width, height, frames, loop, version: sig.slice(3) };
}

/** "sample-frame-007.png" with enough digits for the count. */
export function frameName(base: string, i: number, total: number): string {
  return `${base}-frame-${String(i + 1).padStart(Math.max(3, String(total).length), '0')}.png`;
}
