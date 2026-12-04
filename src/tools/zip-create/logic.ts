// Path handling for building a ZIP: clean relative paths, unique names, size limit. Pure.

/** Most input we zip at once (everything is held in memory). */
export const MAX_INPUT = 1024 * 1024 * 1024;

/** A relative path safe to store: forward slashes, no drive, no leading slash, no "." or ".." segments. */
export function cleanPath(p: string): string {
  const parts = p.replace(/\\/g, '/').replace(/^[a-zA-Z]:/, '').split('/').filter((s) => s && s !== '.' && s !== '..');
  return parts.join('/') || 'file';
}

/** Clean every path and make duplicates unique: "a.txt", "a (2).txt", "a (3).txt". */
export function uniquePaths(paths: string[]): string[] {
  const seen = new Set<string>();
  return paths.map((p) => {
    const clean = cleanPath(p);
    let name = clean;
    const m = /^(.*?)(\.[^./]+)?$/.exec(clean)!;
    for (let n = 2; seen.has(name.toLowerCase()); n++) name = `${m[1]} (${n})${m[2] ?? ''}`;
    seen.add(name.toLowerCase());
    return name;
  });
}

export const LEVELS = [
  { value: '0', label: 'None (store)' },
  { value: '1', label: 'Fastest' },
  { value: '6', label: 'Normal' },
  { value: '9', label: 'Smallest' },
];

export type ZipCreateReq = { items: { path: string; file: File }[]; level: number };
