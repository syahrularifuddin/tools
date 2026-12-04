<script lang="ts">
  // Controls and results for one view of the studio. Loaded on demand.
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { fmt } from '../../lib/num';
  import CsvChart from './CsvChart.svelte';
  import {
    FILTER_OPS, key, columnTypes, isNumeric, profile, duplicateGroups, missingStats, validateCsv,
    type Table, type FinishResult, type Loaded,
  } from './logic';
  import { groupBy, histogram, lineSeries, scatter, numbers, type Agg, type ChartKind } from './chart';
  import type { StudioState } from './state';

  let { view, s, base, shaped, fin, loaded, header }: {
    view: string; s: StudioState; base: Table; shaped: Table; fin: FinishResult; loaded: Loaded | null; header: boolean;
  } = $props();

  const t = $derived(fin.table);
  const n = (x: number, word: string, plural = `${word}s`) => `${x.toLocaleString('en')} ${x === 1 ? word : plural}`;
  const f = (x: number) => fmt(x, { max: 4 });
  const cols = (h: string[]) => h.map((c) => ({ value: c, label: c }));
  const pick = (want: string, h: string[], fallback: string) => (h.includes(want) ? want : fallback);

  // ----- clean / duplicates / missing -----
  const dupKey = $derived(s.dedupeKey && shaped.headers.includes(s.dedupeKey) ? [s.dedupeKey] : []);
  const groups = $derived(['clean', 'duplicates'].includes(view) ? duplicateGroups(shaped, dupKey) : []);
  const dupCount = $derived(groups.reduce((a, g) => a + g.rows.length - 1, 0));
  const miss = $derived(['clean', 'missing'].includes(view) ? missingStats(shaped) : null);
  const changes = $derived([
    fin.emptyRows && `${n(fin.emptyRows, 'empty row')} removed`,
    fin.duplicates && `${n(fin.duplicates, 'duplicate')} removed`,
    fin.incomplete && `${n(fin.incomplete, 'row')} with blanks removed`,
    fin.droppedCols.length && `${n(fin.droppedCols.length, 'empty column')} removed`,
    fin.filtered && `${fin.filtered.toLocaleString('en')} filtered out`,
  ].filter(Boolean) as string[]);

  // ----- profile -----
  const prof = $derived(view === 'profile' ? profile(t) : []);
  const typeName: Record<string, string> = { empty: 'Empty', integer: 'Integer', number: 'Number', boolean: 'True/false', date: 'Date', datetime: 'Date & time', text: 'Text' };

  // ----- chart -----
  const types = $derived(view === 'chart' ? columnTypes(t) : []);
  const numCols = $derived(t.headers.filter((_, c) => isNumeric(types[c])));
  const autoX = $derived.by(() => {
    if (view !== 'chart') return '';
    for (let c = 0; c < t.headers.length; c++) {
      if (types[c] !== 'text') continue;
      const u = new Set(t.rows.map((r) => key(r[c]))).size;
      if (u > 1 && u < t.rows.length && u <= 30) return t.headers[c];
    }
    return t.headers.find((_, c) => types[c] === 'text') ?? t.headers[0] ?? '';
  });
  const kind = $derived(s.cKind as ChartKind);
  const cx = $derived(kind === 'scatter' ? pick(s.cX, numCols, numCols[0] ?? '') : pick(s.cX, t.headers, autoX));
  const cy = $derived(pick(s.cY, numCols, kind === 'scatter' ? (numCols[1] ?? numCols[0] ?? '') : (numCols[numCols.length - 1] ?? '')));
  const agg = $derived((s.cAgg as Agg) || 'sum');
  const chart = $derived.by(() => {
    if (view !== 'chart') return null;
    if (kind === 'scatter') return { points: scatter(t, cx, cy), labels: [], values: [] };
    if (kind === 'histogram') return { points: [], ...histogram(numbers(t, cy), Number(s.cBins) || 0) };
    if (kind === 'line') return { points: [], ...lineSeries(t, cx, cy) };
    return { points: [], ...groupBy(t, cx, agg === 'count' ? '' : cy, agg, kind === 'pie' ? 8 : 24) };
  });
  const yName = $derived(kind === 'histogram' ? 'count' : (kind === 'bar' || kind === 'pie') && agg === 'count' ? 'count of rows' : (kind === 'bar' || kind === 'pie') ? `${agg} of ${cy}` : cy);
  const needsNumber = $derived(!numCols.length && kind !== 'bar' && kind !== 'pie' || (!numCols.length && agg !== 'count'));

  // ----- validate -----
  const issues = $derived(view === 'validate' && loaded?.parsed ? validateCsv(loaded.parsed, header) : []);
