<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { fmtMoney, currencySymbol, currencyDigits, roundTo } from '../../lib/money';
  import { freelanceRate, validate } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { income: '180000000', costs: '24000000', tax: '10', hours: '40', weeksOff: '6', nonBillable: '30', day: '8' });

  const cur = currencySymbol();
  const digits = currencyDigits();
  const money = (n: number) => fmtMoney(n);
  const input = $derived({
    income: parseNum(s.income), costs: parseNum(s.costs), tax: parseNum(s.tax) / 100, hoursPerWeek: parseNum(s.hours),
    weeksOff: parseNum(s.weeksOff), nonBillable: parseNum(s.nonBillable) / 100, hoursPerDay: parseNum(s.day),
  });
  const error = $derived(validate(input));
  const r = $derived(error ? null : freelanceRate(input));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Desired yearly income (take-home)" bind:value={s.income} prefix={cur} min={0} />
    <NumberInput label="Business costs per year" bind:value={s.costs} prefix={cur} min={0} hint="Software, equipment, insurance, workspace, pension…" />
    <NumberInput label="Income tax" bind:value={s.tax} suffix="%" min={0} max={99} hint="Average rate on your profit" />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Hours worked per week" bind:value={s.hours} min={0} max={168} />
      <NumberInput label="Weeks off per year" bind:value={s.weeksOff} min={0} max={51} hint="Holidays, sick days" />
      <NumberInput label="Non-billable time" bind:value={s.nonBillable} suffix="%" min={0} max={99} hint="Admin, sales, learning" />
      <NumberInput label="Hours in a billing day" bind:value={s.day} min={0} max={24} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Hourly rate" value={money(r.hourly)} tone="primary" copy={String(roundTo(r.hourly, digits))}
        sub="Over {fmt(r.billablePerYear, { max: 1 })} billable hours a year" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Day rate" value={money(r.daily)} sub="{fmt(input.hoursPerDay, { max: 2 })} hours" />
        <ResultCard size="sm" label="Revenue needed per year" value={money(r.revenue)} />
        <ResultCard size="sm" label="Billable hours per week" value={fmt(r.billablePerWeek, { max: 1 })} sub="Over {fmt(r.workingWeeks, { max: 1 })} working weeks" />
        <ResultCard size="sm" label="Tax set aside" value={money(r.taxAmount)} />
      </div>
      <div class="card p-4 text-sm grid gap-1.5">
        <p class="text-[13px] font-medium text-fg-2">How it adds up</p>
        <p class="tabular">Revenue = {money(input.income)} ÷ (1 − {fmt(input.tax * 100)}%) + {money(input.costs)} = <strong>{money(r.revenue)}</strong></p>
        <p class="tabular">Billable hours = {fmt(input.hoursPerWeek)} h × (1 − {fmt(input.nonBillable * 100)}%) × {fmt(r.workingWeeks)} weeks = <strong>{fmt(r.billablePerYear, { max: 1 })} h</strong></p>
        <p class="tabular">Hourly rate = revenue ÷ billable hours = <strong>{money(r.hourly)}</strong></p>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
