<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { fmtMoney, currencySymbol, currencyDigits, roundTo } from '../../lib/money';
  import { vat, validate, presets, type Mode } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { mode: 'add', amount: '1000000', rate: '11' });

  const cur = currencySymbol();
  const digits = currencyDigits();
  const amount = $derived(parseNum(s.amount));
  const rate = $derived(parseNum(s.rate));
  const error = $derived(validate(amount, rate));
  const r = $derived(error ? null : vat(amount, rate, s.mode as Mode, digits));
  const money = (n: number) => fmtMoney(n);
  const adding = $derived(s.mode === 'add');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="I want to" bind:value={s.mode} options={[{ value: 'add', label: 'Add tax' }, { value: 'remove', label: 'Remove tax' }]} />
    <NumberInput label={adding ? 'Amount before tax' : 'Amount including tax'} bind:value={s.amount} prefix={cur} min={0} />
    <NumberInput label="Tax rate" bind:value={s.rate} suffix="%" min={0} max={1000} />
    <div role="group" aria-label="Common tax rates" class="flex flex-wrap gap-2">
      {#each presets as p (p.label)}
        <button type="button" class="chip" aria-pressed={parseNum(s.rate) === Number(p.rate)} onclick={() => (s.rate = p.rate)}>{p.label}</button>
      {/each}
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label={adding ? 'Total including tax' : 'Amount before tax'} tone="primary"
        value={money(adding ? r.gross : r.net)} copy={String(roundTo(adding ? r.gross : r.net, digits))} />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Tax" value={money(r.tax)} sub="{s.rate}% of {money(r.net)}" />
        <ResultCard size="sm" label={adding ? 'Amount before tax' : 'Total including tax'} value={money(adding ? r.net : r.gross)} />
      </div>
      <p class="text-[13px] text-fg-3">
        {adding ? 'Tax = net × rate, rounded half up to the smallest currency unit.' : 'Net = gross ÷ (1 + rate), rounded half up to the smallest currency unit; tax is the rest, so net + tax = gross exactly.'}
      </p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
