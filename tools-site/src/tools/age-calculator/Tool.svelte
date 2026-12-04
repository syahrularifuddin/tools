<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt, locale } from '../../lib/num';
  import { localZone, parseYmd, wallAt, ymdStr, fmtYmd, plural, WEEKDAYS } from '../date-difference/dates';
  import { ymdText } from '../date-difference/calendar';
  import { age } from './logic';

  let { slug }: { slug: string } = $props();
  const today = wallAt(localZone(), Date.now());
  const s = toolState(slug, { birth: '1990-05-15', asOf: '' });
  const loc = locale();

  const birth = $derived(parseYmd(s.birth));
  const asOf = $derived(s.asOf.trim() ? parseYmd(s.asOf) : { y: today.y, m: today.m, d: today.d });
  const r = $derived(!birth ? { error: 'Enter a valid birth date' } : !asOf ? { error: 'Enter a valid "as of" date' } : age(birth, asOf));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Date of birth" type="date" bind:value={s.birth} />
    <TextField label="As of date" type="date" bind:value={s.asOf} hint="Leave empty for today ({ymdStr(today)})" />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if 'error' in r}
      <div class="card p-5 text-fg-2" role="status">{r.error}</div>
    {:else}
      <ResultCard label="Age" value={ymdText(r.cal)} tone="primary" sub={r.isBirthday ? `Happy birthday! ${plural(r.cal.years, 'year')} today.` : ''} />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Next birthday"
          value={r.isBirthday ? 'Today' : `In ${plural(r.nextIn, 'day')}`}
          sub="{fmtYmd(r.next, loc, { dateStyle: 'medium' })} · {WEEKDAYS[r.nextWeekday]} · turns {r.nextAge}" />
        <ResultCard size="sm" label="Total months" value={fmtInt(r.totalMonths)} sub="plus {plural(r.cal.days, 'day')}" />
        <ResultCard size="sm" label="Total weeks" value={fmtInt(r.totalWeeks)} sub="plus {plural(r.weekRem, 'day')}" />
        <ResultCard size="sm" label="Total days" value={fmtInt(r.totalDays)} />
        <ResultCard size="sm" label="Total hours" value={fmtInt(r.totalHours)} sub="Days × 24" />
      </div>
      {#if birth && birth.m === 2 && birth.d === 29}
        <p class="hint">Born on 29 February: in common years the birthday is counted on 28 February.</p>
      {/if}
    {/if}
  </div>
</div>
