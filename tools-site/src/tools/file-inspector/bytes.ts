// Same output as fmtBytes/extOf in lib/files.ts, without pulling lib/files (and lib/download) into the
// up-front bundle of the B16 pages; lib/files is import()ed only when a download starts.
// ponytail: copy of lib/files fmtBytes; drop it if fmtBytes moves to its own shared module.
export function fmtBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '—';
  if (n < 1000) return `${n} B`;
  const units = ['kB', 'MB', 'GB', 'TB'];
  let v = n, i = -1;
  do { v /= 1000; i++; } while (v >= 1000 && i < units.length - 1);
  return `${v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0)} ${units[i]}`;
}
export const extOf = (name: string) => (/\.([^./\\]+)$/.exec(name)?.[1] ?? '').toLowerCase();
export const baseName = (name: string) => name.replace(/\.[^./\\]+$/, '') || name;
