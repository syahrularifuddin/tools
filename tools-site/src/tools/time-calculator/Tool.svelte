<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmt } from '../../lib/num';
  import { parseHms } from '../date-difference/dates';
  import { parseDuration, formatHms } from '../duration-calculator/logic';
  import { shiftLabel } from '../time-zone-converter/logic';
  import { addToClock, between, fmtClock } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { mode: 'add', time: '13:45:20', op: 'add', dur: '2:30:50', from: '22:00', to: '06:30', clock: '24' });

  const h12 = $derived(s.clock === '12');
  const t = $derived(parseHms(s.time));
  const dur = $derived(parseDuration(s.dur));
  const added = $derived(t && typeof dur === 'number' ? addToClock(t, s.op === 'sub' ? -dur : dur) : null);
  const addErr = $derived(!t ? 'Enter a start time' : typeof dur !== 'number' ? dur.error : '');

  const f = $derived(parseHms(s.from)), to = $derived(parseHms(s.to));
  const gap = $derived(f && to ? between(f, to) : null);
</script>

<div class="grid gap-4">
  <Tabs id="tabs" label="Calculation" bind:value={s.mode} options={[{ value: 'add', label: 'Add or subtract' }, { value: 'between', label: 'Time between' }]} />

  <div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start" role="tabpanel" id="tabs-panel" aria-labelledby="tabs-{s.mode}">
    <div class="card p-5 grid gap-4">
      {#if s.mode === 'add'}
        <TextField label="Start time" type="time" step="1" bind:value={s.time} />
        <Segmented label="Operation" bind:value={s.op} options={[{ value: 'add', label: 'Add' }, { value: 'sub', label: 'Subtract' }]} />
        <TextField label="Duration" bind:value={s.dur} mono error={typeof dur === 'number' ? '' : dur.error} hint="h:mm:ss, or 2h 30m 50s; can be over 24 h" />
      {:else}
        <div class="grid grid-cols-2 gap-3">
          <TextField label="From time" type="time" step="1" bind:value={s.from} />
          <TextField label="To time" type="time" step="1" bind:value={s.to} />
        </div>
      {/if}
      <Segmented label="Display" bind:value={s.clock} options={[{ value: '24', label: '24-hour' }, { value: '12', label: '12-hour' }]} />
    </div>

    <div class="grid gap-4 min-w-0">
      {#if s.mode === 'add'}
        {#if added}
          <ResultCard label="Result" value="{fmtClock(added.time, h12)}{added.days ? ` (${shiftLabel(added.days)})` : ''}" tone="primary"
            copy={fmtClock(added.time, h12)} sub={added.days ? `The result is ${shiftLabel(added.days).replace(/^[+−]/, '')} ${added.days > 0 ? 'later' : 'earlier'}.` : 'Same day'} />
        {:else}
          <div class="card p-5 text-fg-2" role="status">{addErr}</div>
        {/if}
      {:else if gap && f && to}
        <ResultCard label="Time between" value={formatHms(gap.ms)} tone="primary"
          sub={gap.overnight ? `Crosses midnight: from ${fmtClock(f, h12)} to ${fmtClock(to, h12)} the next day.` : `From ${fmtClock(f, h12)} to ${fmtClock(to, h12)}.`} />
        <div class="grid grid-cols-2 gap-3">
          <ResultCard size="sm" label="Decimal hours" value={fmt(gap.ms / 3_600_000, { max: 4 })} />
          <ResultCard size="sm" label="Minutes" value={fmt(gap.ms / 60_000, { max: 2 })} />
        </div>
      {:else}
        <div class="card p-5 text-fg-2" role="status">Enter both times</div>
      {/if}
    </div>
  </div>
</div>
