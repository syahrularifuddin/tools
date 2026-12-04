<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, locale } from '../../lib/num';
  import { localZone, parseYmd, wallAt, ymdStr, isoWeek, fmtYmd, pad, plural } from '../date-difference/dates';
  import { weekInfo, weekRange } from './logic';

  let { slug }: { slug: string } = $props();
  const today = wallAt(localZone(), Date.now());
  const cur = isoWeek(today);
  const s = toolState(slug, { date: ymdStr(today), wy: String(cur.year), wn: String(cur.week) });
  const loc = locale();

  const p = $derived(parseYmd(s.date));
  const w = $derived(p ? weekInfo(p) : null);
  const code = $derived(w ? `${pad(w.iso.year, 4)}-W${pad(w.iso.week)}` : '');
  const range = $derived(weekRange(parseNum(s.wy), parseNum(s.wn)));
  const short = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' } as const;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Date" type="date" bind:value={s.date} />
    <div><button type="button" class="btn btn-secondary btn-sm" onclick={() => (s.date = ymdStr(wallAt(localZone(), Date.now())))}>Today</button></div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if p && w}
      <ResultCard label="ISO week" value="Week {w.iso.week}" tone="primary" copy={code}
        sub="{code}-{w.iso.day} · ISO week-year {w.iso.year}{w.iso.year !== p.y ? ` (this date belongs to ${w.iso.year}'s weeks, not ${p.y}'s)` : ''}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Day of year" value={String(w.dayOfYear)} sub="{plural(w.daysLeft, 'day')} left" />
        <ResultCard size="sm" label="Quarter" value="Q{w.quarter}" />
        <ResultCard size="sm" label="US week (Sunday start)" value={String(w.usWeek)} />
        <ResultCard size="sm" label="ISO weeks in {w.iso.year}" value={String(w.isoWeeks)} />
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">Enter a valid date</div>
    {/if}
  </div>
</div>

<section class="mt-8 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start" aria-labelledby="wk-back-h">
  <div class="card p-5 grid gap-4">
    <h2 id="wk-back-h" class="text-base font-semibold">Week number to dates</h2>
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="ISO week-year" bind:value={s.wy} integer />
      <NumberInput label="Week number" bind:value={s.wn} integer min={1} max={53} />
    </div>
  </div>
  <div class="min-w-0">
    {#if 'error' in range}
      <div class="card p-5 text-fg-2" role="status">{range.error}</div>
    {:else}
      <ResultCard label="Monday to Sunday" value="{fmtYmd(range.from, loc, short)} – {fmtYmd(range.to, loc, short)}"
        copy="{ymdStr(range.from)}/{ymdStr(range.to)}" sub="{ymdStr(range.from)} to {ymdStr(range.to)}" />
    {/if}
  </div>
</section>
