// Batch rename: find/replace on the name, a pattern with tokens, then a case change. Pure.

export interface RenameFile { name: string; size: number; lastModified: number }
export type CaseMode = 'keep' | 'lower' | 'upper' | 'title';
export type Order = 'given' | 'name' | 'date' | 'size';

export interface RenameOptions {
  pattern: string;      // tokens: {name} {ext} {n} {date} {time} {size}
  start: number;
  pad: number;          // minimum digits for {n}
  find: string;
  replace: string;
  regex: boolean;
  matchCase: boolean;
  caseMode: CaseMode;
  order: Order;
}

export const TOKENS = ['{name}', '{ext}', '{n}', '{date}', '{time}', '{size}'];

/** "photo.final.JPG" → ["photo.final", "JPG"]; "README" → ["README", ""]; ".env" → [".env", ""]. */
export function splitName(name: string): [string, string] {
  const m = /^(.+)\.([^.]+)$/.exec(name);
  return m ? [m[1], m[2]] : [name, ''];
}

const two = (n: number) => String(n).padStart(2, '0');
/** Local date of a timestamp as YYYY-MM-DD. */
export const dateToken = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
/** Local time as HH-MM-SS (colons aren't allowed in file names on Windows and macOS Finder). */
export const timeToken = (ms: number) => { const d = new Date(ms); return `${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}`; };

/** Characters that Windows, macOS or Linux reject in file names, plus control characters. */
const ILLEGAL = /[\u0000-\u001f<>:"/\\|?*]/g;
export function sanitize(name: string): string {
  const clean = name.replace(ILLEGAL, '_').replace(/[. ]+$/, '').trim();
  return clean && !/^\.+$/.test(clean) ? clean : 'file';
}

const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s_\-(])(\p{L})/gu, (_, p: string, c: string) => p + c.toUpperCase());

/** Null when the options are usable, else a short message. */
export function validate(o: RenameOptions): string | null {
  if (!o.pattern.trim()) return 'Enter a pattern, for example {name}-{n}.{ext}';
  if (!Number.isInteger(o.start) || o.start < 0) return 'Start number must be a whole number, 0 or more.';
  if (!Number.isInteger(o.pad) || o.pad < 1 || o.pad > 10) return 'Digits must be between 1 and 10.';
  if (o.regex && o.find) { try { new RegExp(o.find); } catch { return 'The find pattern is not a valid regular expression.'; } }
  return null;
}

export function sortFiles<T extends RenameFile>(files: T[], order: Order): T[] {
  if (order === 'given') return files;
  const cmp: Record<Exclude<Order, 'given'>, (a: T, b: T) => number> = {
    name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }),
    date: (a, b) => a.lastModified - b.lastModified,
    size: (a, b) => a.size - b.size,
  };
  return [...files].sort(cmp[order]);
}

export interface Renamed { from: string; to: string; duplicate: boolean }

/** New names, in the order the files were given (numbering follows `order`). */
export function renameAll(files: RenameFile[], o: RenameOptions): Renamed[] {
  // Copy the fields explicitly: File keeps name/size/lastModified on its prototype, so spreading loses them.
  const sorted = sortFiles(files.map((f, i) => ({ name: f.name, size: f.size, lastModified: f.lastModified, i })), o.order);
  const out: Renamed[] = new Array(files.length);
  const re = o.find ? new RegExp(o.regex ? o.find : o.find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), o.matchCase ? 'g' : 'gi') : null;
  sorted.forEach((f, k) => {
    const [name, ext] = splitName(f.name);
    let base = name;
    if (re) base = base.replace(re, o.replace);
    const tokens: Record<string, string> = {
      name: base, ext, n: String(o.start + k).padStart(o.pad, '0'),
      date: dateToken(f.lastModified), time: timeToken(f.lastModified), size: String(f.size),
    };
    let to = o.pattern.replace(/\{(name|ext|n|date|time|size)\}/gi, (_, t: string) => tokens[t.toLowerCase()]);
    if (!ext) to = to.replace(/\.$/, ''); // "{name}.{ext}" on a file without extension
    to = o.caseMode === 'lower' ? to.toLowerCase() : o.caseMode === 'upper' ? to.toUpperCase() : o.caseMode === 'title' ? titleCase(to) : to;
    out[f.i] = { from: f.name, to: sanitize(to), duplicate: false };
  });
  const count = new Map<string, number>();
  for (const r of out) count.set(r.to.toLowerCase(), (count.get(r.to.toLowerCase()) ?? 0) + 1);
  for (const r of out) r.duplicate = (count.get(r.to.toLowerCase()) ?? 0) > 1;
  return out;
}
