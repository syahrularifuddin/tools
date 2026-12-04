<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtPercent } from '../../lib/num';
  import { fmtMoney, currencySymbol } from '../../lib/money';
  import { roi, validate } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, { invested: '1000', returned: '1500', gain: '500', enter: 'returned', years: '2' });

  const input = $derived.by(() => {
    const invested = parseNum(s.invested);
    return {
      invested,
      returned: s.enter === 'gain' ? invested + parseNum(s.gain) : parseNum(s.returned),
      years: s.years.trim() === '' ? null : parseNum(s.years),
    };
  });
  const error = $derived(validate(input));
  const r = $derived(error ? null : roi(input));
  const cur = currencySymbol();
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Amount invested" bind:value={s.invested} prefix={cur} />
    <Segmented label="Enter" bind:value={s.enter} options={[
      { value: 'returned', label: 'Total returned' }, { value: 'gain', label: 'Gain only' },
    ]} />
    {#if s.enter === 'gain'}
      <NumberInput label="Gain or loss" bind:value={s.gain} prefix={cur} hint="Negative for a loss" />
    {:else}
      <NumberInput label="Amount returned" bind:value={s.returned} prefix={cur} hint="What you got back in total, including income" />
    {/if}
    <NumberInput label="Holding period" bind:value={s.years} suffix="years" allowEmpty
      hint="Optional. Fractions are fine, e.g. 0.5 for six months" />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Return on investment" value={fmtPercent(r.roi, 2)} tone="primary"
        sub="{r.gain >= 0 ? 'Net gain' : 'Net loss'} {fmtMoney(Math.abs(r.gain))}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Annualised return"
          value={r.annualised === null ? 'n/a' : fmtPercent(r.annualised, 2)} copy={r.annualised === null ? null : undefined}
          sub={input.years === null ? 'Add a holding period' : r.annualised === null ? 'Undefined for this loss' : 'Per year, compounded'} />
        <ResultCard size="sm" label="Amount returned" value={fmtMoney(input.returned)} />
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
