// Mock data from a field schema. Seeded, so the same seed and schema always give the same rows.
// Word lists are our own; emails use reserved example domains, phones use fictional ranges and
// IP addresses use the documentation blocks (RFC 5737), so nothing points at a real person or host.
import { writeDelimited, type Table } from '../csv-studio/logic';
import { toSql, type Dialect } from '../csv-studio/sql';

export type FieldType =
  | 'id' | 'uuid' | 'firstName' | 'lastName' | 'fullName' | 'email' | 'username' | 'phone'
  | 'company' | 'jobTitle' | 'street' | 'city' | 'region' | 'postcode' | 'country'
  | 'date' | 'datetime' | 'integer' | 'decimal' | 'boolean' | 'word' | 'sentence' | 'color' | 'ipv4' | 'url' | 'list';

export interface Field { name: string; type: FieldType | string; min?: string; max?: string; list?: string }
export type Locale = 'id' | 'en' | 'mix';
export type Value = string | number | boolean;

export const TYPES: { value: FieldType; label: string; group: string }[] = [
  { value: 'id', label: 'Row number', group: 'Identity' }, { value: 'uuid', label: 'UUID v4', group: 'Identity' },
  { value: 'fullName', label: 'Full name', group: 'Person' }, { value: 'firstName', label: 'First name', group: 'Person' },
  { value: 'lastName', label: 'Last name', group: 'Person' }, { value: 'email', label: 'Email', group: 'Person' },
  { value: 'username', label: 'Username', group: 'Person' }, { value: 'phone', label: 'Phone', group: 'Person' },
  { value: 'company', label: 'Company', group: 'Work' }, { value: 'jobTitle', label: 'Job title', group: 'Work' },
  { value: 'street', label: 'Street address', group: 'Place' }, { value: 'city', label: 'City', group: 'Place' },
  { value: 'region', label: 'Province / state', group: 'Place' }, { value: 'postcode', label: 'Postal code', group: 'Place' },
  { value: 'country', label: 'Country', group: 'Place' },
  { value: 'integer', label: 'Whole number', group: 'Numbers & dates' }, { value: 'decimal', label: 'Decimal (2 places)', group: 'Numbers & dates' },
  { value: 'boolean', label: 'True / false', group: 'Numbers & dates' }, { value: 'date', label: 'Date', group: 'Numbers & dates' },
  { value: 'datetime', label: 'Date & time (UTC)', group: 'Numbers & dates' },
  { value: 'word', label: 'Word', group: 'Text & web' }, { value: 'sentence', label: 'Sentence', group: 'Text & web' },
  { value: 'color', label: 'Hex colour', group: 'Text & web' }, { value: 'ipv4', label: 'IPv4 address', group: 'Text & web' },
  { value: 'url', label: 'URL', group: 'Text & web' }, { value: 'list', label: 'Pick from my list', group: 'Text & web' },
];

const RANGE: Partial<Record<string, [string, string]>> = {
  integer: ['1', '100'], decimal: ['0', '1000'], date: ['2020-01-01', '2026-12-31'], datetime: ['2020-01-01', '2026-12-31'],
};
export const defaultRange = (type: string): [string, string] => RANGE[type] ?? ['', ''];
export const hasRange = (type: string) => type in RANGE;

// ---------- seeded generator (cyrb128 hash → sfc32) ----------

export function seeded(seed: string): () => number {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < seed.length; i++) {
    const k = seed.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  let a = (h1 ^ h2 ^ h3 ^ h4) >>> 0, b = (h2 ^ h1) >>> 0, c = (h3 ^ h1) >>> 0, d = (h4 ^ h1) >>> 0;
  return () => {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    const t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    const r = (t + d) | 0;
    c = (c + r) | 0;
    return (r >>> 0) / 4294967296;
  };
}

// ---------- word lists ----------

