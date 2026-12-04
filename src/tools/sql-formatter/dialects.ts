// Dialects offered by the sql-formatter library (kept separate so the page can list them without loading it).
export const dialects: { value: string; label: string }[] = [
  { value: 'sql', label: 'Standard SQL' }, { value: 'postgresql', label: 'PostgreSQL' }, { value: 'mysql', label: 'MySQL' },
  { value: 'mariadb', label: 'MariaDB' }, { value: 'sqlite', label: 'SQLite' }, { value: 'transactsql', label: 'SQL Server (T-SQL)' },
  { value: 'plsql', label: 'Oracle PL/SQL' }, { value: 'bigquery', label: 'BigQuery' }, { value: 'snowflake', label: 'Snowflake' },
  { value: 'redshift', label: 'Amazon Redshift' }, { value: 'spark', label: 'Spark SQL' }, { value: 'duckdb', label: 'DuckDB' },
  { value: 'clickhouse', label: 'ClickHouse' }, { value: 'trino', label: 'Trino / Presto' }, { value: 'db2', label: 'IBM Db2' },
  { value: 'hive', label: 'Hive' },
];
