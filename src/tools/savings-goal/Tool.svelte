<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { fmtMoney, currencySymbol, roundTo, currencyDigits } from '../../lib/money';
  import { depositNeeded, duration, timeToGoal, validateCommon, validateDeposit, validateMonths } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, { mode: 'time', target: '100000', start: '10000', rate: '5', deposit: '1000', months: '60' });

  const c = $derived({ target: parseNum(s.target), start: parseNum(s.start), rate: parseNum(s.rate) / 100 });
  const deposit = $derived(parseNum(s.deposit));
  const months = $derived(parseNum(s.months));
  const byTime = $derived(s.mode === 'time');
  const error = $derived(validateCommon(c) ?? (byTime ? validateDeposit(deposit) : validateMonths(months)));
  const t = $derived(!error && byTime ? timeToGoal(c, deposit) : null);
  const d = $derived(!error && !byTime ? depositNeeded(c, months) : null);
  const cur = currencySymbol();
  const digits = currencyDigits();
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Work out" bind:value={s.mode} options={[
      { value: 'time', label: 'Time needed' }, { value: 'deposit', label: 'Deposit needed' },
    ]} />
    <NumberInput label="Savings goal" bind:value={s.target} prefix={cur} min={0} />
    <NumberInput label="Starting balance" bind:value={s.start} prefix={cur} min={0} />
    <NumberInput label="Annual return" bind:value={s.rate} suffix="%" min={0} max={100} />
    {#if byTime}
      <NumberInput label="Monthly deposit" bind:value={s.deposit} prefix={cur} min={0} />
    {:else}
      <NumberInput label="Months to save" bind:value={s.months} integer min={1} max={1200}
        hint={Number.isInteger(months) && months > 0 ? duration(months) : ''} />
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if t}
      {#if t.months === null}
        <div class="card p-5 text-fg-2" role="status">
          {t.reason === 'never'
            ? 'With no monthly deposit and no growth, the balance never reaches the goal. Add a deposit or a return.'
            : 'At these numbers it would take more than 100 years. Raise the deposit or the return.'}
        </div>
      {:else}
        <ResultCard label="Time to reach your goal" value={t.months === 0 ? 'Already there' : duration(t.months)} tone="primary"
          sub={t.months === 0 ? 'Your starting balance already covers the goal' : `${t.months} monthly deposits · balance then ${fmtMoney(t.balance)}`} />
        <div class="grid grid-cols-2 gap-3">
          <ResultCard size="sm" label="You deposit" value={fmtMoney(t.deposits)} />
          <ResultCard size="sm" label="Interest earned" value={fmtMoney(t.interest)} />
        </div>
      {/if}
    {:else if d}
      <ResultCard label="Monthly deposit needed" value={fmtMoney(d.deposit)} tone="primary" copy={String(roundTo(d.deposit, digits))}
        sub={d.deposit === 0 ? `Your starting balance grows to ${fmtMoney(d.balance)} on its own` : `For ${duration(months)} to reach ${fmtMoney(c.target)}`} />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="You deposit" value={fmtMoney(d.deposits)} />
        <ResultCard size="sm" label="Interest earned" value={fmtMoney(d.interest)} />
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
    {#if !error}
      <p class="hint">Monthly compounding at r/12, deposits at the end of each month.</p>
    {/if}
  </div>
</div>
