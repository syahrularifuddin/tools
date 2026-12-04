// Sprite sheet packing and the CSS/JSON that describe it.

export type Layout = 'row' | 'column' | 'grid';
export interface Sprite { name: string; w: number; h: number }
export interface Frame extends Sprite { x: number; y: number }
export interface Sheet { width: number; height: number; frames: Frame[] }

export const MAX_SIDE = 16384;
export const MAX_PIXELS = 50e6;

/**
 * Place sprites in a row, a column or a grid of `columns`. `padding` px goes between sprites (not around the edge).
 * With `uniform` (always on for grids) every cell is as big as the largest sprite; sprites sit at the cell's top-left.
 */
export function pack(sprites: Sprite[], o: { layout: Layout; columns: number; padding: number; uniform: boolean }): Sheet {
  if (!sprites.length) return { width: 0, height: 0, frames: [] };
  const pad = Math.max(0, Math.floor(o.padding) || 0);
  const cw = Math.max(...sprites.map((s) => s.w));
  const ch = Math.max(...sprites.map((s) => s.h));
  const frames: Frame[] = [];
  if (o.layout === 'grid') {
    const cols = Math.max(1, Math.min(sprites.length, Math.floor(o.columns) || 1));
    sprites.forEach((s, i) => frames.push({ ...s, x: (i % cols) * (cw + pad), y: Math.floor(i / cols) * (ch + pad) }));
    const rows = Math.ceil(sprites.length / cols);
    return { width: cols * cw + (cols - 1) * pad, height: rows * ch + (rows - 1) * pad, frames };
  }
  let at = 0;
  for (const s of sprites) {
    const step = o.layout === 'row' ? (o.uniform ? cw : s.w) : (o.uniform ? ch : s.h);
    frames.push({ ...s, x: o.layout === 'row' ? at : 0, y: o.layout === 'row' ? 0 : at });
    at += step + pad;
  }
  const along = at - pad;
  return o.layout === 'row' ? { width: along, height: ch, frames } : { width: cw, height: along, frames };
}

export function validate(sheet: Sheet): string | null {
  if (sheet.width > MAX_SIDE || sheet.height > MAX_SIDE) return `The sheet would be ${sheet.width} × ${sheet.height} px; browsers can't draw more than ${MAX_SIDE} px on a side. Try a grid layout or fewer images.`;
  if (sheet.width * sheet.height > MAX_PIXELS) return 'The sheet would be over 50 megapixels. Use smaller or fewer images.';
  return null;
}

/** A CSS-safe name from a file name: "My Icon@2x.png" -> "my-icon-2x". */
export function cssName(file: string): string {
  const n = file.replace(/\.[^./\\]+$/, '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return n || 'sprite';
}

/** Names made unique in order: a, a-2, a-3… */
export function uniqueNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((n) => {
    let out = n, k = 1;
    while (used.has(out)) out = `${n}-${++k}`;
    used.add(out);
    return out;
  });
}

const px = (n: number) => (n === 0 ? '0' : `${-n}px`);

/** Stylesheet: a base `.sprite` class plus one class per sprite. */
export function toCss(sheet: Sheet, image: string): string {
  const head = `.sprite {\n  display: inline-block;\n  background-image: url("${image}");\n  background-repeat: no-repeat;\n}\n`;
  return head + sheet.frames.map((f) =>
    `.sprite-${f.name} {\n  width: ${f.w}px;\n  height: ${f.h}px;\n  background-position: ${px(f.x)} ${px(f.y)};\n}\n`).join('');
}

/** JSON frame map, the shape most game engines and build tools accept. */
export function toJson(sheet: Sheet, image: string): string {
  const frames = Object.fromEntries(sheet.frames.map((f) => [f.name, { x: f.x, y: f.y, w: f.w, h: f.h }]));
  return JSON.stringify({ frames, meta: { image, size: { w: sheet.width, h: sheet.height } } }, null, 2) + '\n';
}
