<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { findPhrases, validate, LIMIT, type PhraseReq, type PhraseResult } from './logic';
  import { offload } from '../text-analyzer/offload.svelte';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    text: 'Our new app saves you time. With our new app you plan your week in minutes, and our new app works offline. Plan your week, then relax.',
    minN: '2', maxN: '4', minCount: '2', skipSub: true, skipCommon: true,
  });
  const req = $derived<PhraseReq>({
    text: s.text, minN: parseNum(s.minN), maxN: parseNum(s.maxN), minCount: parseNum(s.minCount),
    skipSub: s.skipSub, skipCommon: s.skipCommon,
  });
  const error = $derived(validate(req));
  const job = offload<PhraseReq, PhraseResult>(
    () => ({ ...req }),
    findPhrases,
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
  );
  const r = $derived(job.value);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Text" bind:value={s.text} rows={12} placeholder="Paste your text" />
    <div class="grid grid-cols-2 gap-4">
      <NumberInput label="Shortest phrase" bind:value={s.minN} integer min={2} max={6} suffix="words" />
      <NumberInput label="Longest phrase" bind:value={s.maxN} integer min={2} max={6} suffix="words" />
    </div>
    <NumberInput label="Minimum count" bind:value={s.minCount} integer min={2} suffix="times" />
    <div class="grid">
      <Toggle label="Hide phrases inside longer ones" bind:checked={s.skipSub} hint="When they never appear on their own" />
      <Toggle label="Skip phrases of only common words" bind:checked={s.skipCommon} hint="Like “of the” or “and it”" />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if !r}
      <div class="card p-5 text-fg-2" role="status">Searching…</div>
    {:else}
      <ResultCard label="Repeated phrases" tone="primary" value={fmt(r.total)} copy={null}
        sub={r.total ? `Found in ${fmt(r.words)} words${r.total > LIMIT ? `; showing the top ${LIMIT}` : ''}` : `No phrase repeats in ${fmt(r.words)} words`} />
      {#if r.phrases.length}
        <DataTable caption="Phrases by count" filename="repeated-phrases.csv"
          columns={[{ key: 'phrase', label: 'Phrase' }, { key: 'n', label: 'Words', align: 'right' }, { key: 'count', label: 'Times', align: 'right' }]}
          rows={r.phrases.map((p) => ({ phrase: p.phrase, n: fmt(p.n), count: fmt(p.count) }))}
          csvRows={r.phrases.map((p) => ({ phrase: p.phrase, n: p.n, count: p.count }))} />
      {/if}
      {#if job.busy}<p class="text-[13px] text-fg-3" aria-live="polite">Updating…</p>{/if}
    {/if}
  </div>
</div>
