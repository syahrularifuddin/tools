<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtPercent } from '../../lib/num';
  import { fmtMoney, currencySymbol, currencyDigits } from '../../lib/money';
  import { iPlus, iTrash } from '../../lib/icons';
  import { compare, itemError, units, unitById, perUnits } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    per: 'kg',
    items: [
      { name: 'Small pack', price: '15500', qty: '1', unit: 'kg' },
      { name: 'Big pack', price: '72000', qty: '5', unit: 'kg' },
    ],
  });
  const MAX = 20;
  const cur = currencySymbol();
  const digits = currencyDigits();
  const unitOptions = units.map((u) => ({ value: u.id, label: u.label }));

  const parsed = $derived(s.items.map((it) => ({ price: parseNum(it.price), qty: parseNum(it.qty), unit: it.unit })));
  const c = $derived(compare(parsed));
  const perList = $derived(c.dim ? perUnits[c.dim] : []);
  const per = $derived(perList.find((p) => p.id === s.per) ?? perList.find((p) => ['kg', 'l', 'piece'].includes(p.id)) ?? perList[0]);
  const label = (i: number) => s.items[i].name.trim() || `Item ${i + 1}`;
  // Unit prices are often fractions of the currency's smallest unit (Rp 12.5 per g): show two more digits then.
  const unitMoney = (v: number) => fmtMoney(v, { digits: Math.abs(v) < 100 ? Math.max(2, digits) : digits });
  const ranked = $derived(
    c.rows.map((r, i) => ({ r, i })).filter((x) => x.r.status === 'ok')
      .sort((a, b) => (a.r.status === 'ok' && b.r.status === 'ok' ? a.r.rank - b.r.rank || a.i - b.i : 0)),
  );
  const dimName = { mass: 'weight', volume: 'volume', count: 'count' };
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-start">
  <div class="grid gap-3">
    {#each s.items as it, i (i)}
      <fieldset class="card p-4 grid gap-3">
        <legend class="sr-only">Item {i + 1}</legend>
        <div class="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-end">
          <TextField label="Name" bind:value={it.name} placeholder="Item {i + 1}" />
          <button type="button" class="btn btn-icon" aria-label="Remove {label(i)}" disabled={s.items.length <= 1}
            onclick={() => s.items.splice(i, 1)}><span class="text-[18px] flex">{@html iTrash}</span></button>
        </div>
        <div class="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2">
          <NumberInput label="Price" bind:value={it.price} prefix={cur} min={0} />
          <NumberInput label="Quantity" bind:value={it.qty} min={0} error={it.qty.trim() !== '' && parseNum(it.qty) === 0 ? 'Above 0' : ''} />
          <Select label="Unit" bind:value={it.unit} options={unitOptions} />
        </div>
        {#if c.rows[i]?.status === 'other-dim'}
          <p class="hint">Measured by {dimName[unitById[it.unit].dim]}, so it can't be compared with the {dimName[c.dim ?? 'mass']} of the first item.</p>
        {/if}
      </fieldset>
    {/each}
    {#if s.items.length < MAX}
      <button type="button" class="btn btn-ghost btn-sm justify-self-start" onclick={() => s.items.push({ name: '', price: '', qty: '1', unit: s.items.at(-1)?.unit ?? 'kg' })}>
        <span class="text-[15px] flex">{@html iPlus}</span>Add item
      </button>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if c.count > 0 && per}
      {#if perList.length > 1}
        <Select label="Show price per" bind:value={s.per} options={perList.map((p) => ({ value: p.id, label: p.label }))} />
      {/if}
      <ol class="grid gap-2" aria-live="polite">
        {#each ranked as { r, i } (i)}
          {#if r.status === 'ok'}
            <li class="rounded-lg border p-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 {r.best ? 'bg-tint border-primary/20' : 'bg-surface border-line'}">
              <div class="min-w-0">
                <p class="font-semibold truncate"><span class="text-fg-3 tabular">#{r.rank}</span> {label(i)}</p>
                <p class="text-[13px] text-fg-2 tabular">{fmtMoney(parsed[i].price)} for {fmt(parsed[i].qty)} {unitById[parsed[i].unit].label}</p>
              </div>
              <div class="text-right">
                <p class="text-lg font-bold tabular {r.best ? 'text-primary' : ''}">{unitMoney(r.perBase * per.f)} <span class="text-[13px] font-medium text-fg-2">/ {per.label}</span></p>
                <p class="text-[13px] tabular {r.best ? 'text-primary font-medium' : 'text-fg-2'}">
                  {r.best ? 'Best value' : Number.isFinite(r.more) ? `${fmtPercent(r.more, 1)} more expensive` : 'Costs more (the best is free)'}
                </p>
              </div>
            </li>
          {/if}
        {/each}
      </ol>
      {#if c.rows.some((r) => r.status === 'invalid')}
        <p class="text-[13px] text-fg-3">Items missing a price or quantity are left out: {c.rows.map((r, i) => (r.status === 'invalid' ? `${label(i)} (${itemError(parsed[i]).toLowerCase().replace(/\.$/, '')})` : '')).filter(Boolean).join(', ')}.</p>
      {/if}
      <p class="text-[13px] text-fg-3">Unit price = price ÷ (quantity in {c.dim === 'mass' ? 'grams' : c.dim === 'volume' ? 'millilitres' : 'pieces'}), shown per {per.label}.</p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">Enter a price and quantity for at least one item.</div>
    {/if}
  </div>
</div>
