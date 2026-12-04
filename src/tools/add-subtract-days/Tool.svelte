<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtInt, locale } from '../../lib/num';
  import { localZone, parseYmd, wallAt, ymdStr, fmtYmd, toDays, weekday, isoWeek, WEEKDAYS, pad } from '../date-difference/dates';
  import { shiftDate, clamped, validate, type Unit } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { start: ymdStr(wallAt(localZone(), Date.now())), op: 'add', n: '30', unit: 'days' });
  const loc = locale();

  const start = $derived(parseYmd(s.start));
  const n = $derived(parseNum(s.n) * (s.op === 'sub' ? -1 : 1));
  const error = $derived(!start ? 'Enter a valid start date' : validate(n));
  const res = $derived(error ? null : shiftDate(start!, n, s.unit as Unit));
  const span = $derived(res && start ? toDays(res) - toDays(start) : 0);
  const wk = $derived(res ? isoWeek(res) : null);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Start date" type="date" bind:value={s.start} />
    <Segmented label="Operation" bind:value={s.op} options={[{ value: 'add', label: 'Add' }, { value: 'sub', label: 'Subtract' }]} />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Amount" bind:value={s.n} integer max={100000} />
      <Select label="Unit" bind:value={s.unit} options={[
        { value: 'days', label: 'Days' }, { value: 'weeks', label: 'Weeks' }, { value: 'months', label: 'Months' },
        { value: 'years', label: 'Years' }, { value: 'business', label: 'Business days' },
      ]} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if res && wk}
      <ResultCard label="Result" value={fmtYmd(res, loc)} tone="primary" copy={ymdStr(res)}
        sub="{ymdStr(res)} · {WEEKDAYS[weekday(toDays(res))]}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Calendar days from start" value={fmtInt(span)} />
        <ResultCard size="sm" label="ISO week" value="{pad(wk.year, 4)}-W{pad(wk.week)}" />
      </div>
      {#if clamped(start!, res, s.unit as Unit)}
        <p class="card p-4 text-sm text-fg-2" role="status">Day {start!.d} does not exist in that month, so the result is moved back to the month's last day.</p>
      {/if}
      {#if s.unit === 'business'}
        <p class="hint">Business days are Monday to Friday. The start day is not counted. For your own holidays, use the Working Days tool.</p>
      {/if}
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
