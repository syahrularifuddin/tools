// ZIP listing helpers: tree rows, path safety, zip-bomb limits and preview kinds. Pure functions;
// the worker (worker.ts) does the reading and inflating with fflate.

export interface Entry { name: string; size: number; originalSize: number; compression: number }

/** Most we inflate in one go (declared sizes; fflate never writes past the declared size). */
export const MAX_EXTRACT = 256 * 1024 * 1024;
/** Most we inflate for a preview. */
export const MAX_PREVIEW = 32 * 1024 * 1024;
/** Biggest archive we read into memory. */
export const MAX_ZIP = 1024 * 1024 * 1024;

export const isDir = (name: string) => /[/\\]$/.test(name);

/** Names that would escape the extraction folder: absolute, drive letters or ".." segments. */
export function isUnsafePath(name: string): boolean {
  return /^([/\\]|[a-zA-Z]:)/.test(name) || name.split(/[/\\]/).includes('..');
}

/** The file name part only, with characters that file systems reject replaced. */
export function safeBaseName(name: string): string {
  const last = name.split(/[/\\]/).filter(Boolean).pop() ?? '';
  const clean = last.replace(/[\u0000-\u001f<>:"|?*]/g, '_').replace(/^\.+$/, '_').trim();
  return clean || 'file';
}

export interface Row { path: string; label: string; depth: number; dir: boolean; entry?: Entry; unsafe: boolean }

/** Flat tree rows (folders implied by paths are added), parents before children, segment-wise sorted. */
export function treeRows(entries: Entry[]): Row[] {
  const rows = new Map<string, Row>();
  for (const e of entries) {
    const parts = e.name.split(/[/\\]/).filter(Boolean);
    if (!parts.length) continue;
    for (let i = 1; i < parts.length; i++) {
      const p = parts.slice(0, i).join('/');
      if (!rows.has(p + '/')) rows.set(p + '/', { path: p + '/', label: parts[i - 1], depth: i - 1, dir: true, unsafe: false });
    }
    const dir = isDir(e.name);
    const key = parts.join('/') + (dir ? '/' : '');
    const prev = rows.get(key);
    rows.set(key, { path: key, label: parts[parts.length - 1], depth: parts.length - 1, dir, entry: dir ? prev?.entry ?? e : e, unsafe: isUnsafePath(e.name) || (prev?.unsafe ?? false) });
  }
  const segs = (r: Row) => r.path.split('/').filter(Boolean);
  return [...rows.values()].sort((a, b) => {
    const x = segs(a), y = segs(b);
    for (let i = 0; i < Math.min(x.length, y.length); i++) {
      if (x[i] !== y[i]) {
        // At the same level, folders come before files.
        const ad = i < x.length - 1 || a.dir, bd = i < y.length - 1 || b.dir;
        if (ad !== bd) return ad ? -1 : 1;
        return x[i] < y[i] ? -1 : 1;
      }
    }
    return x.length - y.length;
  });
}

export interface Summary { files: number; folders: number; packed: number; unpacked: number; unsafe: number }

export function summarize(entries: Entry[]): Summary {
  const files = entries.filter((e) => !isDir(e.name));
  return {
    files: files.length,
    folders: new Set(treeRows(entries).filter((r) => r.dir).map((r) => r.path)).size,
    packed: files.reduce((t, e) => t + e.size, 0),
    unpacked: files.reduce((t, e) => t + e.originalSize, 0),
    unsafe: entries.filter((e) => isUnsafePath(e.name)).length,
  };
}

/** Null when it's safe to inflate these entries at once, else a message. */
export function extractError(entries: Entry[], limit = MAX_EXTRACT): string | null {
  const total = entries.reduce((t, e) => t + e.originalSize, 0);
  if (entries.some((e) => e.compression !== 0 && e.compression !== 8)) return 'Some of these files use a compression method other than Deflate, which this tool can’t unpack.';
  if (total > limit) return `These files unpack to ${(total / 1048576).toFixed(0)} MB, over the ${(limit / 1048576).toFixed(0)} MB that can be unpacked at once. Select fewer files.`;
  return null;
}

export type PreviewKind = 'text' | 'image' | null;
const TEXT = /\.(txt|md|markdown|csv|tsv|json|xml|html?|css|js|mjs|ts|tsx|jsx|svelte|vue|py|rb|go|rs|java|kt|c|h|cpp|hpp|cs|php|sh|bat|ps1|ya?ml|toml|ini|cfg|conf|log|sql|env|gitignore|srt|vtt|tex|rtf|plist|properties|gradle|lock)$/i;
const IMAGE: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp', ico: 'image/x-icon', avif: 'image/avif' };

export function previewKind(name: string): PreviewKind {
  if (isDir(name)) return null;
  const base = name.split(/[/\\]/).pop() ?? '';
  if (TEXT.test(base) || /^(readme|license|licence|changelog|makefile|dockerfile)$/i.test(base)) return 'text';
  const ext = /\.([^.]+)$/.exec(base)?.[1]?.toLowerCase() ?? '';
  return IMAGE[ext] ? 'image' : null;
}

export const imageMime = (name: string) => IMAGE[/\.([^.]+)$/.exec(name)?.[1]?.toLowerCase() ?? ''] ?? 'application/octet-stream';

export type ZipReq = { op: 'list' | 'extract'; file: File; names?: string[] };
export type ZipRes = { entries?: Entry[]; files?: { name: string; data: Uint8Array }[] };
