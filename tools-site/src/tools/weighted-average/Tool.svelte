<script lang="ts">
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { iPlus, iTrash } from '../../lib/icons';
  import { weighted } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    rows: [{ v: '90', w: '30' }, { v: '80', w: '30' }, { v: '70', w: '40' }],
    pct: true,
  });

  const filled = $derived(s.rows.filter((r) => r.v.trim() || r.w.trim()));
  const r = $derived(weighted(filled.map((x) => ({ v: parseNum(x.v), w: parseNum(x.w) }))));
  const bad = (t: string) => t.trim() !== '' && !Number.isFinite(parseNum(t));
  const f = (n: number) => fmt(n, { max: 6 });

  function add() { s.rows.push({ v: '', w: '' }); }
  function remove(i: number) { s.rows.splice(i, 1); }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-3">
    <div class="grid grid-cols-[1fr_1fr_2.75rem] gap-2 text-[13px] font-medium text-fg-2" aria-hidden="true">
      <span>Value</span><span>Weight{s.pct ? ' (%)' : ''}</span><span></span>
    </div>
    {#each s.rows as row, i (i)}
      <div class="grid grid-cols-[1fr_1fr_2.75rem] gap-2 items-center">
        <input class="input tabular" type="text" inputmode="decimal" autocomplete="off" aria-label="Value {i + 1}" bind:value={row.v} aria-invalid={bad(row.v)} />
        <input class="input tabular" type="text" inputmode="decimal" autocomplete="off" aria-label="Weight {i + 1}" bind:value={row.w} aria-invalid={bad(row.w)} />
        <button type="button" class="btn btn-icon" aria-label="Remove row {i + 1}" title="Remove row" onclick={() => remove(i)} disabled={s.rows.length < 2}>
          <span class="text-[16px] flex">{@html iTrash}</span>
        </button>
      </div>
    {/each}
    <div class="flex flex-wrap items-center justify-between gap-2">
      <button type="button" class="btn btn-ghost btn-sm" onclick={add}><span class="text-[15px] flex">{@html iPlus}</span><span>Add row</span></button>
      <Toggle label="Weights are percentages" bind:checked={s.pct} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if 'mean' in r}
      <ResultCard label="Weighted average" value={f(r.mean)} tone="primary" copy={String(r.mean)}
        sub="Σ(value × weight) ÷ Σ weight = {f(r.sumVW)} ÷ {f(r.sumW)}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Sum of weights" value="{f(r.sumW)}{s.pct ? '%' : ''}"
          sub={s.pct && r.sumW !== 100 ? (r.sumW < 100 ? `${f(100 - r.sumW)}% not yet assigned` : `${f(r.sumW - 100)}% over 100`) : ''} />
        <ResultCard size="sm" label="Rows used" value={String(filled.length)} copy={null} />
      </div>
      <ul class="card divide-y divide-line text-sm" aria-label="Contribution of each row">
        {#each filled as row, i (i)}
          <li class="flex justify-between gap-3 px-4 py-2">
            <span class="text-fg-2">{row.v} × {row.w}{s.pct ? '%' : ''}</span>
            <span class="tabular font-medium">adds {f(r.shares[i])}</span>
          </li>
        {/each}
      </ul>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{r.error}</div>
    {/if}
  </div>
</div>
