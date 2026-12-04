<script lang="ts">
  // Export the current table as CSV/TSV/other delimiter/JSON/SQL. The preview shows the first rows;
  // Copy and Download always write everything.
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import { copyText, toast } from '../../lib/clipboard';
  import { downloadText } from '../../lib/download';
  import { fmtBytes } from '../../lib/files';
  import { iCopy, iDownload } from '../../lib/icons';
  import { writeDelimited, writeJson, columnTypes, delimName, type Table } from './logic';
  import { toSql, DIALECTS, nameFromFile, type Dialect } from './sql';
  import type { StudioState } from './state';

  let { table, s, fixed = '', base }: { table: Table; s: StudioState; fixed?: string; base: string } = $props();

  const PREVIEW = 200;
  const fmtId = $derived(fixed || s.out);
  const delim = $derived(fmtId === 'tsv' ? '\t' : fmtId === 'delim' ? (s.outDelim === 'tab' ? '\t' : s.outDelim || ';') : ',');
  const types = $derived(fmtId === 'json' && s.jsonTypes ? columnTypes(table) : undefined);
  const sqlTable = $derived(s.table.trim() || nameFromFile(base));
  const label = $derived(({ csv: 'CSV', tsv: 'TSV', delim: `${delimName(delim)}-separated`, json: 'JSON', sql: 'SQL' } as Record<string, string>)[fmtId] ?? 'CSV');
  const ext = $derived(fmtId === 'json' ? 'json' : fmtId === 'sql' ? 'sql' : fmtId === 'tsv' ? 'tsv' : 'csv');

  function render(limit: number): string {
    const t = table.rows.length > limit ? { headers: table.headers, rows: table.rows.slice(0, limit) } : table;
    if (fmtId === 'json') return writeJson(t, { shape: s.jsonShape === 'arrays' ? 'arrays' : 'objects', types: s.jsonTypes, indent: Number(s.jsonIndent) || 0 }, types);
    if (fmtId === 'sql') return toSql(table, { dialect: s.dialect as Dialect, table: sqlTable, create: s.create, batch: Number(s.batch) || 100, nulls: s.nulls, drop: false }, limit);
    return writeDelimited(t, { delimiter: delim, quoteAll: s.quoteAll, eol: s.crlf ? '\r\n' : '\n', header: s.outHeader });
  }

  const truncated = $derived(table.rows.length > PREVIEW);
  const preview = $derived(render(PREVIEW));
  const lines = $derived(preview.split('\n').length - (preview.endsWith('\n') ? 1 : 0));
  const all = () => (truncated ? render(Infinity) : preview);
  const mime = $derived(fmtId === 'json' ? 'application/json' : fmtId === 'sql' ? 'application/sql' : fmtId === 'tsv' ? 'text/tab-separated-values' : 'text/csv');

  async function copy() { toast((await copyText(all())) ? 'Copied' : 'Copy failed'); }
  function save() { downloadText((s.bom && ext !== 'json' && ext !== 'sql' ? '﻿' : '') + all(), `${base}.${ext}`, mime); }
</script>

<section class="card p-5 grid gap-4 min-w-0" aria-labelledby="out-h">
  <h2 id="out-h" class="text-base font-semibold">Output</h2>
  <div class="grid gap-4 sm:grid-cols-2">
    {#if !fixed}
      <Select label="Output format" bind:value={s.out} options={[
        { value: 'csv', label: 'CSV (comma)' }, { value: 'tsv', label: 'TSV (tab)' }, { value: 'delim', label: 'Other delimiter' },
        { value: 'json', label: 'JSON' }, { value: 'sql', label: 'SQL' }]} />
    {/if}
    {#if fmtId === 'delim'}
      <Select label="Output delimiter" bind:value={s.outDelim} options={[
        { value: ';', label: 'Semicolon ;' }, { value: ',', label: 'Comma ,' }, { value: 'tab', label: 'Tab' }, { value: '|', label: 'Pipe |' }]} />
    {/if}
    {#if fmtId === 'json'}
      <Select label="JSON shape" bind:value={s.jsonShape} options={[{ value: 'objects', label: 'Array of objects' }, { value: 'arrays', label: 'Array of arrays' }]} />
      <Segmented label="Indent" bind:value={s.jsonIndent} options={[{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: '0', label: 'Minified' }]} />
    {:else if fmtId === 'sql'}
      <Select label="SQL dialect" bind:value={s.dialect} options={DIALECTS} />
      <TextField label="Table name" bind:value={s.table} placeholder={nameFromFile(base)} mono />
      <NumberInput label="Rows per INSERT" bind:value={s.batch} min={1} max={10000} integer />
    {/if}
  </div>
  <div class="flex flex-wrap gap-x-6">
    {#if fmtId === 'json'}
      <Toggle label="Numbers and true/false as JSON types" bind:checked={s.jsonTypes} />
    {:else if fmtId === 'sql'}
      <Toggle label="CREATE TABLE" bind:checked={s.create} />
      <Toggle label="Blank cells as NULL" bind:checked={s.nulls} />
    {:else}
      <Toggle label="Header row" bind:checked={s.outHeader} />
      <Toggle label="Quote every field" bind:checked={s.quoteAll} />
      <Toggle label="Windows line endings (CRLF)" bind:checked={s.crlf} />
      <Toggle label="BOM for Excel" bind:checked={s.bom} />
    {/if}
  </div>

  <div class="flex flex-wrap items-center gap-2">
    <p class="text-[13px] text-fg-2 mr-auto" aria-live="polite">
      {label} · {truncated ? `preview of the first ${PREVIEW} of ${table.rows.length.toLocaleString('en')} rows` : `${lines} line${lines === 1 ? '' : 's'} · ${fmtBytes(new Blob([preview]).size)}`}
    </p>
    <button type="button" class="btn btn-secondary btn-sm" onclick={copy} disabled={!table.headers.length}><span class="text-[15px] flex">{@html iCopy}</span>Copy all</button>
    <button type="button" class="btn btn-primary btn-sm" onclick={save} disabled={!table.headers.length}><span class="text-[15px] flex">{@html iDownload}</span>Download {base}.{ext}</button>
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
  <pre class="rounded-md border border-line bg-subtle p-3 text-[13px] font-mono overflow-auto max-h-96 whitespace-pre" tabindex="0" role="region" aria-label="Output preview">{preview}{truncated ? '…' : ''}</pre>
</section>