const ID_FIRST = ['Adi', 'Agus', 'Ahmad', 'Aisyah', 'Andi', 'Anisa', 'Arif', 'Ayu', 'Bambang', 'Bayu', 'Budi', 'Cahya', 'Citra', 'Dani', 'Dewi', 'Dian', 'Dimas', 'Eka', 'Eko', 'Fajar', 'Fitri', 'Galih', 'Gilang', 'Hadi', 'Hendra', 'Indah', 'Intan', 'Joko', 'Kartika', 'Lestari', 'Maya', 'Mega', 'Nanda', 'Nur', 'Putri', 'Rahmat', 'Rani', 'Ratna', 'Rizky', 'Sari', 'Siti', 'Surya', 'Taufik', 'Tri', 'Wahyu', 'Wulan', 'Yanti', 'Yoga', 'Yusuf', 'Zahra'];
const ID_LAST = ['Santoso', 'Wijaya', 'Pratama', 'Saputra', 'Kusuma', 'Hidayat', 'Nugroho', 'Setiawan', 'Gunawan', 'Siregar', 'Nasution', 'Simanjuntak', 'Hutapea', 'Sinaga', 'Rahman', 'Hakim', 'Purnomo', 'Susanto', 'Halim', 'Wibowo', 'Utomo', 'Ramadhan', 'Firmansyah', 'Permana', 'Suryadi', 'Kurniawan', 'Maharani', 'Anggraini', 'Lubis', 'Tambunan'];
const EN_FIRST = ['James', 'Olivia', 'Liam', 'Emma', 'Noah', 'Ava', 'Ethan', 'Mia', 'Lucas', 'Chloe', 'Mason', 'Grace', 'Logan', 'Lily', 'Owen', 'Ella', 'Jack', 'Zoe', 'Henry', 'Ruby', 'Leo', 'Ivy', 'Samuel', 'Nora', 'Daniel', 'Hannah', 'Isaac', 'Alice', 'Caleb', 'Clara'];
const EN_LAST = ['Smith', 'Johnson', 'Brown', 'Taylor', 'Miller', 'Wilson', 'Moore', 'Clark', 'Lewis', 'Walker', 'Hall', 'Young', 'King', 'Wright', 'Scott', 'Green', 'Baker', 'Adams', 'Nelson', 'Carter', 'Mitchell', 'Turner', 'Parker', 'Collins', 'Edwards', 'Stewart', 'Morris', 'Murphy', 'Cook', 'Bell'];
const ID_PLACES: [string, string, string][] = [
  ['Jakarta', 'DKI Jakarta', '10'], ['Bandung', 'Jawa Barat', '40'], ['Bekasi', 'Jawa Barat', '17'], ['Bogor', 'Jawa Barat', '16'],
  ['Surabaya', 'Jawa Timur', '60'], ['Malang', 'Jawa Timur', '65'], ['Semarang', 'Jawa Tengah', '50'], ['Surakarta', 'Jawa Tengah', '57'],
  ['Yogyakarta', 'DI Yogyakarta', '55'], ['Medan', 'Sumatera Utara', '20'], ['Palembang', 'Sumatera Selatan', '30'], ['Padang', 'Sumatera Barat', '25'],
  ['Pekanbaru', 'Riau', '28'], ['Makassar', 'Sulawesi Selatan', '90'], ['Manado', 'Sulawesi Utara', '95'], ['Denpasar', 'Bali', '80'],
  ['Balikpapan', 'Kalimantan Timur', '76'], ['Pontianak', 'Kalimantan Barat', '78'], ['Banjarmasin', 'Kalimantan Selatan', '70'],
  ['Mataram', 'Nusa Tenggara Barat', '83'], ['Kupang', 'Nusa Tenggara Timur', '85'], ['Jayapura', 'Papua', '99'], ['Ambon', 'Maluku', '97'],
];
const EN_PLACES: [string, string, string][] = [
  ['Springfield', 'IL', '62'], ['Portland', 'OR', '97'], ['Austin', 'TX', '73'], ['Denver', 'CO', '80'], ['Madison', 'WI', '53'],
  ['Boise', 'ID', '83'], ['Raleigh', 'NC', '27'], ['Tucson', 'AZ', '85'], ['Columbus', 'OH', '43'], ['Richmond', 'VA', '23'],
  ['Salem', 'MA', '01'], ['Fresno', 'CA', '93'], ['Omaha', 'NE', '68'], ['Tampa', 'FL', '33'], ['Albany', 'NY', '12'],
];
const ID_STREETS = ['Merdeka', 'Sudirman', 'Thamrin', 'Diponegoro', 'Gatot Subroto', 'Ahmad Yani', 'Pemuda', 'Pahlawan', 'Veteran', 'Gajah Mada', 'Hayam Wuruk', 'Asia Afrika', 'Kenanga', 'Melati', 'Mawar', 'Cendana', 'Flamboyan', 'Anggrek', 'Kebon Jeruk', 'Cempaka'];
const EN_STREETS = ['Oak', 'Maple', 'Cedar', 'Pine', 'Elm', 'Willow', 'Lake', 'Hill', 'Park', 'Sunset', 'River', 'Main', 'Church', 'Mill', 'Spring'];
const EN_STREET_KIND = ['Street', 'Avenue', 'Road', 'Lane', 'Drive', 'Court'];
const ID_CO_A = ['Sinar', 'Maju', 'Karya', 'Cahaya', 'Mitra', 'Sumber', 'Prima', 'Bumi', 'Mega', 'Nusa', 'Tunas', 'Surya'];
const ID_CO_B = ['Jaya', 'Abadi', 'Sejahtera', 'Makmur', 'Mandiri', 'Utama', 'Lestari', 'Perkasa', 'Sentosa', 'Gemilang'];
const EN_CO_A = ['Blue', 'North', 'Bright', 'Silver', 'Green', 'Red', 'Swift', 'Iron', 'Clear', 'Summit'];
const EN_CO_B = ['wind', 'field', 'stone', 'bridge', 'wave', 'path', 'light', 'peak', 'oak', 'river'];
const EN_CO_C = ['Labs', 'Inc.', 'Group', 'Co.', 'Systems', 'Studio', 'Partners'];
const JOBS = ['Software Engineer', 'Product Manager', 'Data Analyst', 'Graphic Designer', 'Accountant', 'Sales Executive', 'Marketing Specialist', 'HR Officer', 'Customer Support Agent', 'Operations Manager', 'Teacher', 'Nurse', 'Consultant', 'Project Coordinator', 'QA Engineer', 'Content Writer'];
const COUNTRIES = ['Indonesia', 'Malaysia', 'Singapore', 'Thailand', 'Vietnam', 'Philippines', 'Japan', 'Australia', 'United States', 'United Kingdom', 'Germany', 'Netherlands', 'India', 'Brazil', 'Canada'];
const WORDS = ['apple', 'river', 'quiet', 'bright', 'stone', 'garden', 'cloud', 'paper', 'window', 'market', 'silver', 'forest', 'coffee', 'pencil', 'harbor', 'island', 'lamp', 'yellow', 'ocean', 'basket', 'rocket', 'mountain', 'candle', 'orange', 'planet', 'velvet', 'meadow', 'lantern', 'breeze', 'copper', 'tiger', 'mango', 'rain', 'bridge', 'little', 'happy', 'green', 'early', 'warm'];
const DOMAINS = ['example.com', 'example.net', 'example.org'];
const TEST_NETS = ['192.0.2', '198.51.100', '203.0.113'];

