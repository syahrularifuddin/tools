// Cron expressions: 5 fields (minute hour day-of-month month day-of-week) or 6 with seconds first.
// Day matching follows Vixie cron: when both day-of-month and day-of-week are restricted
// (neither starts with * or ?), a day matches if EITHER does.

export type Item =
  | { kind: 'all' }
  | { kind: 'value'; v: number }
  | { kind: 'range'; a: number; b: number }
  | { kind: 'step'; a: number; b: number; n: number; full: boolean };

export interface FieldVal { raw: string; items: Item[]; values: number[]; star: boolean }
export interface Cron { seconds: FieldVal | null; minute: FieldVal; hour: FieldVal; dom: FieldVal; month: FieldVal; dow: FieldVal }

interface Spec { key: keyof Cron; name: string; min: number; max: number; names?: string[] }

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const SPECS: Spec[] = [
  { key: 'seconds', name: 'Second', min: 0, max: 59 },
  { key: 'minute', name: 'Minute', min: 0, max: 59 },
  { key: 'hour', name: 'Hour', min: 0, max: 23 },
  { key: 'dom', name: 'Day of month', min: 1, max: 31 },
  { key: 'month', name: 'Month', min: 1, max: 12, names: MONTHS.map((m) => m.slice(0, 3).toUpperCase()) },
  { key: 'dow', name: 'Day of week', min: 0, max: 7, names: DAYS.slice(0, 7).map((d) => d.slice(0, 3).toUpperCase()) },
];

export const MACROS: Record<string, string> = {
  '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *',
};

