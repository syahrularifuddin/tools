<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import Chart from '../../components/Chart.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtPercent } from '../../lib/num';
  import { fmtMoney, currencySymbol, roundTo, currencyDigits } from '../../lib/money';
  import { compound, validate, type Compounding, type ContribFreq } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, {
    principal: '10000', rate: '5', years: '10', compounding: 'monthly',
    contribution: '100', contribFreq: 'monthly', timing: 'end',
  });
  let view = $state('chart');

  const input = $derived({
    principal: parseNum(s.principal), rate: parseNum(s.rate) / 100, years: parseNum(s.years),
    compounding: s.compounding as Compounding, contribution: parseNum(s.contribution),
    contribFreq: s.contribFreq as ContribFreq, atStart: s.timing === 'start',
  });
  const error = $derived(validate(input));
  const r = $derived(error ? null : compound(input));
  const cur = currencySymbol();
  const money = (n: number) => fmtMoney(n);
  const short = (n: number) => fmtMoney(n, { compact: true });
  const digits = currencyDigits();
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Initial deposit" bind:value={s.principal} prefix={cur} min={0} />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Annual interest rate" bind:value={s.rate} suffix="%" />
      <NumberInput label="Years" bind:value={s.years} min={0.0833} max={100} />
    </div>
    <Select label="Compounding" bind:value={s.compounding} options={[
      { value: 'yearly', label: 'Yearly' }, { value: 'semiannual', label: 'Every 6 months' }, { value: 'quarterly', label: 'Quarterly' },
      { value: 'monthly', label: 'Monthly' }, { value: 'daily', label: 'Daily (365)' }, { value: 'continuous', label: 'Continuously' },
    ]} />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Contribution" bind:value={s.contribution} prefix={cur} min={0} />
      <Select label="Every" bind:value={s.contribFreq} options={[
        { value: 'monthly', label: 'Month' }, { value: 'quarterly', label: 'Quarter' }, { value: 'yearly', label: 'Year' },
      ]} />
    </div>
    <Segmented label="Contributions are added at the" bind:value={s.timing} options={[{ value: 'end', label: 'End of period' }, { value: 'start', label: 'Start of period' }]} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Final balance" value={money(r.balance)} tone="primary" copy={String(roundTo(r.balance, digits))}
        sub="After {s.years} years · effective annual rate {fmtPercent(r.effectiveRate, 3)}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Total deposits" value={money(r.totalDeposits)} />
        <ResultCard size="sm" label="Total interest" value={money(r.totalInterest)} />
      </div>
      <div>
        <Tabs id="tabs" label="Breakdown" bind:value={view} options={[{ value: 'chart', label: 'Growth chart' }, { value: 'table', label: 'Year by year' }]} />
        <div class="pt-4" role="tabpanel" id="tabs-panel" aria-labelledby="tabs-{view}">
          {#if view === 'chart'}
            <Chart label="Balance growth: deposits and interest by year" stacked yFormat={short}
              xLabels={['0', ...r.rows.map((x) => String(x.year))]}
              series={[
                { label: 'Deposits', values: [input.principal, ...r.rows.map((x) => x.totalDeposits)] },
                { label: 'Interest', values: [0, ...r.rows.map((x) => Math.max(0, x.totalInterest))] },
              ]} />
          {:else}
            <DataTable caption="Year-by-year balance" filename="compound-interest.csv"
              columns={[{ key: 'year', label: 'Year' }, { key: 'deposits', label: 'Deposits', align: 'right' }, { key: 'interest', label: 'Interest', align: 'right' }, { key: 'balance', label: 'Balance', align: 'right' }]}
              rows={r.rows.map((x) => ({ year: x.year, deposits: money(x.deposits), interest: money(x.interest), balance: money(x.balance) }))}
              csvRows={r.rows.map((x) => ({ year: x.year, deposits: roundTo(x.deposits, 2), interest: roundTo(x.interest, 2), balance: roundTo(x.balance, 2) }))} />
          {/if}
        </div>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
