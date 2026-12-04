// SQL from a table: CREATE TABLE with inferred column types and batched INSERT statements.
// Used by csv-studio (and its SQL presets) and mock-data-generator.
import { cellType, columnTypes, isNumeric, type CellType, type Table } from './logic';

export type Dialect = 'postgres' | 'mysql' | 'sqlite' | 'mssql';
export const DIALECTS: { value: Dialect; label: string }[] = [
  { value: 'postgres', label: 'PostgreSQL' }, { value: 'mysql', label: 'MySQL / MariaDB' },
  { value: 'sqlite', label: 'SQLite' }, { value: 'mssql', label: 'SQL Server' },
];

export interface SqlOpts {
  dialect: Dialect; table: string; create: boolean; drop?: boolean;
  /** Rows per INSERT statement (1 = one statement per row). */
  batch: number;
  /** Blank cells become NULL (otherwise ''). */
  nulls: boolean;
}

/** Quote an identifier for the dialect. Always quoted, so reserved words and spaces are safe. */
export function ident(name: string, d: Dialect): string {
  if (d === 'mysql') return `\`${name.replace(/`/g, '``')}\``;
  if (d === 'mssql') return `[${name.replace(/]/g, ']]')}]`;
  return `"${name.replace(/"/g, '""')}"`;
}

/** schema.table → each part quoted. */
export function tableName(name: string, d: Dialect): string {
  const parts = (name.trim() || 'my_table').split('.').map((p) => p.trim()).filter(Boolean);
  return parts.map((p) => ident(p, d)).join('.');
}

export function quoteString(v: string, d: Dialect): string {
  let s = v.replace(/'/g, "''");
  if (d === 'mysql') s = s.replace(/\\/g, '\\\\'); // MySQL treats backslash as an escape by default
  return d === 'mssql' && /[^\x00-\x7f]/.test(v) ? `N'${s}'` : `'${s}'`;
}

export interface ColumnSpec { name: string; type: CellType; sqlType: string; nullable: boolean }

/** Column SQL types: integers → INTEGER/BIGINT, decimals → DECIMAL(p,s) (REAL in SQLite), dates, booleans, else text. */
export function columnSpecs(t: Table, d: Dialect): ColumnSpec[] {
  const types = columnTypes(t);
  return t.headers.map((name, c) => {
    const type = types[c];
    let nullable = false, maxLen = 0, intDigits = 1, scale = 0, big = false;
    for (const r of t.rows) {
      const v = r[c];
      if (v === '') { nullable = true; continue; }
      if (v.length > maxLen) maxLen = v.length;
      if (isNumeric(type)) {
        const [ip, fp = ''] = v.replace('-', '').split(/[eE]/)[0].split('.');
        intDigits = Math.max(intDigits, ip.length);
        scale = Math.max(scale, fp.length);
        if (type === 'integer' && Math.abs(Number(v)) > 2147483647) big = true;
      }
    }
    if (/[eE]/.test(t.rows.map((r) => r[c]).join(''))) scale = -1; // exponent notation: use a float type
    return { name, type, nullable: nullable || !t.rows.length, sqlType: sqlType(d, type, { maxLen, intDigits, scale, big }) };
  });
}

function sqlType(d: Dialect, t: CellType, m: { maxLen: number; intDigits: number; scale: number; big: boolean }): string {
  switch (t) {
    case 'integer':
      if (d === 'sqlite') return 'INTEGER';
      return m.big ? 'BIGINT' : d === 'postgres' ? 'INTEGER' : 'INT';
    case 'number':
      if (d === 'sqlite') return 'REAL';
      if (m.scale < 0 || m.intDigits + m.scale > 38) return d === 'postgres' ? 'DOUBLE PRECISION' : d === 'mysql' ? 'DOUBLE' : 'FLOAT';
      return `DECIMAL(${m.intDigits + m.scale}, ${m.scale})`;
    case 'boolean':
      return d === 'mssql' ? 'BIT' : d === 'sqlite' ? 'INTEGER' : 'BOOLEAN';
    case 'date':
      return d === 'sqlite' ? 'TEXT' : 'DATE';
    case 'datetime':
      return d === 'sqlite' ? 'TEXT' : d === 'postgres' ? 'TIMESTAMP' : d === 'mysql' ? 'DATETIME' : 'DATETIME2';
    default: {
      const n = Math.max(50, Math.ceil(m.maxLen / 50) * 50);
      if (d === 'sqlite') return 'TEXT';
      if (d === 'postgres') return m.maxLen > 255 ? 'TEXT' : `VARCHAR(${Math.min(255, n)})`;
      if (d === 'mysql') return m.maxLen > 255 ? 'TEXT' : `VARCHAR(${Math.min(255, n)})`;
      return m.maxLen > 4000 ? 'NVARCHAR(MAX)' : `NVARCHAR(${Math.min(4000, n)})`;
    }
  }
}

export function sqlValue(v: string, spec: ColumnSpec, o: Pick<SqlOpts, 'dialect' | 'nulls'>): string {
  if (v === '') return o.nulls ? 'NULL' : "''";
  if (isNumeric(spec.type) && isNumeric(cellType(v))) return v;
  if (spec.type === 'boolean') {
    const yes = /^(true|yes)$/i.test(v);
    return o.dialect === 'postgres' || o.dialect === 'mysql' ? (yes ? 'TRUE' : 'FALSE') : yes ? '1' : '0';
  }
  return quoteString(v, o.dialect);
}

export function createTable(t: Table, o: SqlOpts, specs = columnSpecs(t, o.dialect)): string {
  const name = tableName(o.table, o.dialect);
  const cols = specs.map((s) => `  ${ident(s.name, o.dialect)} ${s.sqlType}${s.nullable ? '' : ' NOT NULL'}`).join(',\n');
  const drop = o.drop ? `DROP TABLE IF EXISTS ${name};\n` : ''; // SQL Server 2016+ supports IF EXISTS too
  return `${drop}CREATE TABLE ${name} (\n${cols}\n);`;
}

/** The whole script. `limit` caps the rows written (for previews). */
export function toSql(t: Table, o: SqlOpts, limit = Infinity): string {
  if (!t.headers.length) return '';
  const specs = columnSpecs(t, o.dialect);
  const out: string[] = [];
  if (o.create) out.push(createTable(t, o, specs));
  const head = `INSERT INTO ${tableName(o.table, o.dialect)} (${specs.map((s) => ident(s.name, o.dialect)).join(', ')}) VALUES`;
  const batch = Math.max(1, Math.min(o.dialect === 'mssql' ? 1000 : 10000, Math.floor(o.batch) || 1));
  const rows = limit < t.rows.length ? t.rows.slice(0, limit) : t.rows;
  for (let i = 0; i < rows.length; i += batch) {
    const vals = rows.slice(i, i + batch).map((r) => `(${r.map((v, c) => sqlValue(v, specs[c], o)).join(', ')})`);
    out.push(batch === 1 ? `${head} ${vals[0]};` : `${head}\n  ${vals.join(',\n  ')};`);
  }
  return out.join('\n\n') + '\n';
}

/** A safe default table name from a file name: "Sales 2024.csv" → "sales_2024". */
export function nameFromFile(file: string): string {
  const base = file.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
  return /^[a-z_]/.test(base) ? base : base ? `t_${base}` : 'my_table';
}
