<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { fmtMoney, currencySymbol, currencyDigits, roundTo } from '../../lib/money';
  import { convertAll, hoursIn, validateBasis, periods, type Period } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { from: 'monthly', amount: '10000000', hours: '8', days: '5', weeks: '52' });

  const cur = currencySymbol();
  const digits = currencyDigits();
  const labels: Record<Period, string> = { hourly: 'Hourly', daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly' };
  const from = $derived((periods.includes(s.from as Period) ? s.from : 'monthly') as Period);
  const basis = $derived({ hoursPerDay: parseNum(s.hours), daysPerWeek: parseNum(s.days), weeksPerYear: parseNum(s.weeks) });
  const basisError = $derived(validateBasis(basis));
  const amount = $derived(parseNum(s.amount));
  const amountOk = $derived(Number.isFinite(amount) && amount >= 0);
  const all = $derived(!basisError && amountOk ? convertAll(amount, from, basis) : null);
  const hours = $derived(basisError ? null : hoursIn(basis));

  // The field being typed in shows exactly what was typed; the others show the conversion.
  const shown = (p: Period) => (p === from ? s.amount : all ? fmt(roundTo(all[p], digits), { max: digits }) : '');
  const set = (p: Period, v: string) => { s.from = p; s.amount = v; };
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <p class="text-sm text-fg-2">Type into any field; the others follow.</p>
    {#each periods as p (p)}
      <NumberInput label={labels[p]} bind:value={() => shown(p), (v) => set(p, v)} prefix={cur} min={0} allowEmpty={p !== from} />
    {/each}
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <p class="text-sm font-semibold">Working time</p>
      <div class="grid gap-3 sm:grid-cols-3 sm:items-end">
        <NumberInput label="Hours per day" bind:value={s.hours} min={0} max={24} />
        <NumberInput label="Days per week" bind:value={s.days} min={0} max={7} />
        <NumberInput label="Paid weeks per year" bind:value={s.weeks} min={0} max={53} />
      </div>
      <p class="hint">Keep 52 weeks when holidays and leave are paid; subtract unpaid weeks off.</p>
    </div>
    {#if all && hours}
      <ResultCard label="Per year" value={fmtMoney(all.yearly)} tone="primary" copy={String(roundTo(all.yearly, digits))}
        sub="{fmtMoney(all.hourly)} an hour × {fmt(hours.yearly, { max: 2 })} paid hours a year" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Per month" value={fmtMoney(all.monthly)} sub="{fmt(hours.monthly, { max: 2 })} hours" />
        <ResultCard size="sm" label="Per hour" value={fmtMoney(all.hourly)} />
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{basisError ?? 'Enter an amount of zero or more.'}</div>
    {/if}
  </div>
</div>
