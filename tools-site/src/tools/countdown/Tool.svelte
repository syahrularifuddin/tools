<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import ZoneSelect from '../time-zone-converter/ZoneSelect.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt, locale } from '../../lib/num';
  import { localZone, isZone, parseWall, wallAt, zonedToUtc, fmtDateTime } from '../date-difference/dates';
  import { timeLeft } from './logic';

  let { slug }: { slug: string } = $props();
  const here = localZone();
  const y = wallAt(here, Date.now()).y;
  const s = toolState(slug, { title: 'New Year', target: `${y + 1}-01-01T00:00`, tz: here });
  const loc = locale();

  // Computed from Date.now() on every tick, so a background tab never drifts.
  let now = $state<number | null>(null);
  onMount(() => {
    now = Date.now();
    const id = setInterval(() => (now = Date.now()), 250);
    return () => clearInterval(id);
  });

  const target = $derived.by(() => {
    const w = parseWall(s.target);
    return w && isZone(s.tz) ? zonedToUtc(s.tz, w).ms : null;
  });
  const left = $derived(target !== null && now !== null ? timeLeft(target, now) : null);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Title" bind:value={s.title} placeholder="What are you counting down to?" />
    <TextField label="Target date and time" type="datetime-local" bind:value={s.target} />
    <ZoneSelect label="Time zone" bind:value={s.tz} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if target === null}
      <div class="card p-5 text-fg-2" role="status">{isZone(s.tz) ? 'Enter a valid date and time' : 'Pick a valid time zone'}</div>
    {:else}
      <div class="rounded-lg border p-5 bg-tint border-primary/20 min-w-0">
        <h2 class="text-lg font-bold break-words">{s.title.trim() || 'Countdown'}</h2>
        <p class="text-[13px] text-fg-2">{fmtDateTime(target, s.tz, loc)}</p>
        <!-- Before the clock starts (prerendered page) the boxes hold dashes, so nothing moves when it does. -->
        <p class="mt-3 text-sm font-medium {left?.passed ? 'text-fg' : 'text-fg-2'}" role="status">
          {left?.passed ? 'This date has passed. Time since:' : 'Time left'}</p>
        <!-- Ticks every second, so deliberately not a live region. -->
        <div class="mt-2 grid grid-cols-4 gap-2 text-center">
          {#each [['Days', left?.days], ['Hours', left?.hours], ['Minutes', left?.minutes], ['Seconds', left?.seconds]] as [label, v] (label)}
            <div class="rounded-md bg-surface border border-line py-3 min-w-0">
              <p class="text-[clamp(1.4rem,6vw,2.2rem)] font-bold tabular text-primary leading-none">{v === undefined ? '--' : label === 'Days' ? fmtInt(v as number) : String(v).padStart(2, '0')}</p>
              <p class="mt-1 text-xs text-fg-2">{label}</p>
            </div>
          {/each}
        </div>
        <p class="mt-3 text-[13px] text-fg-2">{left ? fmtInt(left.totalSeconds) : '—'} seconds in total</p>
      </div>
    {/if}
  </div>
</div>