// ---------- generation ----------

const ascii = (s: string) => s.normalize('NFKD').replace(/[^\w]/g, '').toLowerCase();
const pad = (n: number, w = 2) => String(n).padStart(w, '0');
const dayMs = 86_400_000;

export function parseDay(s: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return NaN;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  return new Date(t).getUTCDate() === +m[3] ? t : NaN;
}

export function validate(fields: Field[], rows: number): string | null {
  if (!fields.length) return 'Add at least one field.';
  if (!Number.isInteger(rows) || rows < 1 || rows > MAX_ROWS) return `Rows must be a whole number from 1 to ${MAX_ROWS.toLocaleString('en')}.`;
  const seen = new Set<string>();
  for (const [i, f] of fields.entries()) {
    const name = f.name.trim();
    const where = `Field ${i + 1}${name ? ` (${name})` : ''}`;
    if (!name) return `Field ${i + 1} needs a name.`;
    if (seen.has(name)) return `Two fields are called "${name}".`;
    seen.add(name);
    if (f.type === 'integer' || f.type === 'decimal') {
      const lo = Number(f.min), hi = Number(f.max);
      if (f.min?.trim() === '' || f.max?.trim() === '' || !Number.isFinite(lo) || !Number.isFinite(hi)) return `${where}: enter a minimum and maximum number.`;
      if (lo > hi) return `${where}: the minimum is above the maximum.`;
      if (f.type === 'integer' && (!Number.isSafeInteger(Math.ceil(lo)) || !Number.isSafeInteger(Math.floor(hi)) || Math.ceil(lo) > Math.floor(hi))) return `${where}: no whole number lies in this range.`;
    }
    if (f.type === 'date' || f.type === 'datetime') {
      const lo = parseDay(f.min ?? ''), hi = parseDay(f.max ?? '');
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) return `${where}: dates must be YYYY-MM-DD.`;
      if (lo > hi) return `${where}: the start date is after the end date.`;
    }
    if (f.type === 'list' && !splitList(f.list ?? '').length) return `${where}: enter some values, separated by commas.`;
    if (!TYPES.some((t) => t.value === f.type)) return `${where}: unknown type.`;
  }
  return null;
}

