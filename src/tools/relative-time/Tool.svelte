<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import ZoneSelect from '../time-zone-converter/ZoneSelect.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtInt, locale } from '../../lib/num';
  import { localZone, isZone, parseWall, wallAt, zonedToUtc, fmtDateTime, isoInZone, plural } from '../date-difference/dates';
  import type { Ymdiff } from '../date-difference/calendar';
  import { breakdown, calendarDays, shift, validate, ADD_UNITS, type AddUnit } from './logic';
  import { relative } from './relative';

  let { slug }: { slug: string } = $props();
  const here = localZone();
  const y = wallAt(here, Date.now()).y;
  const s = toolState(slug, { dt: `${y}-01-01T00:00`, tz: here, amount: '3', unit: 'weeks', dir: 'later' });
  const loc = locale();

  // "now" ticks once a second after mount; before that the results show a placeholder.
  let now = $state<number | null>(null);
  onMount(() => {
    now = Date.now();
    const id = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(id);
  });

  const zoneOk = $derived(isZone(s.tz));
  const target = $derived.by(() => {
    const w = parseWall(s.dt);
    return w && zoneOk ? zonedToUtc(s.tz, w).ms : null;
  });
  const text = (c: Ymdiff) =>
    [plural(c.years, 'year'), plural(c.months, 'month'), plural(c.days, 'day'), plural(c.h, 'hour'), plural(c.mi, 'minute'), plural(c.s, 'second')].join(', ');

  const amount = $derived(parseNum(s.amount) * (s.dir === 'earlier' ? -1 : 1));
  const unit = $derived(s.unit as AddUnit);
  const addErr = $derived(validate(amount, unit));
  const shifted = $derived(now !== null && zoneOk && !addErr ? shift(now, amount, unit, s.tz) : null);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Date and time" type="datetime-local" step="1" bind:value={s.dt} />
    <ZoneSelect label="Time zone" bind:value={s.tz} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if target === null}
      <div class="card p-5 text-fg-2" role="status">{zoneOk ? 'Enter a valid date and time' : 'Pick a valid time zone'}</div>
    {:else}
      <!-- Before "now" is read (prerendered page) the same cards hold dashes, so nothing moves when it is. -->
      {@const c = now === null ? null : breakdown(now, target, s.tz)}
      <ResultCard label="Relative to now" value={now === null ? '—' : relative(target - now, loc, calendarDays(now, target, s.tz))} tone="primary"
        sub={fmtDateTime(target, s.tz, loc)} />
      <!-- Ticks every second, so deliberately not a live region. -->
      <dl class="card p-4 grid gap-3 sm:grid-cols-2">
        <div><dt class="text-[13px] font-medium text-fg-2">{c && c.sign < 0 ? 'Exactly, ago' : 'Exactly, from now'}</dt><dd class="font-semibold tabular">{c ? text(c) : '—'}</dd></div>
        <div><dt class="text-[13px] font-medium text-fg-2">Total seconds</dt><dd class="font-semibold tabular">{now === null ? '—' : fmtInt(Math.round((target - now) / 1000))}</dd></div>
      </dl>
    {/if}
  </div>
</div>

<section class="mt-8 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start" aria-labelledby="rt-back-h">
  <div class="card p-5 grid gap-4">
    <h2 id="rt-back-h" class="text-base font-semibold">Now plus or minus</h2>
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Amount" bind:value={s.amount} error={Number.isFinite(amount) ? addErr ?? '' : ''} />
      <Select label="Unit" bind:value={s.unit} options={ADD_UNITS.map((u) => ({ value: u, label: u[0].toUpperCase() + u.slice(1) }))} />
    </div>
    <Segmented label="Direction" bind:value={s.dir} options={[{ value: 'later', label: 'From now' }, { value: 'earlier', label: 'Ago' }]} />
  </div>
  <div class="min-w-0">
    {#if now === null}
      <ResultCard label="Date" value="—" sub="—" />
    {:else if shifted !== null}
      <ResultCard label="Date" value={fmtDateTime(shifted, s.tz, loc, { dateStyle: 'full', timeStyle: 'short' })} copy={isoInZone(shifted, s.tz)} sub={isoInZone(shifted, s.tz)} />
    {:else}
      <div class="card p-5 text-fg-2" role="status">{addErr ?? 'Pick a valid time zone'}</div>
    {/if}
  </div>
</section>
