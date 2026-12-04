<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import Chart from '../../components/Chart.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInt, fmtPercent } from '../../lib/num';
  import { fmtMoney, currencySymbol } from '../../lib/money';
  import { breakEven, chartPoints, validate } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { fixed: '10000000', price: '50000', variable: '30000', target: '' });

  const cur = currencySymbol();
  const input = $derived({ fixed: parseNum(s.fixed), price: parseNum(s.price), variable: parseNum(s.variable), target: s.target.trim() ? parseNum(s.target) : 0 });
  const error = $derived(validate(input));
  const r = $derived(error ? null : breakEven(input));
  const pts = $derived(r ? chartPoints(input, Math.max(10, r.units * 2)) : null);
  const short = (n: number) => fmtMoney(n, { compact: true });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Fixed costs" bind:value={s.fixed} prefix={cur} min={0} hint="Rent, salaries, software: costs that don't change with sales (per month or per year)." />
    <NumberInput label="Price per unit" bind:value={s.price} prefix={cur} min={0} />
    <NumberInput label="Variable cost per unit" bind:value={s.variable} prefix={cur} min={0} hint="Materials, packaging, payment fees for one unit." />
    <NumberInput label="Target profit" bind:value={s.target} prefix={cur} min={0} allowEmpty placeholder="0" hint="Optional: the units needed to also earn this profit." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r && pts}
      <ResultCard label={input.target ? 'Units to reach the target profit' : 'Break-even units'} tone="primary" value={fmtInt(r.units)}
        sub="{fmt(r.exact, { max: 2 })} exactly, rounded up to whole units" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label={input.target ? 'Revenue needed' : 'Break-even revenue'} value={fmtMoney(r.revenue)} />
        <ResultCard size="sm" label="Contribution per unit" value={fmtMoney(r.cm)} sub="{fmtPercent(r.cmRatio, 2)} of the price" />
      </div>
      <Chart label="Revenue and total cost by units sold" yFormat={short} xLabels={pts.xs.map((x) => fmtInt(x))}
        series={[{ label: 'Revenue', values: pts.revenue }, { label: 'Total cost', values: pts.cost }]} />
      <p class="text-[13px] text-fg-3">Break-even units = (fixed costs + target profit) ÷ (price − variable cost), rounded up. Assumes one product, a constant price and constant variable cost.</p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
