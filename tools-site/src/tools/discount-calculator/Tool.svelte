<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtPercent } from '../../lib/num';
  import { fmtMoney, currencySymbol, currencyDigits, roundTo } from '../../lib/money';
  import { iPlus, iTrash } from '../../lib/icons';
  import { applyDiscounts, validate, type Kind } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { price: '250000', discounts: [{ v: '20', kind: 'pct' }, { v: '10', kind: 'pct' }] });
  const MAX = 6;

  const cur = currencySymbol();
  const digits = currencyDigits();
  const price = $derived(parseNum(s.price));
  const list = $derived(s.discounts.map((d) => ({ kind: d.kind as Kind, value: parseNum(d.v) })));
  const error = $derived(validate(price, list));
  const r = $derived(error ? null : applyDiscounts(price, list, digits));
  const money = (n: number) => fmtMoney(n);
  const naive = $derived(list.every((d) => d.kind === 'pct') && list.length > 1 ? list.reduce((a, d) => a + d.value, 0) : null);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Price" bind:value={s.price} prefix={cur} min={0} />
    {#each s.discounts as d, i (i)}
      <div class="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2 items-end">
        <NumberInput label="Discount {i + 1}" bind:value={d.v} min={0} max={d.kind === 'pct' ? 100 : undefined}
          suffix={d.kind === 'pct' ? '%' : ''} prefix={d.kind === 'pct' ? '' : cur} />
        <Segmented label="Discount {i + 1} type" hideLabel bind:value={d.kind} options={[{ value: 'pct', label: '%' }, { value: 'amount', label: 'Off' }]} />
        <button type="button" class="btn btn-icon" aria-label="Remove discount {i + 1}" disabled={s.discounts.length === 1}
          onclick={() => s.discounts.splice(i, 1)}><span class="text-[18px] flex">{@html iTrash}</span></button>
      </div>
    {/each}
    {#if s.discounts.length < MAX}
      <button type="button" class="btn btn-ghost btn-sm justify-self-start" onclick={() => s.discounts.push({ v: '5', kind: 'pct' })}>
        <span class="text-[15px] flex">{@html iPlus}</span>Add another discount
      </button>
    {/if}
    <p class="hint">Discounts stack: each one applies to the price left after the one before. "Off" is an amount taken off.</p>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Final price" value={money(r.final)} tone="primary" copy={String(roundTo(r.final, digits))}
        sub="Was {money(r.price)}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="You save" value={money(r.saved)} />
        <ResultCard size="sm" label="Effective discount" value={fmtPercent(r.effective, 2)}
          sub={naive !== null && Math.abs(naive / 100 - r.effective) > 1e-9 ? `Not ${fmtPercent(naive / 100, 2)}: discounts multiply` : ''} />
      </div>
      {#if r.steps.length > 1}
        <div class="card p-4">
          <p class="text-[13px] font-medium text-fg-2 mb-2">Step by step</p>
          <ol class="grid gap-1.5 text-sm">
            {#each r.steps as st, i (i)}
              <li class="flex flex-wrap justify-between gap-x-3 tabular">
                <span class="text-fg-2">{i + 1}. {list[i].kind === 'pct' ? `${list[i].value}% of ${money(st.before)}` : `${money(list[i].value)} off`}</span>
                <span>−{money(st.off)} → <strong>{money(st.after)}</strong></span>
              </li>
            {/each}
          </ol>
        </div>
      {/if}
      <p class="text-[13px] text-fg-3">Each discount is rounded to the currency's smallest unit before the next one applies.</p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
