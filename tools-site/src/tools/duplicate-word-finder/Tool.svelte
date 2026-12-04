<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtPercent } from '../../lib/num';
  import { findDuplicates, type DupReq, type DupResult } from './logic';
  import { offload } from '../text-analyzer/offload.svelte';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    text: 'We really need to to finish the report. The report is really long, and the the deadline is really close.',
    skipCommon: true, min: '2',
  });
  const minN = $derived(parseNum(s.min));
  const job = offload<DupReq, DupResult>(
    () => ({ text: s.text, skipCommon: s.skipCommon, min: Number.isInteger(minN) && minN >= 2 ? minN : 2 }),
    findDuplicates,
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
  );
  const r = $derived(job.value);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Text" bind:value={s.text} rows={12} placeholder="Paste your draft" />
    <NumberInput label="Minimum repeats" bind:value={s.min} integer min={2} hint="For the overused words list" />
    <Toggle label="Skip common words" bind:checked={s.skipCommon} hint="the, and, of… and words under 3 letters" />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !r}
      <div class="card p-5 text-fg-2" role="status">Checking…</div>
    {:else}
      <ResultCard label="Doubled words" tone="primary" value={fmt(r.doubles.length)} copy={null}
        sub={r.doubles.length ? 'The same word twice in a row, like “the the”' : `No accidental doubles in ${fmt(r.words)} words`} />

      {#if r.doubles.length}
        <section class="card" aria-labelledby="doubles-h">
          <h2 id="doubles-h" class="text-sm font-semibold px-4 py-2.5 border-b border-line">Where they are</h2>
          <ul class="divide-y divide-line text-sm">
            {#each r.samples as d (d.start)}
              <li class="px-4 py-2 [overflow-wrap:anywhere]">
                <span class="text-fg-3">…{d.before}</span><mark class="bg-warn-soft text-fg font-semibold rounded px-0.5">{d.match}</mark><span class="text-fg-3">{d.after}…</span>
              </li>
            {/each}
          </ul>
          {#if r.doubles.length > r.samples.length}<p class="px-4 py-2 text-[13px] text-fg-3 border-t border-line">and {fmt(r.doubles.length - r.samples.length)} more</p>{/if}
        </section>

        <section class="card" aria-labelledby="fixed-h">
          <div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
            <h2 id="fixed-h" class="text-sm font-semibold">Text with doubles removed</h2>
            <CopyButton text={r.fixed} small />
          </div>
          <p class="px-4 py-3 text-sm whitespace-pre-wrap [overflow-wrap:anywhere] max-h-64 overflow-auto" tabindex="0" role="region" aria-label="Text with doubles removed">{r.fixed}</p>
        </section>
      {/if}

      {#if r.overused.length}
        <DataTable caption="Most repeated words" filename="repeated-words.csv" maxHeight="22rem"
          columns={[{ key: 'word', label: 'Word' }, { key: 'count', label: 'Times', align: 'right' }, { key: 'share', label: 'Share of words', align: 'right' }]}
          rows={r.overused.map((o) => ({ word: o.word, count: fmt(o.count), share: fmtPercent(o.share, 1) }))}
          csvRows={r.overused.map((o) => ({ word: o.word, count: o.count, share: o.share }))} />
      {:else}
        <div class="card p-5 text-fg-2 text-sm">No word repeats {fmt(Number.isInteger(minN) && minN >= 2 ? minN : 2)} times or more{s.skipCommon ? ' (common words skipped)' : ''}.</div>
      {/if}
      {#if job.busy}<p class="text-[13px] text-fg-3" aria-live="polite">Updating…</p>{/if}
    {/if}
  </div>
</div>
