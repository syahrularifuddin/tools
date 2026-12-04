<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtPercent } from '../../lib/num';
  import { fmtMoney, currencySymbol } from '../../lib/money';
  import { cagr, validate } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, { start: '10000', end: '20000', years: '5' });

  const input = $derived({ start: parseNum(s.start), end: parseNum(s.end), years: parseNum(s.years) });
  const error = $derived(validate(input));
  const r = $derived(error ? null : cagr(input));
  const cur = currencySymbol();
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Starting value" bind:value={s.start} prefix={cur} />
    <NumberInput label="Ending value" bind:value={s.end} prefix={cur} />
    <NumberInput label="Years" bind:value={s.years} hint="Fractions are fine, e.g. 2.5" />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="CAGR" value={fmtPercent(r.cagr, 2)} tone="primary"
        sub="Per year, compounded, over {fmt(input.years, { max: 4 })} {input.years === 1 ? 'year' : 'years'}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Total growth" value={fmtPercent(r.totalGrowth, 2)} />
        <ResultCard size="sm" label="Growth multiple" value="{fmt(r.multiple, { max: 4 })}×" />
        <ResultCard size="sm" label="Absolute change" value={fmtMoney(r.change)} />
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