export const MAX_ROWS = 100_000;
export const splitList = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);

/** Generate `count` rows. Values in one row share a person (name, email and username match). */
export function generate(fields: Field[], count: number, seed: string, locale: Locale): Value[][] {
  const r = seeded(seed);
  const int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  const pick = <T>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const lists = fields.map((f) => (f.type === 'list' ? splitList(f.list ?? '') : []));
  const out: Value[][] = [];
  for (let i = 0; i < count; i++) {
    const id = locale === 'id' || (locale === 'mix' && r() < 0.5);
    let first = '', last = '', place: [string, string, string] | null = null, company = '';
    const person = () => {
      if (!first) { first = pick(id ? ID_FIRST : EN_FIRST); last = pick(id ? ID_LAST : EN_LAST); }
    };
    const where = () => (place ??= pick(id ? ID_PLACES : EN_PLACES));
    const row = fields.map((f, c): Value => {
      switch (f.type) {
        case 'id': return i + 1;
        case 'uuid': {
          const h = Array.from({ length: 16 }, () => int(0, 255));
          h[6] = (h[6] & 0x0f) | 0x40;
          h[8] = (h[8] & 0x3f) | 0x80;
          const x = h.map((b) => b.toString(16).padStart(2, '0')).join('');
          return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
        }
        case 'firstName': person(); return first;
        case 'lastName': person(); return last;
        case 'fullName': person(); return `${first} ${last}`;
        case 'email': person(); return `${ascii(first)}.${ascii(last)}${int(0, 3) ? '' : int(1, 99)}@${pick(DOMAINS)}`;
        case 'username': person(); return `${ascii(first)}${pick(['', '_', '.'])}${ascii(last).slice(0, int(1, 4))}${int(1, 999)}`;
        case 'phone': return id
          ? `+62 8${pick(['1', '2', '5', '7', '8', '9'])}${int(1, 9)}-${pad(int(0, 9999), 4)}-${pad(int(0, 9999), 4)}`
          : `+1 (${int(201, 989)}) 555-01${pad(int(0, 99))}`; // 555-0100…0199 are reserved for fiction
        case 'company': return (company ||= id ? `${pick(['PT', 'PT', 'CV'])} ${pick(ID_CO_A)} ${pick(ID_CO_B)}` : `${pick(EN_CO_A)}${pick(EN_CO_B)} ${pick(EN_CO_C)}`);
        case 'jobTitle': return pick(JOBS);
        case 'street': return id ? `Jl. ${pick(ID_STREETS)} No. ${int(1, 250)}` : `${int(1, 9999)} ${pick(EN_STREETS)} ${pick(EN_STREET_KIND)}`;
        case 'city': return where()[0];
        case 'region': return where()[1];
        case 'postcode': return `${where()[2]}${pad(int(0, 999), 3)}`;
        case 'country': return id ? 'Indonesia' : pick(COUNTRIES);
        case 'integer': return int(Math.ceil(Number(f.min)), Math.floor(Number(f.max)));
        case 'decimal': {
          const lo = Math.round(Number(f.min) * 100), hi = Math.round(Number(f.max) * 100);
          return Number((int(lo, hi) / 100).toFixed(2));
        }
        case 'boolean': return r() < 0.5;
        case 'date': case 'datetime': {
          const lo = parseDay(f.min ?? ''), hi = parseDay(f.max ?? '');
          if (f.type === 'date') return new Date(lo + int(0, Math.round((hi - lo) / dayMs)) * dayMs).toISOString().slice(0, 10);
          return new Date(lo + int(0, (hi - lo) / 1000 + 86399) * 1000).toISOString().replace('.000', '');
        }
        case 'word': return pick(WORDS);
        case 'sentence': {
          const w = Array.from({ length: int(5, 11) }, () => pick(WORDS)).join(' ');
          return `${w[0].toUpperCase()}${w.slice(1)}.`;
        }
        case 'color': return `#${int(0, 0xffffff).toString(16).padStart(6, '0')}`;
        case 'ipv4': return `${pick(TEST_NETS)}.${int(1, 254)}`;
        case 'url': return `https://${pick(DOMAINS)}/${pick(WORDS)}/${pick(WORDS)}-${int(1, 999)}`;
        case 'list': return pick(lists[c]);
        default: return '';
      }
    });
    out.push(row);
  }
  return out;
}

