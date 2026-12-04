import { parseYmd, toDays, weekday, type Ymd } from '../date-difference/dates';
import { countWorkdays, type Weekend } from '../date-difference/weeks';

/** The shared holiday list, stored under the "holidays" key. */
export interface Holiday { date: string; name: string }

export interface Result { working: number; calendar: number; weekendDays: number; holidays: Holiday[] }

/** Working days from `a` to `b` (both included when `includeEnd`), skipping weekend days and holidays. */
export function workingDays(a: Ymd, b: Ymd, weekend: Weekend, list: Holiday[], includeEnd: boolean): Result {
  let from = toDays(a), to = toDays(b);
  if (to < from) [from, to] = [to, from];
  const end = to + (includeEnd ? 1 : 0);
  const days = holidayDays(list);
  const holidays = list.filter((h) => { const d = toDays(parseYmd(h.date)!); return d >= from && d < end && !weekend.has(weekday(d)); });
  const calendar = end - from;
  const working = countWorkdays(from, end, weekend, days);
  return { working, calendar, weekendDays: calendar - countWorkdays(from, end, weekend), holidays: dedupeByDate(holidays) };
}

const dedupeByDate = (l: Holiday[]) => l.filter((h, i) => l.findIndex((x) => x.date === h.date) === i);

/** Day numbers of all valid holiday dates. */
export const holidayDays = (list: Holiday[]): Set<number> =>
  new Set(list.map((h) => parseYmd(h.date)).filter((p): p is Ymd => !!p).map(toDays));

/** Read an imported JSON file: an array of {date: 'YYYY-MM-DD', name}. Invalid entries are skipped. */
export function parseHolidays(text: string): { list: Holiday[]; skipped: number } | { error: string } {
  let data: unknown;
  try { data = JSON.parse(text); } catch { return { error: 'That file is not valid JSON.' }; }
  if (data && typeof data === 'object' && !Array.isArray(data) && Array.isArray((data as { holidays?: unknown }).holidays)) data = (data as { holidays: unknown[] }).holidays;
  if (!Array.isArray(data)) return { error: 'Expected a list like [{"date": "2025-12-25", "name": "Christmas"}].' };
  const list: Holiday[] = [];
  for (const x of data) {
    const date = typeof x?.date === 'string' ? x.date.trim() : '';
    if (parseYmd(date)) list.push({ date, name: typeof x.name === 'string' ? x.name.slice(0, 200) : '' });
  }
  return { list, skipped: data.length - list.length };
}

/** Union of two lists, sorted by date, without exact duplicates. */
export function mergeHolidays(a: Holiday[], b: Holiday[]): Holiday[] {
  const seen = new Set<string>();
  return [...a, ...b].filter((h) => { const k = `${h.date}|${h.name}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((x, y) => x.date.localeCompare(y.date) || x.name.localeCompare(y.name));
}
