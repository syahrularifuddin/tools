<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmt, fmtInt } from '../../lib/num';
  import { localZone, parseYmd, parseHms, wallAt, ymdStr, plural } from './dates';
  import { ymdText } from './calendar';
  import { difference } from './logic';

  let { slug }: { slug: string } = $props();
  const tz = localZone();
  const today = wallAt(tz, Date.now());
  const s = toolState(slug, {
    start: `${today.y}-01-01`, end: ymdStr(today), withTime: false, startTime: '09:00', endTime: '17:00', includeEnd: false,
  });

  const a = $derived(parseYmd(s.start)), b = $derived(parseYmd(s.end));
  const ta = $derived(s.withTime ? parseHms(s.startTime) : { h: 0, mi: 0, s: 0, ms: 0 });
  const tb = $derived(s.withTime ? parseHms(s.endTime) : { h: 0, mi: 0, s: 0, ms: 0 });
  const error = $derived(!a ? 'Enter a valid start date' : !b ? 'Enter a valid end date' : !ta || !tb ? 'Enter valid times' : '');
  const r = $derived(error ? null : difference({ a: { ...a!, ...ta! }, b: { ...b!, ...tb! }, includeEnd: s.includeEnd, withTime: s.withTime, tz }));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-2 gap-3">
      <TextField label="Start date" type="date" bind:value={s.start} error={a ? '' : 'Enter a date'} />
      <TextField label="End date" type="date" bind:value={s.end} error={b ? '' : 'Enter a date'} />
    </div>
    <Toggle label="Include times" bind:checked={s.withTime} hint="Times are read in your time zone ({tz})" />
    {#if s.withTime}
      <div class="grid grid-cols-2 gap-3">
        <TextField label="Start time" type="time" bind:value={s.startTime} />
        <TextField label="End time" type="time" bind:value={s.endTime} />
      </div>
    {:else}
      <Toggle label="Include end date" bind:checked={s.includeEnd} hint="Count both the first and the last day" />
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Difference" value={ymdText(r.cal, s.withTime)} tone="primary"
        sub={r.sign < 0 ? 'The end is before the start; sizes are shown as positive.' : ''} />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Total days" value={fmtInt(r.totalDays)} />
        <ResultCard size="sm" label="Weeks and days" value="{plural(r.weeks, 'week')}, {plural(r.weekDays, 'day')}" />
        <ResultCard size="sm" label="Business days (Mon–Fri)" value={fmtInt(r.businessDays)} />
        <ResultCard size="sm" label="Total hours" value={fmt(r.hours, { max: 2 })} />
        <ResultCard size="sm" label="Total minutes" value={fmtInt(r.minutes)} />
        <ResultCard size="sm" label="Total months" value={fmtInt(r.cal.years * 12 + r.cal.months)} sub="plus {plural(r.cal.days, 'day')}" />
      </div>
      {#if r.dstShiftMin}
        <p class="card p-4 text-sm text-fg-2" role="status">A daylight-saving change falls in this range, so the real elapsed time is
          {fmt(Math.abs(r.dstShiftMin) / 60, { max: 2 })} h {r.dstShiftMin > 0 ? 'longer' : 'shorter'} than the clock times suggest.</p>
      {/if}
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
