<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { fmtMoney, currencySymbol, roundTo, currencyDigits } from '../../lib/money';
  import { simpleInterest, validate, type DayBasis, type TimeUnit } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, { principal: '10000', rate: '5', time: '3', unit: 'years', basis: '365' });

  const input = $derived({
    principal: parseNum(s.principal), rate: parseNum(s.rate) / 100, time: parseNum(s.time),
    unit: s.unit as TimeUnit, dayBasis: (s.basis === '360' ? 360 : 365) as DayBasis,
  });
  const error = $derived(validate(input));
  const r = $derived(error ? null : simpleInterest(input));
  const cur = currencySymbol();
  const digits = currencyDigits();
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Principal" bind:value={s.principal} prefix={cur} min={0} />
    <NumberInput label="Annual interest rate" bind:value={s.rate} suffix="%" min={0} />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Term" bind:value={s.time} min={0} />
      <Select label="Unit" bind:value={s.unit} options={[
        { value: 'years', label: 'Years' }, { value: 'months', label: 'Months' }, { value: 'days', label: 'Days' },
      ]} />
    </div>
    {#if s.unit === 'days'}
      <Segmented label="Day count" bind:value={s.basis} options={[
        { value: '365', label: 'Actual/365' }, { value: '360', label: 'Actual/360 (banker’s)' },
      ]} />
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Total amount" value={fmtMoney(r.total)} tone="primary" copy={String(roundTo(r.total, digits))}
        sub="Principal plus interest after {fmt(r.years, { max: 4 })} {r.years === 1 ? 'year' : 'years'}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Interest" value={fmtMoney(r.interest)} />
        <ResultCard size="sm" label="Interest per year" value={fmtMoney(r.perYear)} />
      </div>
      <p class="hint">
        No compounding: interest is earned on the principal only.
        {#if s.unit === 'days'}Days are divided by {s.basis} to get years.{/if}
      </p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
