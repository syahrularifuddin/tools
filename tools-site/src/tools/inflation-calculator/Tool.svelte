<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtPercent } from '../../lib/num';
  import { fmtMoney, currencySymbol, roundTo, currencyDigits } from '../../lib/money';
  import { inflate, realReturn, validate, MAX_YEARS, type Mode } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, { mode: 'future', amount: '100000', inflation: '3', years: '10', nominal: '' });

  const input = $derived({ mode: s.mode as Mode, amount: parseNum(s.amount), inflation: parseNum(s.inflation) / 100, years: parseNum(s.years) });
  const error = $derived(validate(input));
  const r = $derived(error ? null : inflate(input));
  const nominal = $derived(s.nominal.trim() === '' ? null : parseNum(s.nominal) / 100);
  const real = $derived(r && nominal !== null && Number.isFinite(nominal) && nominal > -1 ? realReturn(nominal, input.inflation) : null);
  const future = $derived(s.mode === 'future');
  const yrs = $derived(`${fmt(input.years, { max: 2 })} ${input.years === 1 ? 'year' : 'years'}`);
  const cur = currencySymbol();
  const digits = currencyDigits();
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Calculate" bind:value={s.mode} options={[
      { value: 'future', label: 'Future cost' }, { value: 'present', label: 'Value today' },
    ]} />
    {#if future}
      <NumberInput label="Cost today" bind:value={s.amount} prefix={cur} min={0} />
    {:else}
      <NumberInput label="Future amount" bind:value={s.amount} prefix={cur} min={0} />
    {/if}
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Inflation rate" bind:value={s.inflation} suffix="%" />
      <NumberInput label="Years" bind:value={s.years} min={0} max={MAX_YEARS} />
    </div>
    <NumberInput label="Nominal return" bind:value={s.nominal} suffix="%" allowEmpty
      hint="Optional: your investment's yearly return, to see the real return after inflation" />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label={future ? `Cost in ${yrs}` : "Worth in today's money"} value={fmtMoney(r.value)} tone="primary"
        copy={String(roundTo(r.value, digits))}
        sub={future ? `Same purchase, after ${fmtPercent(input.inflation, 2)} a year` : `${fmtMoney(input.amount)} received in ${yrs}`} />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Prices rise in total" value={fmtPercent(r.cumulative, 2)} />
        <ResultCard size="sm" label="Purchasing power lost" value={fmtPercent(r.powerLost, 2)} />
      </div>
      {#if real !== null && nominal !== null}
        <ResultCard size="md" label="Real return" value={fmtPercent(real, 2)}
          sub="Per year after inflation (Fisher). Simple difference: {fmtPercent(nominal - input.inflation, 2)}" />
      {/if}
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
