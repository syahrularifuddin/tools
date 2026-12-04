<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtBytes, baseName } from '../../lib/files';
  import { iX } from '../../lib/icons';
  import VirtualTable from './VirtualTable.svelte';
  import Output from './Output.svelte';
  import Panel from './Panel.svelte';
  import { load, delimName, columnTypes, isNumeric, shape, finish, InputError, type Loaded, type Source, type FilterOp } from './logic';
  import { defaults } from './state';
  import { debounced } from '../json-studio/debounce.svelte';
  import type { LoadReq } from './worker';

  // Presets pick a `view` (one panel), fix the input `source`/`delimiter` and the output format `to`.
  let { slug, view = 'studio', source = 'auto', delimiter = '', to = '', outDelim = '', create = true }: {
    slug: string; view?: string; source?: string; delimiter?: string; to?: string; outDelim?: string; create?: boolean;
  } = $props();

  let file = $state<File | null>(null);
  // svelte-ignore state_referenced_locally (props are fixed per page)
  const s = toolState(slug, defaults({ view, source, delimiter: delimiter === 'tab' ? '\t' : delimiter, to, outDelim, create }), () => (file = null));
  const tabsId = $props.id();

  const kind = $derived(source === 'json' ? 'JSON' : delimiter === 'tab' ? 'TSV' : 'CSV');
  const fileLabel = $derived(view === 'studio' ? 'File' : `${kind} file`);
  const textLabel = $derived(view === 'studio' ? 'Data' : source === 'json' ? 'JSON' : `${kind} data`);

  let fromWorker = $state.raw<Loaded | null>(null); // raw: a deep proxy over 1M cells would crawl
  let workerError = $state('');
  let progress = $state<number | null>(null);
  const INLINE = 500_000;

  const opts = $derived({ source: source as Source, delimiter: s.delim, quote: s.quote, header: s.header });
  const inline = $derived.by((): { r: Loaded | null; error: string } => {
    if (file || s.text.length >= INLINE) return { r: null, error: '' };
    try { return { r: load(s.text, opts), error: '' }; } catch (e) { return { r: null, error: e instanceof InputError ? e.message : 'Could not read this data.' }; }
  });

  let worker: Worker | null = null;
  function stopWorker() { worker?.terminate(); worker = null; }
  $effect(() => {
    const req: LoadReq = { ...opts, file: file ?? undefined, text: file ? undefined : s.text };
    if (!file && s.text.length < INLINE) { untrack(stopWorker); fromWorker = null; workerError = ''; progress = null; return; }
    untrack(() => {
      stopWorker();
      workerError = '';
      progress = 0;
      const w = (worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
      w.onmessage = (e: MessageEvent<{ progress?: number; ok?: boolean; value?: Loaded; error?: string }>) => {
        if (e.data.progress !== undefined) { progress = e.data.progress; return; }
        progress = null;
        if (e.data.ok && e.data.value) { fromWorker = e.data.value; workerError = ''; } else { fromWorker = null; workerError = e.data.error ?? 'Could not read this file.'; }
        stopWorker();
      };
      w.onerror = () => { progress = null; fromWorker = null; workerError = 'Could not read this file.'; stopWorker(); };
      w.postMessage(req);
    });
  });
  onMount(() => stopWorker);

  const current = $derived(inline.r ?? fromWorker);
  const error = $derived(inline.error || workerError);
  const EMPTY = { headers: [] as string[], rows: [] as string[][] };
  const base = $derived(current?.table ?? EMPTY);
  const outName = $derived(file ? baseName(file.name) : 'data');

  // Column choices that depend on the data: pick sensible ones when a new table arrives.
  $effect(() => {
    const h = base.headers;
    untrack(() => {
      if (view === 'split' && !h.includes(s.splitCol)) s.splitCol = h.find((_, c) => base.rows.some((r) => r[c].includes(s.splitSep))) ?? h[0] ?? '';
      if (view === 'merge' && !s.mergeCols.some((c) => h.includes(c))) {
        const types = columnTypes(base, 200);
        const text = h.filter((_, c) => types[c] === 'text');
        s.mergeCols = (text.length >= 2 ? text : h).slice(0, 2);
      }
    });
  });

  // Typed values re-run finish (filter + sort over every row): wait for a typing pause.
  const fVal = debounced(() => s.fVal, 0, 250);
  const fill = debounced(() => s.fill, 0, 250);
  const mergeCols = $derived(s.mergeCols.filter((c) => base.headers.includes(c)));
  const shaped = $derived(shape(base, {
    trim: s.trim,
    split: s.splitCol && s.splitSep && base.headers.includes(s.splitCol) ? { col: s.splitCol, sep: s.splitSep, keep: s.splitKeep } : null,
    merge: mergeCols.length >= 2 ? { cols: mergeCols, sep: s.mergeSep, name: s.mergeName.trim() || mergeCols.join('_'), keep: s.mergeKeep } : null,
  }));
  const fin = $derived(finish(shaped, {
    fill: s.fillOn ? fill.value : null,
    dropEmptyRows: s.dropEmptyRows, dropIncomplete: s.dropIncomplete, dropEmptyCols: s.dropEmptyCols,
    dedupe: s.dedupe ? (s.dedupeKey && shaped.headers.includes(s.dedupeKey) ? [s.dedupeKey] : []) : null,
    filter: fVal.value !== '' || s.fOp === 'empty' || s.fOp === 'not-empty' ? { col: shaped.headers.includes(s.fCol) ? s.fCol : shaped.headers[0], op: s.fOp as FilterOp, value: fVal.value } : null,
    sort: s.sCol && shaped.headers.includes(s.sCol) ? { col: s.sCol, dir: s.sDir === 'desc' ? 'desc' : 'asc' } : null,
  }));
  const align = $derived(columnTypes(fin.table, 200).map((t) => (isNumeric(t) ? 'right' : 'left') as 'left' | 'right'));

  const panelView = $derived(view === 'studio' ? s.tab : view);
  const showOutput = $derived(!['profile', 'chart', 'validate'].includes(panelView) || view === 'studio');
  const detected = $derived(current?.kind === 'csv' ? delimName(current.delimiter) : '');
  const n = (x: number, word: string) => `${x.toLocaleString('en')} ${word}${x === 1 ? '' : 's'}`;
</script>

<div class="grid gap-6">
  <div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
    <div class="card p-5 grid gap-4 min-w-0">
      <FileDrop label={fileLabel} compact accept={source === 'json' ? '.json,application/json' : '.csv,.tsv,.txt,.tab,.json,text/csv,text/tab-separated-values,text/plain'}
        hint="Up to 200 MB; big files are read in the background." onfiles={(f) => (file = f[0])} />
      {#if file}
        <div class="flex items-center gap-3 rounded-md border border-line bg-subtle px-3 py-2 min-w-0">
          <div class="min-w-0 mr-auto">
            <p class="text-sm font-medium truncate">{file.name}</p>
            <p class="text-[13px] text-fg-2">{fmtBytes(file.size)}{current ? ` · ${n(current.table.rows.length, 'row')}` : ''}</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" onclick={() => (file = null)}><span class="text-[15px] flex">{@html iX}</span>Close file</button>
        </div>
      {:else}
        <TextField label={textLabel} bind:value={s.text} rows={8} mono
          hint={s.text.length >= INLINE ? 'Large text: parsed in the background.' : 'Paste data or open a file.'} />
      {/if}
      {#if progress !== null}
        <div class="grid gap-1" role="status">
          <p class="text-[13px] text-fg-2">Reading… {Math.round(progress * 100)}%</p>
          <progress class="w-full h-2 accent-primary" max="1" value={progress} aria-label="Reading progress"></progress>
        </div>
      {/if}
      {#if source !== 'json'}
        <div class="grid gap-4 sm:grid-cols-2">
          <Select label="Delimiter" bind:value={s.delim} hint={s.delim === 'auto' && detected ? `Detected: ${detected}` : ''} options={[
            { value: 'auto', label: 'Detect' }, { value: ',', label: 'Comma ,' }, { value: ';', label: 'Semicolon ;' }, { value: '\t', label: 'Tab' }, { value: '|', label: 'Pipe |' }]} />
          <Select label="Quote character" bind:value={s.quote} options={[{ value: 'auto', label: 'Detect' }, { value: '"', label: 'Double "' }, { value: "'", label: "Single '" }]} />
        </div>
        <Toggle label="First row is the header" bind:checked={s.header} />
      {/if}
      {#if error}<p class="hint-error" role="alert">{error}</p>{/if}
      {#if current?.kind === 'json' && current.path}<p class="hint">Rows taken from the <code>{current.path}</code> array.</p>{/if}
      {#if current?.parsed?.issues.length && panelView !== 'validate'}
        <p class="hint">{n(current.parsed.issues.length, 'problem')} while parsing, first on line {current.parsed.issues[0].line}: {current.parsed.issues[0].message}.</p>
      {/if}
    </div>

    <div class="grid gap-4 min-w-0">
      {#if view === 'convert'}
        <Output table={fin.table} {s} fixed={to} base={outName} />
      {:else}
        {#if view === 'studio'}
          <Tabs id={tabsId} label="Tools" bind:value={s.tab} options={[
            { value: 'clean', label: 'Clean' }, { value: 'columns', label: 'Columns' }, { value: 'sortfilter', label: 'Sort & filter' },
            { value: 'profile', label: 'Profile' }, { value: 'chart', label: 'Chart' }, { value: 'validate', label: 'Validate' }]} />
        {/if}
        <div role={view === 'studio' ? 'tabpanel' : undefined} id={view === 'studio' ? `${tabsId}-panel` : undefined}
          aria-labelledby={view === 'studio' ? `${tabsId}-${s.tab}` : undefined} class="grid gap-4 min-w-0">
          <Panel view={panelView} {s} {base} {shaped} {fin} loaded={current} header={s.header} />
        </div>
      {/if}
    </div>
  </div>

  {#if current}
    <VirtualTable headers={fin.table.headers} rows={fin.table.rows} {align}
      caption="{view === 'convert' ? 'Input' : 'Result'} · {n(fin.table.rows.length, 'row')} × {n(fin.table.headers.length, 'column')}" />
  {/if}
  {#if view !== 'convert' && showOutput}
    <Output table={fin.table} {s} fixed={to} base={outName} />
  {/if}
</div>
