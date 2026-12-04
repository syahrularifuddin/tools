<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { fmtMoney, currencySymbol } from '../../lib/money';
  import { metrics, solve, roasExtras, type Metric, type Solve, type Field } from './logic';

  // `metric` picks the ratio; presets (cpc, cpm, ctr, conversion-rate) pass their own.
  let { slug, metric = 'roas' }: { slug: string; metric?: Metric } = $props();
  const m = metrics[metric] ?? metrics.roas;
  const s = toolState(slug, { solve: 'r', ...m.defaults, margin: '' });

  const cur = currencySymbol();
  const show = (n: number, f: Field) =>
    f.kind === 'money' ? fmtMoney(n) : f.kind === 'ratio' ? `${fmt(n, { max: 2 })}×` : f.kind === 'percent' ? `${fmt(n, { max: 2 })}%` : fmt(n, { max: 2 });
  const which = $derived(s.solve as Solve);
  const out = $derived(solve(m, which, parseNum(s.a), parseNum(s.b), parseNum(s.r)));
  const error = $derived('error' in out ? out.error : null);
  const v = $derived('error' in out ? null : out);
  const solved = $derived(which === 'a' ? m.a : which === 'b' ? m.b : m.r);

  const margin = $derived(s.margin.trim() ? parseNum(s.margin) : NaN);
  const marginErr = $derived(s.margin.trim() && !(margin > 0 && margin <= 100) ? 'Enter a margin above 0 and up to 100%.' : '');
  const extras = $derived(metric === 'roas' && v && margin > 0 && margin <= 100 ? roasExtras(v.a, v.b, margin / 100) : null);
</script>

{#snippet input(key: 'a' | 'b' | 'r', f: Field)}
  <NumberInput label={f.label} bind:value={s[key]} min={0} max={f.kind === 'percent' ? 100 : undefined}
    prefix={f.kind === 'money' ? cur : ''} suffix={f.kind === 'percent' ? '%' : f.kind === 'ratio' ? '×' : ''} />
{/snippet}

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Work out" bind:value={s.solve} options={[{ value: 'r', label: m.solveFor[0] }, { value: 'a', label: m.solveFor[1] }, { value: 'b', label: m.solveFor[2] }]} />
    {#if which !== 'a'}{@render input('a', m.a)}{/if}
    {#if which !== 'b'}{@render input('b', m.b)}{/if}
    {#if which !== 'r'}{@render input('r', m.r)}{/if}
    {#if metric === 'roas'}
      <NumberInput label="Profit margin" bind:value={s.margin} suffix="%" allowEmpty placeholder="Optional" error={marginErr}
        hint="Your gross margin on what the ads sell: shows break-even ROAS and profit." />
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if v}
      <ResultCard label={solved.label} tone="primary" value={show(v[which], solved)} sub={m.formula} />
      {#if metric === 'roas' && which === 'r'}
        <div class="grid grid-cols-2 gap-3">
          <ResultCard size="sm" label="ROAS as a percentage" value="{fmt(v.r * 100, { max: 1 })}%" />
          <ResultCard size="sm" label="Revenue per {fmtMoney(1)} spent" value={fmtMoney(v.r, { digits: 2 })} />
        </div>
      {/if}
      {#if extras}
        <div class="grid grid-cols-2 gap-3">
          <ResultCard size="sm" label="Break-even ROAS" value={extras.breakEven === null ? 'n/a' : `${fmt(extras.breakEven, { max: 2 })}×`} sub="1 ÷ margin" />
          <ResultCard size="sm" label="Profit after ad spend" value={fmtMoney(extras.profit)} sub="Revenue × margin − spend" />
        </div>
      {/if}
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
