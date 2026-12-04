<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtPercent, fmtInt } from '../../lib/num';
  import { fmtMoney, currencySymbol, currencyDigits, roundTo } from '../../lib/money';
  import { tip, validate } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { bill: '250000', tip: '10', people: '2', roundUp: false, step: '1000' });

  const cur = currencySymbol();
  const digits = currencyDigits();
  const money = (n: number) => fmtMoney(n);
  const input = $derived({
    bill: parseNum(s.bill), tipPct: parseNum(s.tip), people: parseNum(s.people),
    roundStep: s.roundUp ? parseNum(s.step) : 0, digits,
  });
  const error = $derived(validate(input));
  const r = $derived(error ? null : tip(input));
  const each = $derived(r ? (r.rounded ? r.rounded.each : r.high) : 0);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Bill amount" bind:value={s.bill} prefix={cur} min={0} />
    <div>
      <NumberInput label="Tip" bind:value={s.tip} suffix="%" min={0} />
      <div role="group" aria-label="Common tips" class="flex flex-wrap gap-2 mt-2">
        {#each ['0', '5', '10', '15', '18', '20', '25'] as p (p)}
          <button type="button" class="chip" aria-pressed={parseNum(s.tip) === Number(p)} onclick={() => (s.tip = p)}>{p}%</button>
        {/each}
      </div>
    </div>
    <NumberInput label="People" bind:value={s.people} min={1} max={1000} integer />
    <Toggle label="Round each share up" bind:checked={s.roundUp} hint="Everyone pays the same round amount; the extra goes to the tip." />
    {#if s.roundUp}
      <NumberInput label="Round up to a multiple of" bind:value={s.step} prefix={cur} min={0} />
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      {#if input.people > 1 || r.rounded}
        <ResultCard label="Each person pays" value={money(each)} tone="primary" copy={String(roundTo(each, digits))}
          sub={r.rounded
            ? `${fmtInt(input.people)} × ${money(r.rounded.each)} = ${money(r.rounded.collected)}`
            : r.highCount < input.people ? `${fmtInt(r.highCount)} pay ${money(r.high)}, ${fmtInt(input.people - r.highCount)} pay ${money(r.low)}: shares add up exactly to the total` : `Split evenly ${fmtInt(input.people)} ways`} />
      {:else}
        <ResultCard label="Total to pay" value={money(r.total)} tone="primary" copy={String(roundTo(r.total, digits))} />
      {/if}
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Tip amount" value={money(r.rounded ? r.rounded.tip : r.tip)}
          sub={r.rounded ? `${fmtPercent(r.rounded.tipPct, 1)} after rounding (${money(r.tip)} before)` : ''} />
        <ResultCard size="sm" label="Total with tip" value={money(r.rounded ? r.rounded.collected : r.total)} />
      </div>
      <p class="text-[13px] text-fg-3">Tip = bill × tip %, rounded half up to the smallest currency unit, on the amount you enter (include tax or not as you prefer).</p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