</script>

{#if view === 'clean'}
  <div class="card p-5 grid gap-1">
    <Toggle label="Trim spaces around values" bind:checked={s.trim} />
    <Toggle label="Remove empty rows" bind:checked={s.dropEmptyRows} />
    <Toggle label="Remove duplicate rows" bind:checked={s.dedupe} hint={dupCount ? `${n(dupCount, 'duplicate')} found` : 'None found'} />
    <Toggle label="Remove empty columns" bind:checked={s.dropEmptyCols} />
    <Toggle label="Remove rows with blank cells" bind:checked={s.dropIncomplete} hint={miss?.rowsWithBlanks ? `${n(miss.rowsWithBlanks, 'row')} with blanks` : 'No blanks'} />
    <Toggle label="Fill blank cells" bind:checked={s.fillOn} />
    {#if s.fillOn}<TextField label="Fill with" bind:value={s.fill} />{/if}
  </div>
  <ResultCard label="Rows after cleaning" value={t.rows.length.toLocaleString('en')} tone="primary" copy={null}
    sub={changes.length ? changes.join(' · ') : `No changes to ${n(base.rows.length, 'row')}`} />

{:else if view === 'duplicates'}
  <div class="card p-5 grid gap-3">
    <Select label="Compare" bind:value={() => pick(s.dedupeKey, shaped.headers, ''), (v) => (s.dedupeKey = v)}
      options={[{ value: '', label: 'Whole rows' }, ...shaped.headers.map((c) => ({ value: c, label: `Column: ${c}` }))]} />
    <Toggle label="Trim spaces before comparing" bind:checked={s.trim} />
    <Toggle label="Remove duplicates (keep the first)" bind:checked={s.dedupe} />
  </div>
  <ResultCard label="Duplicate rows" value={dupCount.toLocaleString('en')} tone="primary" copy={null}
    sub={dupCount ? `${n(groups.length, 'group')} · ${n(t.rows.length, 'row')} ${s.dedupe ? 'left' : 'in total'}` : 'Every row is unique'} />
  {#if groups.length}
    <DataTable caption="Repeated rows (first {Math.min(groups.length, 200)})" maxHeight="20rem"
      columns={[{ key: 'rows', label: 'Rows' }, { key: 'count', label: 'Times', align: 'right' }, { key: 'value', label: 'Values' }]}
      rows={groups.slice(0, 200).map((g) => ({ rows: g.rows.slice(0, 8).join(', ') + (g.rows.length > 8 ? '…' : ''), count: g.rows.length, value: (dupKey.length ? [g.sample[shaped.headers.indexOf(dupKey[0])]] : g.sample).join(' | ').slice(0, 120) }))} />
  {/if}

{:else if view === 'missing' && miss}
  <div class="card p-5 grid gap-1">
    <Toggle label="Remove rows with blank cells" bind:checked={s.dropIncomplete} />
    <Toggle label="Fill blank cells" bind:checked={s.fillOn} />
    {#if s.fillOn}<TextField label="Fill with" bind:value={s.fill} />{/if}
  </div>
  <ResultCard label="Blank cells" value={miss.cells.toLocaleString('en')} tone="primary" copy={null}
    sub="{n(miss.rowsWithBlanks, 'row')} of {shaped.rows.length.toLocaleString('en')} {miss.rowsWithBlanks === 1 ? 'has' : 'have'} at least one blank" />
  <DataTable caption="Blanks per column" maxHeight="20rem"
    columns={[{ key: 'c', label: 'Column' }, { key: 'n', label: 'Blank', align: 'right' }, { key: 'p', label: 'Share', align: 'right' }]}
    rows={shaped.headers.map((h, c) => ({ c: h, n: miss.perColumn[c].toLocaleString('en'), p: shaped.rows.length ? `${fmt((miss.perColumn[c] / shaped.rows.length) * 100, { max: 1 })}%` : '0%' }))} />

{:else if view === 'split' || view === 'merge' || view === 'columns'}
  {#if view !== 'merge'}
    <div class="card p-5 grid gap-4">
      <h2 class="text-base font-semibold">Split a column</h2>
      <div class="grid gap-4 sm:grid-cols-2">
        <Select label="Column to split" bind:value={() => pick(s.splitCol, base.headers, ''), (v) => (s.splitCol = v)}
          options={[...(view === 'columns' || !base.headers.length ? [{ value: '', label: 'None' }] : []), ...cols(base.headers)]} />
        <TextField label="Split on" bind:value={s.splitSep} mono hint="Text between the parts, e.g. , or - or a space" />
      </div>
      <Toggle label="Keep the original column" bind:checked={s.splitKeep} />
      {#if s.splitCol && base.headers.includes(s.splitCol) && s.splitSep}
        {@const added = shaped.headers.filter((h) => h.startsWith(`${s.splitCol}_`) && !base.headers.includes(h))}
        <p class="text-sm text-fg-2" aria-live="polite">New columns: <strong class="text-fg">{added.join(', ') || 'none'}</strong></p>
      {:else if !s.splitSep}
        <p class="hint-error">Enter the text to split on.</p>
      {/if}
    </div>
  {/if}
  {#if view !== 'split'}
    <div class="card p-5 grid gap-4">
      <h2 class="text-base font-semibold">Merge columns</h2>
      <fieldset>
        <legend class="label">Columns to merge (in this order)</legend>
        <div class="flex flex-wrap gap-2 mt-1">
          {#each base.headers as h (h)}
            <label class="chip cursor-pointer has-[:checked]:bg-primary-soft has-[:checked]:text-primary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary">
              <input type="checkbox" class="sr-only" checked={s.mergeCols.includes(h)}
                onchange={(e) => (s.mergeCols = e.currentTarget.checked ? [...s.mergeCols, h] : s.mergeCols.filter((c) => c !== h))} />{h}
            </label>
          {/each}
        </div>
      </fieldset>
      <div class="grid gap-4 sm:grid-cols-2">
        <TextField label="Separator" bind:value={s.mergeSep} mono />
        <TextField label="New column name" bind:value={s.mergeName} placeholder={s.mergeCols.filter((c) => base.headers.includes(c)).join('_') || 'merged'} />
      </div>
      <Toggle label="Keep the original columns" bind:checked={s.mergeKeep} />
      {#if s.mergeCols.filter((c) => base.headers.includes(c)).length < 2}<p class="hint" role="status">Pick at least two columns.</p>{/if}
    </div>
  {/if}

{:else if view === 'sortfilter'}
  <div class="card p-5 grid gap-4">
    <div class="grid gap-4 sm:grid-cols-2">
      <Select label="Sort by" bind:value={() => pick(s.sCol, shaped.headers, ''), (v) => (s.sCol = v)} options={[{ value: '', label: 'Original order' }, ...cols(shaped.headers)]} />
      <Segmented label="Order" bind:value={s.sDir} options={[{ value: 'asc', label: 'Ascending' }, { value: 'desc', label: 'Descending' }]} />
    </div>
    <div class="grid gap-4 sm:grid-cols-3">
      <Select label="Filter column" bind:value={() => pick(s.fCol, shaped.headers, shaped.headers[0] ?? ''), (v) => (s.fCol = v)} options={cols(shaped.headers)} />
      <Select label="Condition" bind:value={s.fOp} options={FILTER_OPS} />
      {#if s.fOp !== 'empty' && s.fOp !== 'not-empty'}<TextField label="Filter value" bind:value={s.fVal} placeholder="Type to filter" />{/if}
    </div>
  </div>
  <ResultCard label="Matching rows" value={t.rows.length.toLocaleString('en')} tone="primary" copy={null}
    sub={fin.filtered ? `${fin.filtered.toLocaleString('en')} filtered out of ${shaped.rows.length.toLocaleString('en')}` : 'No filter applied'} />

{:else if view === 'profile'}
  <div class="grid grid-cols-2 gap-3">
    <ResultCard size="sm" label="Rows" value={t.rows.length.toLocaleString('en')} copy={null} />
    <ResultCard size="sm" label="Columns" value={t.headers.length.toLocaleString('en')} copy={null} />
    <ResultCard size="sm" label="Blank cells" value={prof.reduce((a, p) => a + p.missing, 0).toLocaleString('en')} copy={null} />
    <ResultCard size="sm" label="Numeric columns" value={String(prof.filter((p) => isNumeric(p.type)).length)} copy={null} />
  </div>
  <DataTable caption="Column profile" filename="column-profile.csv" maxHeight="32rem"
    columns={[{ key: 'name', label: 'Column' }, { key: 'type', label: 'Type' }, { key: 'filled', label: 'Filled', align: 'right' },
      { key: 'missing', label: 'Blank', align: 'right' }, { key: 'unique', label: 'Unique', align: 'right' }, { key: 'min', label: 'Min', align: 'right' },
      { key: 'max', label: 'Max', align: 'right' }, { key: 'mean', label: 'Mean', align: 'right' }, { key: 'sum', label: 'Sum', align: 'right' },
      { key: 'len', label: 'Length', align: 'right' }, { key: 'top', label: 'Most common' }]}
    rows={prof.map((p) => ({
      name: p.name, type: typeName[p.type], filled: p.filled.toLocaleString('en'), missing: p.missing.toLocaleString('en'),
      unique: `${p.unique.toLocaleString('en')}${p.uniqueCapped ? '+' : ''}`,
      min: p.min !== undefined ? (isNumeric(p.type) ? f(Number(p.min)) : p.min) : '—', max: p.max !== undefined ? (isNumeric(p.type) ? f(Number(p.max)) : p.max) : '—',
      mean: p.mean !== undefined ? f(p.mean) : '—', sum: p.sum !== undefined ? f(p.sum) : '—',
      len: p.filled ? (p.minLen === p.maxLen ? String(p.maxLen) : `${p.minLen}–${p.maxLen}`) : '—',
      top: p.top.length ? p.top.map((x) => `${x.value.length > 24 ? `${x.value.slice(0, 24)}…` : x.value} (${x.count})`).join(', ') : '—',
    }))}
    csvRows={prof.map((p) => ({ name: p.name, type: p.type, filled: p.filled, missing: p.missing, unique: p.unique, min: p.min ?? '', max: p.max ?? '', mean: p.mean ?? '', sum: p.sum ?? '', len: `${p.minLen}-${p.maxLen}`, top: p.top.map((x) => `${x.value} (${x.count})`).join('; ') }))} />

{:else if view === 'chart' && chart}
  <div class="card p-5 grid gap-4">
    <Segmented label="Chart type" bind:value={s.cKind} options={[{ value: 'bar', label: 'Bar' }, { value: 'line', label: 'Line' }, { value: 'histogram', label: 'Histogram' }, { value: 'scatter', label: 'Scatter' }, { value: 'pie', label: 'Pie' }]} />
    <div class="grid gap-4 sm:grid-cols-3">
      {#if kind !== 'histogram'}
        <Select label={kind === 'bar' || kind === 'pie' ? 'Group by' : 'X axis'} bind:value={() => cx, (v) => (s.cX = v)} options={cols(kind === 'scatter' ? numCols : t.headers)} />
      {/if}
      {#if (kind === 'bar' || kind === 'pie')}
        <Select label="Measure" bind:value={s.cAgg} options={[{ value: 'sum', label: 'Sum' }, { value: 'mean', label: 'Average' }, { value: 'count', label: 'Count rows' }]} />
      {/if}
      {#if !((kind === 'bar' || kind === 'pie') && agg === 'count')}
        <Select label={kind === 'histogram' ? 'Column' : 'Y axis'} bind:value={() => cy, (v) => (s.cY = v)} options={cols(numCols)} />
      {/if}
      {#if kind === 'histogram'}<NumberInput label="Bins" bind:value={s.cBins} min={1} max={100} integer allowEmpty placeholder="Auto" />{/if}
    </div>
  </div>
  <div class="card p-5 min-w-0">
    {#if needsNumber}
      <p class="text-fg-2" role="status">This chart needs a column of numbers.</p>
    {:else if !t.rows.length}
      <p class="text-fg-2" role="status">No rows to chart.</p>
    {:else}
      <CsvChart {kind} labels={chart.labels} values={chart.values} points={chart.points} xName={kind === 'histogram' ? cy : cx} {yName}
        label="{kind} chart of {yName} by {kind === 'histogram' ? cy : cx}" />
    {/if}
  </div>

{:else if view === 'validate'}
  {#if loaded?.kind === 'json'}
    <ResultCard label="Validation" value="Valid JSON" tone="primary" copy={null} sub="{n(t.rows.length, 'record')} · {n(t.headers.length, 'field')}" />
  {:else if loaded}
    <ResultCard label="Validation" value={issues.length ? n(issues.length, 'problem') + (issues.length >= 500 ? '+' : '') : 'No problems found'} tone="primary" copy={null}
      sub="{n(base.rows.length, 'row')} · {n(base.headers.length, 'column')} · delimiter {loaded.delimiter === '\t' ? 'tab' : loaded.delimiter}" />
    {#if issues.length}
      <section class="card p-5" aria-labelledby="iss-h">
        <h2 id="iss-h" class="text-sm font-semibold mb-2">Problems</h2>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
        <ol class="grid gap-1.5 text-sm max-h-96 overflow-auto" tabindex="0" aria-labelledby="iss-h">
          {#each issues as i, k (k)}
            <li><span class="font-medium tabular">Line {i.line}{i.col ? `, column ${i.col}` : ''}:</span> <span class="text-fg-2">{i.message}</span></li>
          {/each}
        </ol>
      </section>
    {/if}
  {/if}
{/if}
