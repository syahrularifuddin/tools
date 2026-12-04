import { describe, expect, it } from 'vitest';
import { ident, tableName, quoteString, columnSpecs, toSql, createTable, nameFromFile, sqlValue } from './sql';
import { parseDelimited, toTable } from './logic';
import { groupBy, histogram, lineSeries, scatter, ticks, numbers } from './chart';

const FIXTURE = 'name,city,age,score\nAna,Jakarta,31,88.5\nBudi,Bandung,27,\nCitra,Surabaya,45,92\nAna,Jakarta,31,88.5\nDewi,"Yogyakarta, DIY",38,75\n';
const t = toTable(parseDelimited(FIXTURE), true);

describe('identifiers and strings', () => {
  it('quotes per dialect, escaping the quote char', () => {
    expect(ident('order', 'postgres')).toBe('"order"');
    expect(ident('a"b', 'sqlite')).toBe('"a""b"');
    expect(ident('a`b', 'mysql')).toBe('`a``b`');
    expect(ident('a]b', 'mssql')).toBe('[a]]b]');
    expect(tableName('dbo. my table ', 'mssql')).toBe('[dbo].[my table]');
    expect(tableName('', 'postgres')).toBe('"my_table"');
  });
  it('string literals', () => {
    expect(quoteString("O'Neil", 'postgres')).toBe("'O''Neil'");
    expect(quoteString('C:\\temp', 'mysql')).toBe("'C:\\\\temp'");
    expect(quoteString('C:\\temp', 'postgres')).toBe("'C:\\temp'");
    expect(quoteString('Café', 'mssql')).toBe("N'Café'");
    expect(quoteString('Cafe', 'mssql')).toBe("'Cafe'");
  });
  it('table name from a file name', () => {
    expect(nameFromFile('Sales 2024.csv')).toBe('sales_2024');
    expect(nameFromFile('2024.csv')).toBe('t_2024');
    expect(nameFromFile('...')).toBe('my_table');
  });
});

describe('types', () => {
  it('fixture columns', () => {
    expect(columnSpecs(t, 'postgres').map((s) => `${s.name} ${s.sqlType}${s.nullable ? '' : ' NOT NULL'}`)).toEqual([
      'name VARCHAR(50) NOT NULL', 'city VARCHAR(50) NOT NULL', 'age INTEGER NOT NULL', 'score DECIMAL(3, 1)',
    ]);
    expect(columnSpecs(t, 'sqlite').map((s) => s.sqlType)).toEqual(['TEXT', 'TEXT', 'INTEGER', 'REAL']);
    expect(columnSpecs(t, 'mssql').map((s) => s.sqlType)).toEqual(['NVARCHAR(50)', 'NVARCHAR(50)', 'INT', 'DECIMAL(3, 1)']);
  });
  it('big integers, floats in exponent form, dates, booleans, long text', () => {
    const x = { headers: ['big', 'e', 'd', 'ts', 'b', 'long', 'blank'], rows: [['3000000000', '1e5', '2024-02-29', '2024-02-29 10:00', 'true', 'x'.repeat(300), '']] };
    expect(columnSpecs(x, 'postgres').map((s) => s.sqlType)).toEqual(['BIGINT', 'DOUBLE PRECISION', 'DATE', 'TIMESTAMP', 'BOOLEAN', 'TEXT', 'VARCHAR(50)']);
    expect(columnSpecs(x, 'mysql').map((s) => s.sqlType)).toEqual(['BIGINT', 'DOUBLE', 'DATE', 'DATETIME', 'BOOLEAN', 'TEXT', 'VARCHAR(50)']);
    expect(columnSpecs(x, 'mssql').map((s) => s.sqlType)).toEqual(['BIGINT', 'FLOAT', 'DATE', 'DATETIME2', 'BIT', 'NVARCHAR(300)', 'NVARCHAR(50)']);
  });
  it('integers past 18 digits are DECIMAL, not BIGINT', () => {
    const t = { headers: ['id'], rows: [['99999999999999999999'], ['1']] };
    expect(columnSpecs(t, 'postgres')[0].sqlType).toBe('DECIMAL(20, 0)');
    expect(columnSpecs(t, 'mysql')[0].sqlType).toBe('DECIMAL(20, 0)');
    expect(columnSpecs({ headers: ['id'], rows: [['-999999999999999999']] }, 'mssql')[0].sqlType).toBe('BIGINT');
  });
  it('values', () => {
    const [spec] = columnSpecs({ headers: ['b'], rows: [['yes'], ['no']] }, 'mssql');
    expect(sqlValue('yes', spec, { dialect: 'mssql', nulls: true })).toBe('1');
    expect(sqlValue('no', { ...spec }, { dialect: 'postgres', nulls: true })).toBe('FALSE');
    expect(sqlValue('', spec, { dialect: 'postgres', nulls: false })).toBe("''");
  });
});

