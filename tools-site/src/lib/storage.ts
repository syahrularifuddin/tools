// The only module that touches localStorage. Everything lives under the "ht:" prefix
// so "Erase everything" can find it. Tool inputs are stored only when the user opts in.
const P = 'ht:';

export function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(P + key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function write(key: string, value: unknown): void {
  try { localStorage.setItem(P + key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
}

export function remove(key: string): void {
  try { localStorage.removeItem(P + key); } catch { /* blocked */ }
}

export function allKeys(): string[] {
  try { return Object.keys(localStorage).filter((k) => k.startsWith(P)).map((k) => k.slice(P.length)); } catch { return []; }
}

export function eraseAll(): void {
  for (const k of allKeys()) remove(k);
}

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  /** BCP 47 tag, or "auto" for the browser's. */
  locale: string;
  currency: string;
  /** Custom symbol shown instead of the currency's own, or "". */
  currencySymbol: string;
  units: 'metric' | 'imperial';
}

export const defaultSettings: Settings = { theme: 'system', locale: 'auto', currency: 'IDR', currencySymbol: '', units: 'metric' };

export function getSettings(): Settings {
  return { ...defaultSettings, ...read<Partial<Settings>>('settings', {}) };
}

export function setSettings(patch: Partial<Settings>): Settings {
  const s = { ...getSettings(), ...patch };
  write('settings', s);
  return s;
}

export const getList = (key: 'fav' | 'recent'): string[] => read<string[]>(key, []);
export const setList = (key: 'fav' | 'recent', v: string[]): void => write(key, v);

export function remembers(slug: string): boolean {
  return read<Record<string, boolean>>('remember', {})[slug] === true;
}
