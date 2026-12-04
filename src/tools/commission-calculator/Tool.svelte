<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtPercent } from '../../lib/num';
  import { fmtMoney, currencySymbol, currencyDigits, roundTo } from '../../lib/money';
  import { iPlus, iTrash } from '../../lib/icons';
  import { flat, tiered, validateSales, validateTiers, type Method } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    sales: '18000000', type: 'tiered', rate: '5', method: 'marginal', base: '',
    tiers: [{ to: '10000000', rate: '2' }, { to: '25000000', rate: '3' }, { to: '', rate: '5' }],
  });

  const cur = currencySymbol();
  const digits = currencyDigits();
  const sales = $derived(parseNum(s.sales));
  const base = $derived(s.base.trim() ? parseNum(s.base) : 0);
  const tiers = $derived(s.tiers.map((t, i) => ({ upTo: i === s.tiers.length - 1 ? Infinity : parseNum(t.to), rate: parseNum(t.rate) })));
  const error = $derived(
    validateSales(sales)
    ?? (!Number.isFinite(base) || base < 0 ? 'Enter a base pay of 0 or more.' : null)
    ?? (s.type === 'flat'
      ? (!Number.isFinite(parseNum(s.rate)) || parseNum(s.rate) < 0 || parseNum(s.rate) > 100 ? 'Enter a commission rate from 0 to 100%.' : null)
      : validateTiers(tiers)),
  );
  const r = $derived(error ? null : s.type === 'flat' ? flat(sales, parseNum(s.rate), digits) : tiered(sales, tiers, s.method as Method, digits));
  const range = (from: number, to: number) => (to === Infinity ? `Above ${fmtMoney(from)}` : `${fmtMoney(from)} to ${fmtMoney(to)}`);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Sales amount" bind:value={s.sales} prefix={cur} min={0} />
    <Segmented label="Commission" bind:value={s.type} options={[{ value: 'flat', label: 'Flat rate' }, { value: 'tiered', label: 'Tiered' }]} />
    {#if s.type === 'flat'}
      <NumberInput label="Commission rate" bind:value={s.rate} suffix="%" min={0} max={100} />
    {:else}
      <fieldset class="grid gap-2 min-w-0">
        <legend class="label">Tiers</legend>
        {#each s.tiers as t, i (i)}
          <div class="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_2.75rem] gap-2 items-center">
            {#if i < s.tiers.length - 1}
              <input class="input tabular text-right" aria-label="Tier {i + 1} up to ({cur})" placeholder="Up to" inputmode="decimal" bind:value={t.to}
                aria-invalid={!Number.isFinite(tiers[i]?.upTo)} autocomplete="off" />
            {:else}
              <span class="text-sm text-fg-2 px-1">{i ? 'Everything above' : 'All sales'}</span>
            {/if}
            <div class="relative flex items-center">
              <input class="input tabular text-right pr-7" aria-label="Tier {i + 1} rate (%)" inputmode="decimal" bind:value={t.rate}
                aria-invalid={!Number.isFinite(tiers[i]?.rate)} autocomplete="off" />
              <span class="absolute right-3 text-fg-3 pointer-events-none" aria-hidden="true">%</span>
            </div>
            <button type="button" class="btn btn-icon btn-ghost" aria-label="Remove tier {i + 1}" disabled={s.tiers.length < 2}
              onclick={() => s.tiers.splice(i, 1)}><span class="text-[18px] flex">{@html iTrash}</span></button>
          </div>
        {/each}
        <div>
          <button type="button" class="btn btn-secondary btn-sm" disabled={s.tiers.length >= 12}
            onclick={() => s.tiers.splice(s.tiers.length - 1, 0, { to: '', rate: s.tiers[s.tiers.length - 1].rate })}>
            <span class="text-[16px] flex">{@html iPlus}</span> Add tier
          </button>
        </div>
        {#if s.tiers.length > 1 && Number.isFinite(tiers[0].upTo)}
          <p class="hint">Each limit includes its amount: sales of exactly {fmtMoney(tiers[0].upTo)} stay in tier 1.</p>
        {/if}
      </fieldset>
      <Segmented label="Tier rates apply to" bind:value={s.method} options={[{ value: 'marginal', label: 'Each slice' }, { value: 'whole', label: 'The whole sale' }]} />
    {/if}
    <NumberInput label="Base pay" bind:value={s.base} prefix={cur} min={0} allowEmpty placeholder="0" hint="Optional: added to show total pay." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Commission" tone="primary" value={fmtMoney(r.commission)} copy={String(roundTo(r.commission, digits))}
        sub="Effective rate {fmtPercent(r.effective, 2)} of {fmtMoney(sales)}" />
      {#if base}
        <ResultCard size="sm" label="Total pay" value={fmtMoney(base + r.commission)} sub="Base {fmtMoney(base)} + commission" />
      {/if}
      {#if s.type === 'tiered'}
        <DataTable caption="Commission by tier" filename="commission.csv"
          columns={[{ key: 'range', label: 'Tier' }, { key: 'rate', label: 'Rate', align: 'right' }, { key: 'base', label: 'Sales counted', align: 'right' }, { key: 'c', label: 'Commission', align: 'right' }]}
          rows={r.lines.map((l) => ({ range: range(l.from, l.to), rate: `${fmt(l.rate, { max: 4 })}%`, base: fmtMoney(l.base), c: fmtMoney(l.commission) }))}
          csvRows={r.lines.map((l) => ({ range: range(l.from, l.to), rate: l.rate, base: l.base, c: l.commission }))} />
        <p class="text-[13px] text-fg-3">
          {s.method === 'marginal' ? 'Each slice of sales earns its own tier’s rate, like tax brackets.' : 'The whole sale earns the rate of the tier it reaches.'}
          Each line is rounded to the currency’s smallest unit; the commission is their sum.
        </p>
      {:else}
        <p class="text-[13px] text-fg-3">Commission = sales × rate, rounded to the currency’s smallest unit.</p>
      {/if}
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
