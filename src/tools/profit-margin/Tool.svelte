<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtPercent } from '../../lib/num';
  import { fmtMoney, currencySymbol, currencyDigits, roundTo } from '../../lib/money';
  import { fromPrice, priceForMargin, priceForMarkup, validate, type Mode } from './logic';

  // `mode` = the first-load mode (markup-calculator starts on "markup").
  let { slug, mode = 'price' }: { slug: string; mode?: Mode } = $props();
  const s = toolState(slug, { mode: mode as string, cost: '650000', price: '1000000', margin: '35', markup: '50' });

  const cur = currencySymbol();
  const digits = currencyDigits();
  const m = $derived(s.mode as Mode);
  const cost = $derived(parseNum(s.cost));
  const value = $derived(parseNum(m === 'price' ? s.price : m === 'margin' ? s.margin : s.markup));
  const error = $derived(validate(m, cost, value));
  const r = $derived(error ? null : m === 'price' ? fromPrice(cost, value, digits) : m === 'margin' ? priceForMargin(cost, value, digits) : priceForMarkup(cost, value, digits));
  const pct = (f: number | null) => (f === null ? 'n/a' : fmtPercent(f, 2));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Start from" bind:value={s.mode} options={[{ value: 'price', label: 'A selling price' }, { value: 'margin', label: 'A target margin' }, { value: 'markup', label: 'A markup' }]} />
    <NumberInput label="Cost" bind:value={s.cost} prefix={cur} min={0} hint="What one unit costs you, or total cost." />
    {#if m === 'price'}
      <NumberInput label="Selling price" bind:value={s.price} prefix={cur} min={0} />
    {:else if m === 'margin'}
      <NumberInput label="Target margin" bind:value={s.margin} suffix="%" max={99.99} hint="Profit as a share of the selling price." />
    {:else}
      <NumberInput label="Markup" bind:value={s.markup} suffix="%" min={-100} hint="Profit as a share of the cost." />
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      {#if m === 'price'}
        <ResultCard label="Profit margin" tone="primary" value={pct(r.margin)} sub="Profit {fmtMoney(r.profit)} on a price of {fmtMoney(r.price)}" />
      {:else}
        <ResultCard label="Selling price" tone="primary" value={fmtMoney(r.price)} copy={String(roundTo(r.price, digits))} sub="Profit {fmtMoney(r.profit)} per {fmtMoney(r.cost)} of cost" />
      {/if}
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Profit" value={fmtMoney(r.profit)} />
        {#if m === 'price'}
          <ResultCard size="sm" label="Markup" value={pct(r.markup)} />
        {:else}
          <ResultCard size="sm" label={m === 'margin' ? 'Markup' : 'Margin'} value={pct(m === 'margin' ? r.markup : r.margin)} />
        {/if}
      </div>
      <p class="text-[13px] text-fg-3">Margin = profit ÷ price. Markup = profit ÷ cost. A 50% markup is only a 33.3% margin. The price is rounded to the currency's smallest unit, and the percentages use the rounded price.</p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
