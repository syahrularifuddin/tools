<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { copyText, toast } from '../../lib/clipboard';
  import { downloadText } from '../../lib/download';
  import { fmtBytes } from '../../lib/files';
  import { randInt } from '../../lib/random';
  import { iCopy, iDownload, iPlus, iTrash, iRefresh } from '../../lib/icons';
  import { DIALECTS, type Dialect } from '../csv-studio/sql';
  import { TYPES, generate, validate, render, defaultRange, hasRange, MAX_ROWS, type Field, type Format, type Locale } from './logic';

  // `format` set = preset page (mock-json, mock-csv) locked to one output.
  let { slug, format: fixed = '' }: { slug: string; format?: string } = $props();

  const f = (name: string, type: string, min = '', max = '', list = '') => ({ name, type, min, max, list });
  // svelte-ignore state_referenced_locally (props are fixed per page)
  const s = toolState(slug, {
    fields: [
      f('id', 'id'), f('name', 'fullName'), f('email', 'email'), f('phone', 'phone'), f('city', 'city'),
      f('joined', 'date', '2020-01-01', '2026-12-31'), f('orders', 'integer', '0', '50'), f('active', 'boolean'),
    ] as Record<string, unknown>[],
    rows: '10', seed: '42', locale: 'id', format: fixed || 'json', dialect: 'postgres', table: 'people',
  });
  const uid = $props.id();

  const fields = $derived(s.fields as unknown as Field[]);
  const count = $derived(Number(s.rows));
  const error = $derived(validate(fields, count));
  const format = $derived((fixed || s.format) as Format);
  const PREVIEW = 100;
  const opts = $derived({ dialect: s.dialect as Dialect, table: s.table.trim() || 'people' });
  const preview = $derived(error ? '' : render(fields, generate(fields, Math.min(count, PREVIEW), s.seed, s.locale as Locale), format, opts));
  const ext = $derived(format === 'ts' ? 'ts' : format);
  const groups = [...new Set(TYPES.map((t) => t.group))].map((g) => ({ label: g, options: TYPES.filter((t) => t.group === g) }));

  const full = () => (count > PREVIEW ? render(fields, generate(fields, count, s.seed, s.locale as Locale), format, opts) : preview);
  async function copy() { toast((await copyText(full())) ? 'Copied' : 'Copy failed'); }
  function save() {
    const mime = { json: 'application/json', csv: 'text/csv', sql: 'application/sql', ts: 'text/plain' }[format];
    downloadText(full(), `mock-data.${ext}`, mime);
  }
  function setType(i: number, type: string) {
    const [min, max] = defaultRange(type);
    s.fields[i] = { ...s.fields[i], type, min, max };
  }
  function add() {
    const used = new Set(fields.map((x) => x.name));
    let k = s.fields.length + 1;
    while (used.has(`field_${k}`)) k++;
    s.fields = [...s.fields, f(`field_${k}`, 'word')];
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    <fieldset class="grid gap-3 min-w-0">
      <legend class="text-base font-semibold mb-1">Fields</legend>
      {#each s.fields as fld, i (i)}
        {@const ff = fld as unknown as Field}
        <div class="grid gap-2 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end rounded-md border border-line p-3">
          <div class="min-w-0">
            <label class="label" for="{uid}-n{i}">Name<span class="sr-only"> of field {i + 1}</span></label>
            <input id="{uid}-n{i}" class="input font-mono text-sm" autocomplete="off" spellcheck="false" value={ff.name}
              oninput={(e) => (s.fields[i] = { ...s.fields[i], name: e.currentTarget.value })} />
          </div>
          <div class="min-w-0">
            <label class="label" for="{uid}-t{i}">Type<span class="sr-only"> of field {i + 1}</span></label>
            <select id="{uid}-t{i}" class="input" value={ff.type} onchange={(e) => setType(i, e.currentTarget.value)}>
              {#each groups as g (g.label)}
                <optgroup label={g.label}>{#each g.options as o (o.value)}<option value={o.value}>{o.label}</option>{/each}</optgroup>
              {/each}
            </select>
          </div>
          <button type="button" class="btn btn-ghost btn-icon" aria-label="Remove field {i + 1}" title="Remove field" onclick={() => (s.fields = s.fields.filter((_, k) => k !== i))}>
            <span class="text-[18px] flex">{@html iTrash}</span>
          </button>
          {#if hasRange(ff.type)}
            {@const isDate = ff.type === 'date' || ff.type === 'datetime'}
            <div class="min-w-0">
              <label class="label" for="{uid}-a{i}">{isDate ? 'From' : 'Minimum'}<span class="sr-only"> for field {i + 1}</span></label>
              <input id="{uid}-a{i}" class="input text-sm" type={isDate ? 'date' : 'text'} inputmode={isDate ? undefined : 'decimal'} value={ff.min}
                oninput={(e) => (s.fields[i] = { ...s.fields[i], min: e.currentTarget.value })} />
            </div>
            <div class="min-w-0">
              <label class="label" for="{uid}-b{i}">{isDate ? 'To' : 'Maximum'}<span class="sr-only"> for field {i + 1}</span></label>
              <input id="{uid}-b{i}" class="input text-sm" type={isDate ? 'date' : 'text'} inputmode={isDate ? undefined : 'decimal'} value={ff.max}
                oninput={(e) => (s.fields[i] = { ...s.fields[i], max: e.currentTarget.value })} />
            </div>
          {:else if ff.type === 'list'}
            <div class="min-w-0 col-span-2">
              <label class="label" for="{uid}-l{i}">Values<span class="sr-only"> for field {i + 1}</span></label>
              <input id="{uid}-l{i}" class="input text-sm" placeholder="small, medium, large" value={ff.list}
                oninput={(e) => (s.fields[i] = { ...s.fields[i], list: e.currentTarget.value })} />
            </div>
          {/if}
        </div>
      {/each}
      <button type="button" class="btn btn-secondary justify-self-start" onclick={add}><span class="text-[18px] flex">{@html iPlus}</span>Add field</button>
    </fieldset>

    <div class="grid gap-4 sm:grid-cols-2">
      <NumberInput label="Rows" bind:value={s.rows} min={1} max={MAX_ROWS} integer />
      <div class="flex items-end gap-2 min-w-0">
        <TextField label="Seed" bind:value={s.seed} mono class="min-w-0 flex-1" />
        <button type="button" class="btn btn-ghost btn-icon" aria-label="New seed" title="New seed" onclick={() => (s.seed = String(randInt(1, 999_999)))}>
          <span class="text-[18px] flex">{@html iRefresh}</span>
        </button>
      </div>
    </div>
    <Segmented label="Names and places" bind:value={s.locale} options={[{ value: 'id', label: 'Indonesian' }, { value: 'en', label: 'English' }, { value: 'mix', label: 'Mixed' }]} />
  </div>

  <section class="card p-5 grid gap-4 min-w-0" aria-labelledby="mock-out">
    <h2 id="mock-out" class="text-base font-semibold">Output</h2>
    {#if !fixed}
      <Segmented label="Format" bind:value={s.format} options={[{ value: 'json', label: 'JSON' }, { value: 'csv', label: 'CSV' }, { value: 'sql', label: 'SQL' }, { value: 'ts', label: 'TypeScript' }]} />
    {/if}
    {#if format === 'sql'}
      <div class="grid gap-4 sm:grid-cols-2">
        <Select label="SQL dialect" bind:value={s.dialect} options={DIALECTS} />
        <TextField label="Table name" bind:value={s.table} mono />
      </div>
    {/if}
    {#if error}
      <div class="rounded-md border border-line bg-subtle p-4 text-fg-2" role="status">{error}</div>
    {:else}
      <div class="flex flex-wrap items-center gap-2">
        <p class="text-[13px] text-fg-2 mr-auto" aria-live="polite">
          {count.toLocaleString('en')} {count === 1 ? 'row' : 'rows'} · {fields.length} fields{count > PREVIEW ? ` · preview shows ${PREVIEW}` : ` · ${fmtBytes(new Blob([preview]).size)}`}
        </p>
        <button type="button" class="btn btn-secondary btn-sm" onclick={copy}><span class="text-[15px] flex">{@html iCopy}</span>Copy all</button>
        <button type="button" class="btn btn-primary btn-sm" onclick={save}><span class="text-[15px] flex">{@html iDownload}</span>Download .{ext}</button>
      </div>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
      <pre class="rounded-md border border-line bg-subtle p-3 text-[13px] font-mono overflow-auto max-h-[36rem] whitespace-pre" tabindex="0" role="region" aria-label="Generated data">{preview}</pre>
    {/if}
  </section>
</div>
