<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { change, original } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { mode: 'change', old: '50', new: '65', final: '115', pct: '15' });

  const f = (n: number) => fmt(n, { max: 10 });
  const sign = (n: number) => (n > 0 ? '+' : '');
  const c = $derived(change(parseNum(s.old), parseNum(s.new)));
  const pct = $derived(parseNum(s.pct));
  const o = $derived(original(parseNum(s.final), pct));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Find" bind:value={s.mode} options={[{ value: 'change', label: 'Change from old to new' }, { value: 'reverse', label: 'Original value' }]} />
    {#if s.mode === 'change'}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Old value" bind:value={s.old} />
        <NumberInput label="New value" bind:value={s.new} />
      </div>
    {:else}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Final value" bind:value={s.final} />
        <NumberInput label="Change" bind:value={s.pct} suffix="%" hint="Negative for a decrease" />
      </div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if s.mode === 'change'}
      {#if 'pct' in c}
        <ResultCard label={c.pct > 0 ? 'Increase' : c.pct < 0 ? 'Decrease' : 'No change'} value="{sign(c.pct)}{f(c.pct)}%" tone="primary"
          copy={String(c.pct)} sub="From {f(parseNum(s.old))} to {f(parseNum(s.new))}" />
        <div class="grid grid-cols-2 gap-3">
          <ResultCard size="sm" label="Absolute change" value="{sign(c.diff)}{f(c.diff)}" copy={String(c.diff)} />
          <ResultCard size="sm" label="New as % of old" value="{f(parseNum(s.new) / parseNum(s.old) * 100)}%" copy={null} />
        </div>
        <div class="card p-5 font-mono text-sm break-words">({f(parseNum(s.new))} − {f(parseNum(s.old))}) ÷ |{f(parseNum(s.old))}| × 100 = {f(c.pct)}%</div>
      {:else}
        <div class="card p-5 text-fg-2" role="status">{c.error}</div>
      {/if}
    {:else if 'value' in o}
      <ResultCard label="Original value" value={f(o.value)} tone="primary" copy={String(o.value)}
        sub="{f(o.value)} {pct >= 0 ? '+' : '−'} {f(Math.abs(pct))}% = {f(parseNum(s.final))}" />
      <div class="card p-5 font-mono text-sm break-words">{f(parseNum(s.final))} ÷ (1 {pct >= 0 ? '+' : '−'} {f(Math.abs(pct))} ÷ 100) = {f(o.value)}</div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{o.error}</div>
    {/if}
  </div>
</div>
