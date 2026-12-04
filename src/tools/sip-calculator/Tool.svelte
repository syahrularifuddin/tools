<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import Chart from '../../components/Chart.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { fmtMoney, currencySymbol, roundTo, currencyDigits } from '../../lib/money';
  import { sip, validate, MAX_YEARS } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, { monthly: '5000', rate: '12', years: '10', stepUp: '0' });
  let view = $state('chart');

  const input = $derived({
    monthly: parseNum(s.monthly), rate: parseNum(s.rate) / 100, years: parseNum(s.years), stepUp: parseNum(s.stepUp) / 100,
  });
  const error = $derived(validate(input));
  const r = $derived(error ? null : sip(input));
  const cur = currencySymbol();
  const money = (n: number) => fmtMoney(n);
  const short = (n: number) => fmtMoney(n, { compact: true });
  const digits = currencyDigits();
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Monthly investment" bind:value={s.monthly} prefix={cur} min={0} />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Expected annual return" bind:value={s.rate} suffix="%" />
      <NumberInput label="Years" bind:value={s.years} min={0.0833} max={MAX_YEARS} />
    </div>
    <NumberInput label="Annual step-up" bind:value={s.stepUp} suffix="%" min={0} max={100}
      hint="Raise the monthly amount by this much each year; 0 for a flat SIP" />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Estimated value" value={money(r.value)} tone="primary" copy={String(roundTo(r.value, digits))}
        sub="After {fmt(input.years, { max: 2 })} {input.years === 1 ? 'year' : 'years'} of monthly investing" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Amount invested" value={money(r.invested)} />
        <ResultCard size="sm" label="Estimated returns" value={money(r.returns)} />
      </div>
      <p class="hint">Monthly compounding at r/12, each instalment invested at the start of the month (the usual Indian SIP convention). Returns are not guaranteed.</p>
      <div>
        <Tabs id="tabs" label="Breakdown" bind:value={view} options={[{ value: 'chart', label: 'Growth chart' }, { value: 'table', label: 'Year by year' }]} />
        <div class="pt-4" role="tabpanel" id="tabs-panel" aria-labelledby="tabs-{view}">
          {#if view === 'chart'}
            <Chart label="SIP growth: amount invested and returns by year" stacked yFormat={short}
              xLabels={['0', ...r.rows.map((x) => String(x.year))]}
              series={[
                { label: 'Invested', values: [0, ...r.rows.map((x) => x.totalInvested)] },
                { label: 'Returns', values: [0, ...r.rows.map((x) => Math.max(0, x.value - x.totalInvested))] },
              ]} />
          {:else}
            <DataTable caption="Year-by-year value" filename="sip.csv"
              columns={[{ key: 'year', label: 'Year' }, { key: 'monthly', label: 'Monthly', align: 'right' }, { key: 'invested', label: 'Total invested', align: 'right' }, { key: 'value', label: 'Value', align: 'right' }]}
              rows={r.rows.map((x) => ({ year: x.year, monthly: money(x.monthly), invested: money(x.totalInvested), value: money(x.value) }))}
              csvRows={r.rows.map((x) => ({ year: x.year, monthly: roundTo(x.monthly, 2), invested: roundTo(x.totalInvested, 2), value: roundTo(x.value, 2) }))} />
          {/if}
        </div>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
