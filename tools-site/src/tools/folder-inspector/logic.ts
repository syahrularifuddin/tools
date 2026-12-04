// Folder statistics: file kinds, grouping, largest files and a squarified treemap layout. Pure.

export type Kind = 'Images' | 'Video' | 'Audio' | 'Documents' | 'Spreadsheets' | 'Archives' | 'Code' | 'Fonts' | 'Other';

const KINDS: [Kind, string][] = [
  ['Images', 'jpg jpeg png gif webp avif heic heif bmp tif tiff svg ico psd raw cr2 cr3 nef arw dng'],
  ['Video', 'mp4 mov m4v webm mkv avi wmv flv mpg mpeg 3gp ts'],
  ['Audio', 'mp3 wav flac aac m4a ogg oga opus wma aiff aif mid midi'],
  ['Documents', 'pdf doc docx odt rtf txt md pages epub mobi ppt pptx odp key tex'],
  ['Spreadsheets', 'xls xlsx ods csv tsv numbers'],
  ['Archives', 'zip rar 7z tar gz tgz bz2 xz zst iso dmg jar apk'],
  ['Code', 'js mjs cjs ts tsx jsx json html htm css scss sass less py rb go rs java kt c h cpp hpp cs php sh bat ps1 sql xml yml yaml toml ini svelte vue swift dart lua r pl ipynb'],
  ['Fonts', 'ttf otf woff woff2 eot'],
];
const KIND_OF = new Map(KINDS.flatMap(([k, exts]) => exts.split(' ').map((e) => [e, k] as const)));

export const extOfPath = (path: string) => /\.([^./\\]+)$/.exec(path.split(/[/\\]/).pop() ?? '')?.[1]?.toLowerCase() ?? '';
export const kindOf = (path: string): Kind => KIND_OF.get(extOfPath(path)) ?? 'Other';

export interface Item { path: string; size: number }
export type GroupBy = 'type' | 'ext' | 'folder';
export const TOP = '(top level)';

/**
 * Group key. For folders the key is the first level below the picked folder
 * ("Photos/2024/a.jpg" → "2024/"); files directly inside it, or picked one by one, are "(top level)".
 */
export function groupKey(it: Item, by: GroupBy): string {
  if (by === 'type') return kindOf(it.path);
  if (by === 'ext') { const e = extOfPath(it.path); return e ? `.${e}` : '(no extension)'; }
  const parts = it.path.split('/');
  return parts.length > 2 ? `${parts[1]}/` : TOP;
}

export interface Group { key: string; bytes: number; count: number }

/** Totals per group, biggest first (ties by name). */
export function groupSizes(items: Item[], by: GroupBy): Group[] {
  const m = new Map<string, Group>();
  for (const it of items) {
    const k = groupKey(it, by);
    const g = m.get(k) ?? { key: k, bytes: 0, count: 0 };
    g.bytes += it.size; g.count++;
    m.set(k, g);
  }
  return [...m.values()].sort((a, b) => b.bytes - a.bytes || a.key.localeCompare(b.key));
}

/** Keep the first `n - 1` groups and fold the rest into "Other (k groups)". */
export function topGroups(groups: Group[], n: number): Group[] {
  if (groups.length <= n) return groups;
  const rest = groups.slice(n - 1);
  return [...groups.slice(0, n - 1), { key: `Other (${rest.length})`, bytes: rest.reduce((t, g) => t + g.bytes, 0), count: rest.reduce((t, g) => t + g.count, 0) }];
}

export const largest = (items: Item[], n: number) => [...items].sort((a, b) => b.size - a.size || a.path.localeCompare(b.path)).slice(0, n);

export interface Rect { x: number; y: number; w: number; h: number }

/**
 * Squarified treemap (Bruls, Huizing, van Wijk 2000). `values` should be sorted biggest first;
 * rectangles come back in the same order and tile the W×H box exactly.
 */
export function squarify(values: number[], W: number, H: number): Rect[] {
  const out: Rect[] = values.map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
  const total = values.reduce((t, v) => t + Math.max(0, v), 0);
  if (!total || W <= 0 || H <= 0) return out;
  const areas = values.map((v) => (Math.max(0, v) * W * H) / total);
  const worst = (sum: number, min: number, max: number, side: number) => Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min));
  let x = 0, y = 0, w = W, h = H, i = 0;
  while (i < areas.length) {
    if (areas[i] <= 0) { i++; continue; }
    const side = Math.min(w, h);
    let j = i + 1, sum = areas[i], min = areas[i], max = areas[i];
    let best = worst(sum, min, max, side);
    while (j < areas.length && areas[j] > 0) {
      const s2 = sum + areas[j], mn = Math.min(min, areas[j]), mx = Math.max(max, areas[j]);
      const r = worst(s2, mn, mx, side);
      if (r > best) break;
      sum = s2; min = mn; max = mx; best = r; j++;
    }
    const thick = sum / side;
    let off = 0;
    for (let k = i; k < j; k++) {
      const len = areas[k] / thick;
      out[k] = w >= h ? { x, y: y + off, w: thick, h: len } : { x: x + off, y, w: len, h: thick };
      off += len;
    }
    if (w >= h) { x += thick; w -= thick; } else { y += thick; h -= thick; }
    i = j;
  }
  return out;
}