function parseField(raw: string, sp: Spec): FieldVal | string {
  if (/[LW#]/i.test(raw.replace(/[A-Z]{3}/gi, (m) => (sp.names?.includes(m.toUpperCase()) ? '' : m)))) {
    return `${sp.name}: Quartz-style L, W and # are not supported`;
  }
  const num = (t: string): number | string => {
    const i = sp.names?.indexOf(t.toUpperCase()) ?? -1;
    if (i >= 0) return sp.min + i;
    if (!/^\d+$/.test(t)) return `${sp.name}: "${t}" is not a valid value`;
    const n = Number(t);
    return n < sp.min || n > sp.max ? `${sp.name}: ${n} is out of range ${sp.min}–${sp.max}` : n;
  };
  const items: Item[] = [];
  const set = new Set<number>();
  const add = (a: number, b: number, n = 1) => { for (let v = a; v <= b; v += n) set.add(sp.key === 'dow' && v === 7 ? 0 : v); };
  for (const part of raw.split(',')) {
    if (!part) return `${sp.name}: empty item in "${raw}"`;
    const [base, stepStr, extra] = part.split('/');
    if (extra !== undefined) return `${sp.name}: "${part}" has more than one /`;
    let a: number, b: number, isAll = false;
    if (base === '*' || base === '?') { a = sp.min; b = sp.key === 'dow' ? 6 : sp.max; isAll = true; }
    else {
      const [x, y, z] = base.split('-');
      if (z !== undefined || x === '' || y === '') return `${sp.name}: "${base}" is not a valid range`;
      const nx = num(x);
      if (typeof nx === 'string') return nx;
      a = nx;
      if (y !== undefined) {
        const ny = num(y);
        if (typeof ny === 'string') return ny;
        if (ny < nx) return `${sp.name}: range ${x}-${y} runs backwards`;
        b = ny;
      } else b = stepStr !== undefined ? (sp.key === 'dow' ? 6 : sp.max) : nx;
    }
    if (stepStr !== undefined) {
      if (!/^\d+$/.test(stepStr) || Number(stepStr) < 1) return `${sp.name}: step "${stepStr}" must be a whole number of 1 or more`;
      const n = Number(stepStr);
      add(a, b, n);
      items.push({ kind: 'step', a, b, n, full: isAll });
    } else {
      add(a, b);
      items.push(isAll ? { kind: 'all' } : a === b ? { kind: 'value', v: a } : { kind: 'range', a, b });
    }
  }
  return { raw, items, values: [...set].sort((x, y) => x - y), star: raw.startsWith('*') || raw.startsWith('?') };
}

export function parseCron(expr: string): { cron: Cron; error?: undefined } | { error: string; cron?: undefined } {
  let t = expr.trim().replace(/\s+/g, ' ');
  if (!t) return { error: 'Enter a cron expression, e.g. 0 9 * * 1-5' };
  if (t.startsWith('@')) {
    const m = MACROS[t.toLowerCase()];
    if (t.toLowerCase() === '@reboot') return { error: '@reboot runs once when the machine starts; it has no schedule' };
    if (!m) return { error: `Unknown shortcut "${t}". Use @yearly, @monthly, @weekly, @daily or @hourly` };
    t = m;
  }
  const parts = t.split(' ');
  if (parts.length !== 5 && parts.length !== 6) return { error: `Expected 5 or 6 fields, found ${parts.length}` };
  const specs = parts.length === 6 ? SPECS : SPECS.slice(1);
  const cron = { seconds: null } as Cron;
  for (const [i, sp] of specs.entries()) {
    const f = parseField(parts[i], sp);
    if (typeof f === 'string') return { error: f };
    (cron[sp.key] as FieldVal) = f;
  }
  return { cron };
}

// ---------- English ----------

const pad = (n: number) => String(n).padStart(2, '0');
const isAll = (f: FieldVal) => f.items.length === 1 && f.items[0].kind === 'all';
const valuesOnly = (f: FieldVal) => f.items.every((i) => i.kind === 'value');
export function join(xs: string[]): string {
  return xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}
const plural = (n: number, unit: string) => (n === 1 ? unit : `${n} ${unit}s`);

/** "every 15 minutes", "at minute 0 and 30", "at minute 10 through 20". */
function phrase(f: FieldVal, unit: string, max: number, min = 0): string {
  const step = (i: Extract<Item, { kind: 'step' }>) =>
    `every ${plural(i.n, unit)}${i.full ? '' : i.b === max ? ` from ${unit} ${i.a}` : ` from ${unit} ${i.a} through ${i.b}`}`;
  if (f.items.length === 1 && f.items[0].kind === 'step') {
    const i = f.items[0];
    return i.a === min && i.b === max ? `every ${plural(i.n, unit)}` : step(i);
  }
  return `at ${unit} ${join(f.items.map((i) => i.kind === 'value' ? String(i.v) : i.kind === 'range' ? `${i.a} through ${i.b}` : i.kind === 'step' ? step(i) : 'any'))}`;
}

function hourPhrase(f: FieldVal): string {
  const span = (a: number, b: number) => `${pad(a)}:00–${pad(b)}:59`;
  if (f.items.length === 1) {
    const i = f.items[0];
    if (i.kind === 'range') return `between ${pad(i.a)}:00 and ${pad(i.b)}:59`;
    if (i.kind === 'step') return i.a === 0 && i.b === 23 ? `every ${plural(i.n, 'hour')}` : `every ${plural(i.n, 'hour')} between ${pad(i.a)}:00 and ${pad(i.b)}:59`;
  }
  return `during ${join(f.items.map((i) => i.kind === 'value' ? span(i.v, i.v) : i.kind === 'range' ? span(i.a, i.b) : i.kind === 'step' ? `every ${plural(i.n, 'hour')} from ${pad(i.a)}:00` : 'any hour'))}`;
}

function timePart(c: Cron): string {
  const s = c.seconds;
  const count = (f: FieldVal | null) => (f ? f.values.length : 1);
  if ((!s || valuesOnly(s)) && valuesOnly(c.minute) && valuesOnly(c.hour) && count(s) * count(c.minute) * count(c.hour) <= 6) {
    const times: string[] = [];
    for (const h of c.hour.values) for (const m of c.minute.values) for (const sec of s ? s.values : [-1]) {
      times.push(`${pad(h)}:${pad(m)}${sec >= 0 ? `:${pad(sec)}` : ''}`);
    }
    return `at ${join(times)}`;
  }
  const secP = s ? (isAll(s) ? 'every second' : phrase(s, 'second', 59)) : '';
  let minP: string;
  if (isAll(c.minute)) minP = !s ? 'every minute' : isAll(s) ? '' : valuesOnly(s) ? 'of every minute' : '';
  else minP = phrase(c.minute, 'minute', 59);
  let hourP = '';
  if (!isAll(c.hour)) hourP = hourPhrase(c.hour);
  else if (!isAll(c.minute) && valuesOnly(c.minute)) hourP = 'past every hour';
  let out = secP;
  if (minP) out = out ? (minP.startsWith('of ') ? `${out} ${minP}` : `${out}, ${minP}`) : minP;
  if (hourP) out = hourP.startsWith('past ') ? `${out} ${hourP}` : `${out}, ${hourP}`;
  return out;
}

function domPart(f: FieldVal): string {
  if (f.items.length === 1 && f.items[0].kind === 'step') {
    const i = f.items[0];
    return `every ${plural(i.n, 'day')} of the month${i.a > 1 ? ` starting on day ${i.a}` : ''}${i.b < 31 ? ` through day ${i.b}` : ''}`;
  }
  const many = f.values.length > 1;
  return `on day${many ? 's' : ''} ${join(f.items.map((i) => i.kind === 'value' ? String(i.v) : i.kind === 'range' ? `${i.a} through ${i.b}` : i.kind === 'step' ? `every ${i.n} from ${i.a} through ${i.b}` : 'any'))} of the month`;
}

function monthPart(f: FieldVal): string {
  const nm = (n: number) => MONTHS[n - 1];
  if (f.items.length === 1 && f.items[0].kind === 'step') {
    const i = f.items[0];
    return `every ${plural(i.n, 'month')}${i.a > 1 ? ` starting in ${nm(i.a)}` : ''}${i.b < 12 ? ` through ${nm(i.b)}` : ''}`;
  }
  return `in ${join(f.items.map((i) => i.kind === 'value' ? nm(i.v) : i.kind === 'range' ? `${nm(i.a)} through ${nm(i.b)}` : i.kind === 'step' ? `every ${plural(i.n, 'month')} from ${nm(i.a)} through ${nm(i.b)}` : 'any month'))}`;
}

function dowPart(f: FieldVal): string {
  const one = f.items.length === 1 ? f.items[0] : null;
  if (one?.kind === 'range') return `${DAYS[one.a]} through ${DAYS[one.b]}`;
  if (one?.kind === 'step') return `every ${plural(one.n, 'day')} of the week from ${DAYS[one.a]}`;
  return `on ${join(f.items.map((i) => i.kind === 'value' ? DAYS[i.v] : i.kind === 'range' ? `${DAYS[i.a]} through ${DAYS[i.b]}` : i.kind === 'step' ? `every ${i.n} days from ${DAYS[i.a]}` : 'any day'))}`;
}

export function explain(c: Cron): string {
  const parts = [timePart(c)];
  const domR = !c.dom.star, dowR = !c.dow.star;
  if (domR && dowR) parts.push(`${domPart(c.dom)} or ${dowPart(c.dow).replace(/^(?!on )/, 'on ')}`);
  else {
    if (!isAll(c.dom) && c.dom.values.length < 31) parts.push(domPart(c.dom));
    if (!isAll(c.dow) && c.dow.values.length < 7) parts.push(dowPart(c.dow));
  }
  if (!isAll(c.month)) parts.push(monthPart(c.month));
  const s = parts.join(', ');
  return `${s[0].toUpperCase()}${s.slice(1)}.`;
}

// ---------- Next runs ----------

const YEARS_AHEAD = 8; // long enough for 29 February plus a non-leap century year

/** The next `count` run times strictly after `from` (ms). Local time, or UTC when `utc` is true. */
export function nextRuns(c: Cron, from: number, count = 10, utc = false): Date[] {
  const step = c.seconds ? 1000 : 60000;
  const start = Math.floor(from / step) * step + step;
  const sd = new Date(start);
  const y0 = utc ? sd.getUTCFullYear() : sd.getFullYear();
  const m0 = utc ? sd.getUTCMonth() : sd.getMonth();
  const d0 = utc ? sd.getUTCDate() : sd.getDate();
  const sH = utc ? sd.getUTCHours() : sd.getHours();
  const sM = utc ? sd.getUTCMinutes() : sd.getMinutes();
  const make = (y: number, mo: number, d: number, h: number, mi: number, s: number) =>
    utc ? new Date(Date.UTC(y, mo, d, h, mi, s)) : new Date(y, mo, d, h, mi, s);
  const dom = new Set(c.dom.values), mon = new Set(c.month.values), dow = new Set(c.dow.values);
  const secs = c.seconds ? c.seconds.values : [0];
  const out: Date[] = [];
  for (let i = 0; i <= YEARS_AHEAD * 366 && out.length < count; i++) {
    const cal = new Date(Date.UTC(y0, m0, d0 + i)); // pure calendar arithmetic, no time zone
    const y = cal.getUTCFullYear(), mo = cal.getUTCMonth(), d = cal.getUTCDate();
    if (!mon.has(mo + 1)) continue;
    const domOk = dom.has(d), dowOk = dow.has(cal.getUTCDay());
    if (!(c.dom.star || c.dow.star ? domOk && dowOk : domOk || dowOk)) continue;
    for (const h of c.hour.values) {
      if (i === 0 && h < sH) continue;
      for (const mi of c.minute.values) {
        if (i === 0 && h === sH && mi < sM) continue;
        for (const s of secs) {
          const t = make(y, mo, d, h, mi, s);
          if (t.getTime() < start) continue;
          // A local time inside a DST gap doesn't exist; the Date shifts it, so skip it.
          if (!utc && (t.getHours() !== h || t.getMinutes() !== mi)) continue;
          out.push(t);
          if (out.length >= count) return out;
        }
      }
    }
  }
  return out;
}

export const PRESETS: { expr: string; label: string }[] = [
  { expr: '* * * * *', label: 'Every minute' },
  { expr: '*/5 * * * *', label: 'Every 5 minutes' },
  { expr: '0 * * * *', label: 'Hourly' },
  { expr: '0 0 * * *', label: 'Daily at midnight' },
  { expr: '0 9 * * 1-5', label: 'Weekdays at 09:00' },
  { expr: '0 0 * * 0', label: 'Weekly on Sunday' },
  { expr: '0 0 1 * *', label: 'Monthly on the 1st' },
  { expr: '0 0 1 1 *', label: 'Yearly on 1 January' },
];
