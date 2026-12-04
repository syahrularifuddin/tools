// SQL dialects and string quoting, kept apart so small tools (sql-in-clause) don't load the table-to-SQL code.

export type Dialect = 'postgres' | 'mysql' | 'sqlite' | 'mssql';
export const DIALECTS: { value: Dialect; label: string }[] = [
  { value: 'postgres', label: 'PostgreSQL' }, { value: 'mysql', label: 'MySQL / MariaDB' },
  { value: 'sqlite', label: 'SQLite' }, { value: 'mssql', label: 'SQL Server' },
];

export function quoteString(v: string, d: Dialect): string {
  let s = v.replace(/'/g, "''");
  if (d === 'mysql') s = s.replace(/\\/g, '\\\\'); // MySQL treats backslash as an escape by default
  return d === 'mssql' && /[^\x00-\x7f]/.test(v) ? `N'${s}'` : `'${s}'`;
}
