<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInt } from '../../lib/num';
  import { fmtMoney, currencySymbol, currencyDigits, roundTo, fromMinor } from '../../lib/money';
  import { iPlus, iTrash } from '../../lib/icons';
  import { splitBill, validate, MAX_PEOPLE } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    entry: 'total', total: '450000', items: ['150000', '120000', '180000'],
    service: '5', tax: '10', taxOnService: true, tip: '0',
    split: 'even', people: '3',
    persons: [{ name: 'Ana', share: '2' }, { name: 'Budi', share: '1' }, { name: 'Citra', share: '1' }],
  });

  const cur = currencySymbol();
  const digits = currencyDigits();
  const money = (n: number) => fmtMoney(n);
  const even = $derived(s.split === 'even');
  const peopleN = $derived(parseNum(s.people));
  const input = $derived({
    items: s.entry === 'total' ? [parseNum(s.total)] : s.items.map((x) => parseNum(x)),
    servicePct: parseNum(s.service), taxPct: parseNum(s.tax), taxOnService: s.taxOnService, tip: parseNum(s.tip),
    weights: even
      ? (Number.isInteger(peopleN) && peopleN >= 1 && peopleN <= MAX_PEOPLE ? Array(peopleN).fill(1) : [])
      : s.persons.map((p) => parseNum(p.share)),
    digits,
  });
  const error = $derived(validate(input));
  const r = $derived(error ? null : splitBill(input));
  const unit = fmtMoney(fromMinor(1, digits));
  const name = (i: number) => s.persons[i]?.name.trim() || `Person ${i + 1}`;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Bill" bind:value={s.entry} options={[{ value: 'total', label: 'One total' }, { value: 'items', label: 'Itemised' }]} />
    {#if s.entry === 'total'}
      <NumberInput label="Bill total" bind:value={s.total} prefix={cur} min={0} hint="Before service charge and tax" />
    {:else}
      {#each s.items as _, i (i)}
        <div class="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-end">
          <NumberInput label="Item {i + 1}" bind:value={s.items[i]} prefix={cur} min={0} />
          <button type="button" class="btn btn-icon" aria-label="Remove item {i + 1}" disabled={s.items.length === 1}
            onclick={() => s.items.splice(i, 1)}><span class="text-[18px] flex">{@html iTrash}</span></button>
        </div>
      {/each}
      {#if s.items.length < 100}
        <button type="button" class="btn btn-ghost btn-sm justify-self-start" onclick={() => s.items.push('0')}><span class="text-[15px] flex">{@html iPlus}</span>Add item</button>
      {/if}
    {/if}
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Service charge" bind:value={s.service} suffix="%" min={0} max={100} />
      <NumberInput label="Tax" bind:value={s.tax} suffix="%" min={0} max={100} />
    </div>
    <Toggle label="Tax on the service charge too" bind:checked={s.taxOnService} hint="Usual for restaurant bills in Indonesia (PB1 on subtotal + service)." />
    <NumberInput label="Tip (amount)" bind:value={s.tip} prefix={cur} min={0} />
    <Segmented label="Split" bind:value={s.split} options={[{ value: 'even', label: 'Evenly' }, { value: 'shares', label: 'By shares' }]} />
    {#if even}
      <NumberInput label="People" bind:value={s.people} min={1} max={MAX_PEOPLE} integer />
    {:else}
      {#each s.persons as p, i (i)}
        <div class="grid grid-cols-[minmax(0,1fr)_6rem_auto] gap-2 items-end">
          <TextField label="Person {i + 1}" bind:value={p.name} />
          <NumberInput label="Shares" bind:value={p.share} min={0} />
          <button type="button" class="btn btn-icon" aria-label="Remove {name(i)}" disabled={s.persons.length === 1}
            onclick={() => s.persons.splice(i, 1)}><span class="text-[18px] flex">{@html iTrash}</span></button>
        </div>
      {/each}
      {#if s.persons.length < MAX_PEOPLE}
        <button type="button" class="btn btn-ghost btn-sm justify-self-start" onclick={() => s.persons.push({ name: '', share: '1' })}><span class="text-[15px] flex">{@html iPlus}</span>Add person</button>
      {/if}
      <p class="hint">Shares are weights: 2 pays twice as much as 1, 0 pays nothing.</p>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      {#if even}
        <ResultCard label="Each person pays" value={money(r.shares[0])} tone="primary" copy={String(roundTo(r.shares[0], digits))}
          sub={r.leftover ? `${fmtInt(r.leftover)} ${r.leftover === 1 ? 'person pays' : 'people pay'} ${unit} more (${money(r.shares[0])}), the rest pay ${money(r.shares.at(-1) ?? 0)}` : `${fmtInt(r.shares.length)} equal shares`} />
      {:else}
        <ResultCard label="Total" value={money(r.total)} tone="primary" copy={String(roundTo(r.total, digits))} sub="Split by shares below" />
      {/if}
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Subtotal" value={money(r.subtotal)} />
        <ResultCard size="sm" label="Service charge" value={money(r.service)} />
        <ResultCard size="sm" label="Tax" value={money(r.tax)} />
        <ResultCard size="sm" label={even ? 'Total' : 'Tip'} value={money(even ? r.total : r.tip)} />
      </div>
      {#if !even}
        <div class="card p-4">
          <p class="text-[13px] font-medium text-fg-2 mb-2">Per person</p>
          <ul class="grid gap-1.5 text-sm">
            {#each r.shares as amt, i (i)}
              <li class="flex justify-between gap-3 tabular"><span class="min-w-0 truncate">{name(i)} <span class="text-fg-3">· {fmt(input.weights[i])} share{input.weights[i] === 1 ? '' : 's'}</span></span><strong>{money(amt)}</strong></li>
            {/each}
          </ul>
        </div>
      {/if}
      <p class="text-[13px] text-fg-3">
        Service = subtotal × service %; tax = (subtotal{s.taxOnService ? ' + service' : ''}) × tax %; each rounded half up.
        {#if r.leftover}Shares are rounded down to {unit} and the {fmtInt(r.leftover)} leftover unit{r.leftover === 1 ? '' : 's'} of {unit} go{r.leftover === 1 ? 'es' : ''} one each to {even ? 'the first people' : 'those with the largest remainders'}, so the shares add up to {money(r.total)} exactly.{:else}The total divides exactly, so the shares add up to {money(r.total)}.{/if}
      </p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