// ---------- output ----------

export type Format = 'json' | 'csv' | 'sql' | 'ts';

const asTable = (fields: Field[], rows: Value[][]): Table => ({ headers: fields.map((f) => f.name.trim()), rows: rows.map((r) => r.map(String)) });

export function render(fields: Field[], rows: Value[][], format: Format, o: { dialect: Dialect; table: string }): string {
  const names = fields.map((f) => f.name.trim());
  const objects = () => rows.map((r) => Object.fromEntries(names.map((n, c) => [n, r[c]])));
  if (format === 'csv') return writeDelimited(asTable(fields, rows), { delimiter: ',' });
  if (format === 'sql') return toSql(asTable(fields, rows), { dialect: o.dialect, table: o.table, create: true, batch: 100, nulls: true });
  if (format === 'ts') {
    const tsType = (c: number) => { const v = rows[0]?.[c]; return typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'boolean' : 'string'; };
    const key = (n: string) => (/^[A-Za-z_$][\w$]*$/.test(n) ? n : JSON.stringify(n));
    const iface = `export interface Row {\n${names.map((n, c) => `  ${key(n)}: ${tsType(c)};`).join('\n')}\n}`;
    const body = rows.map((r) => `  { ${names.map((n, c) => `${key(n)}: ${JSON.stringify(r[c])}`).join(', ')} },`).join('\n');
    return `${iface}\n\nexport const rows: Row[] = [\n${body}\n];\n`;
  }
  return JSON.stringify(objects(), null, 2);
}
