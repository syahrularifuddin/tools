<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import Chart from '../../components/Chart.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtPercent } from '../../lib/num';
  import { fmtMoney, currencySymbol, currencyDigits } from '../../lib/money';
  import { project, validate, compoundRate, MAX_PERIODS } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { start: '50000000', growth: '8', unit: 'month', periods: '12' });

  const cur = currencySymbol();
  const digits = currencyDigits();
  const units: Record<string, { name: string; perYear: number }> = { month: { name: 'Month', perYear: 12 }, quarter: { name: 'Quarter', perYear: 4 }, year: { name: 'Year', perYear: 1 } };
  const u = $derived(units[s.unit] ?? units.month);
  const input = $derived({ start: parseNum(s.start), growth: parseNum(s.growth), periods: parseNum(s.periods), digits });
  const error = $derived(validate(input));
  const r = $derived(error ? null : project(input));
  const short = (n: number) => fmtMoney(n, { compact: true });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Period" bind:value={s.unit} options={[{ value: 'month', label: 'Monthly' }, { value: 'quarter', label: 'Quarterly' }, { value: 'year', label: 'Yearly' }]} />
    <NumberInput label="Revenue in the first period" bind:value={s.start} prefix={cur} min={0} />
    <NumberInput label="Growth per period" bind:value={s.growth} suffix="%" min={-100} max={1000} hint="Use a negative rate for decline." />
    <NumberInput label="Number of periods" bind:value={s.periods} integer min={1} max={MAX_PERIODS} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Revenue in {u.name.toLowerCase()} {r.rows.length}" tone="primary" value={fmtMoney(r.last)}
        sub="{fmt(r.multiple, { max: 2 })}× the first {u.name.toLowerCase()}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Total over {r.rows.length} periods" value={fmtMoney(r.total)} />
        <ResultCard size="sm" label="Growth per year" value={fmtPercent(compoundRate(input.growth / 100, u.perYear), 2)} sub={u.perYear > 1 ? 'Compounded' : 'As entered'} />
      </div>
      <Chart label="Projected revenue by period" yFormat={short} xLabels={r.rows.map((x) => String(x.n))}
        series={[{ label: 'Revenue', values: r.rows.map((x) => x.revenue) }]} />
      <DataTable caption="{u.name} by {u.name.toLowerCase()}" filename="revenue-projection.csv"
        columns={[{ key: 'n', label: u.name }, { key: 'revenue', label: 'Revenue', align: 'right' }, { key: 'change', label: 'Change', align: 'right' }, { key: 'cumulative', label: 'Cumulative', align: 'right' }]}
        rows={r.rows.map((x) => ({ n: x.n, revenue: fmtMoney(x.revenue), change: fmtMoney(x.change), cumulative: fmtMoney(x.cumulative) }))}
        csvRows={r.rows.map((x) => ({ n: x.n, revenue: x.revenue, change: x.change, cumulative: x.cumulative }))} />
      <p class="text-[13px] text-fg-3">Revenue in period n = first period × (1 + growth)^(n − 1), rounded to the currency's smallest unit; the total is the sum of the rounded periods. A steady rate is an assumption, not a forecast.</p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
