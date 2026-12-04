<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Select from '../../components/Select.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { splitValues, inClause, type InOpts } from './logic';
  import { DIALECTS, type Dialect } from '../csv-studio/dialect';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    values: 'INV-0042\nINV-0043\nINV-0044\nINV-0043\nINV-0050', column: 'invoice_no', quote: 'auto',
    dedupe: true, not: false, chunk: '', multiline: false, dialect: 'postgres',
  });

  const raw = $derived(splitValues(s.values));
  const chunk = $derived(s.chunk.trim() === '' ? 0 : Number(s.chunk));
  const chunkError = $derived(chunk !== 0 && (!Number.isInteger(chunk) || chunk < 1) ? 'Enter a whole number of 1 or more' : '');
  const r = $derived(raw.length ? inClause(raw, { column: s.column, quote: s.quote as InOpts['quote'], dedupe: s.dedupe, not: s.not, chunk: chunkError ? 0 : chunk, multiline: s.multiline, dialect: s.dialect as Dialect }) : null);
  const full = $derived(r && s.column.trim() ? `WHERE ${r.sql}` : r?.sql ?? '');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    <TextField label="Values" bind:value={s.values} rows={8} mono hint="One per line, or one line separated by commas." />
    <TextField label="Column name" bind:value={s.column} mono placeholder="optional" />
    <Select label="Database" bind:value={s.dialect} options={DIALECTS} />
    <Segmented label="Quote values" bind:value={s.quote} options={[{ value: 'auto', label: 'Auto' }, { value: 'always', label: 'Always' }, { value: 'never', label: 'Never' }]} />
    <div class="flex flex-wrap gap-x-6">
      <Toggle label="Remove duplicates" bind:checked={s.dedupe} />
      <Toggle label="NOT IN" bind:checked={s.not} />
      <Toggle label="One value per line" bind:checked={s.multiline} />
    </div>
    <NumberInput label="Max values per list" bind:value={s.chunk} allowEmpty integer min={1} placeholder="No limit"
      hint={s.column.trim() ? 'Oracle allows 1,000; longer lists are joined with OR.' : 'Needs a column name.'} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <section class="rounded-lg border border-primary/20 bg-tint p-4 sm:p-5 min-w-0" aria-labelledby="in-h">
        <div class="flex items-center justify-between gap-3 mb-2">
          <h2 id="in-h" class="text-[13px] font-medium text-fg-2">SQL</h2>
          <CopyButton text={full} small label="Copy" />
        </div>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
        <pre class="font-mono text-sm whitespace-pre-wrap break-all max-h-96 overflow-auto" tabindex="0" role="region" aria-label="SQL" aria-live="polite">{full}</pre>
      </section>
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Values" value={r.count.toLocaleString('en')} copy={null} />
        <ResultCard size="sm" label="Duplicates removed" value={r.removed.toLocaleString('en')} copy={null} />
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">Enter some values.</div>
    {/if}
  </div>
</div>