describe('script', () => {
  const o = { dialect: 'postgres' as const, table: 'people', create: true, batch: 100, nulls: true };
  it('CREATE TABLE + one batched INSERT (known output)', () => {
    expect(toSql(t, o)).toBe(`CREATE TABLE "people" (
  "name" VARCHAR(50) NOT NULL,
  "city" VARCHAR(50) NOT NULL,
  "age" INTEGER NOT NULL,
  "score" DECIMAL(3, 1)
);

INSERT INTO "people" ("name", "city", "age", "score") VALUES
  ('Ana', 'Jakarta', 31, 88.5),
  ('Budi', 'Bandung', 27, NULL),
  ('Citra', 'Surabaya', 45, 92),
  ('Ana', 'Jakarta', 31, 88.5),
  ('Dewi', 'Yogyakarta, DIY', 38, 75);
`);
  });
  it('one statement per row, row limit, drop table, empty table', () => {
    const s = toSql(t, { ...o, create: false, batch: 1 }, 2);
    expect(s.trim().split('\n\n')).toEqual([
      `INSERT INTO "people" ("name", "city", "age", "score") VALUES ('Ana', 'Jakarta', 31, 88.5);`,
      `INSERT INTO "people" ("name", "city", "age", "score") VALUES ('Budi', 'Bandung', 27, NULL);`,
    ]);
    expect(createTable(t, { ...o, drop: true })).toMatch(/^DROP TABLE IF EXISTS "people";\nCREATE TABLE/);
    expect(toSql({ headers: [], rows: [] }, o)).toBe('');
    expect(toSql({ headers: ['a'], rows: [] }, o)).toBe('CREATE TABLE "people" (\n  "a" VARCHAR(50)\n);\n');
  });
  it('SQL Server caps batches at 1000 rows', () => {
    const big = { headers: ['n'], rows: Array.from({ length: 2500 }, (_, i) => [String(i)]) };
    expect(toSql(big, { ...o, dialect: 'mssql', create: false, batch: 5000 }).match(/INSERT INTO/g)?.length).toBe(3);
  });
});

describe('chart data', () => {
  it('group by with sum, mean and count', () => {
    expect(groupBy(t, 'name', 'score', 'sum')).toEqual({ labels: ['Ana', 'Budi', 'Citra', 'Dewi'], values: [177, 0, 92, 75], others: 0 });
    expect(groupBy(t, 'name', 'age', 'mean').values).toEqual([31, 27, 45, 38]);
    expect(groupBy(t, 'city', '', 'count').values).toEqual([2, 1, 1, 1]);
  });
  it('folds small groups into Other', () => {
    const many = { headers: ['k', 'v'], rows: Array.from({ length: 30 }, (_, i) => [`k${i}`, String(i)]) };
    const g = groupBy(many, 'k', 'v', 'sum', 5);
    expect(g.labels.length).toBe(5);
    expect(g.labels[4]).toBe('Other (26)');
    expect(g.values.reduce((a, b) => a + b, 0)).toBe(435);
  });
  it('histogram bins (known counts)', () => {
    const h = histogram([1, 2, 2, 3, 3, 3, 4, 4, 4, 4], 4);
    expect(h.values).toEqual([1, 2, 3, 4]);
    expect(h.edges).toEqual([1, 1.75, 2.5, 3.25, 4]);
    expect(histogram([5, 5, 5]).values).toEqual([3]);
    expect(histogram([]).values).toEqual([]);
    expect(numbers(t, 'score')).toEqual([88.5, 92, 88.5, 75]);
  });
  it('line sorts numeric x and thins long series; scatter pairs numbers', () => {
    expect(lineSeries(t, 'age', 'score')).toEqual({ labels: ['31', '31', '38', '45'], values: [88.5, 88.5, 75, 92] });
    const long = { headers: ['x', 'y'], rows: Array.from({ length: 5000 }, (_, i) => [String(i), String(i * 2)]) };
    expect(lineSeries(long, 'x', 'y', 1000).values.length).toBe(1000);
    expect(scatter(t, 'age', 'score')).toEqual([{ x: 31, y: 88.5 }, { x: 45, y: 92 }, { x: 31, y: 88.5 }, { x: 38, y: 75 }]);
  });
  it('ticks', () => {
    expect(ticks(0, 177)).toEqual([0, 50, 100, 150, 200]);
    expect(ticks(0.1, 0.3)).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
    expect(ticks(5, 5)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(ticks(NaN, 1)).toEqual([0]);
  });
});
