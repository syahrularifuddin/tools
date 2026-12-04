<script lang="ts">
  import { onMount } from 'svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ZoneSelect from '../time-zone-converter/ZoneSelect.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmt, locale } from '../../lib/num';
  import { iPlus, iX } from '../../lib/icons';
  import { localZone, isZone, canonZone, fmtDateTime } from '../date-difference/dates';
  import { shiftLabel } from '../time-zone-converter/shift';
  import { clock, move } from './logic';

  let { slug }: { slug: string } = $props();
  const here = localZone();
  const s = toolState(slug, {
    zones: [...new Set([here, 'UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo', 'Australia/Sydney'])],
    h24: false,
  });
  let add = $state('');
  // The clock starts after mount; the prerendered page shows a placeholder.
  let now = $state<number | null>(null);
  onMount(() => {
    now = Date.now();
    const id = setInterval(() => (now = Date.now()), 250);
    return () => clearInterval(id);
  });

  const loc = locale();
  const clocks = $derived(now === null ? [] : s.zones.filter(isZone).map((z) => clock(z, now!, here)));
  const time = (tz: string, t: number) => fmtDateTime(t, tz, loc, { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: s.h24 ? false : undefined });
  const date = (tz: string, t: number) => fmtDateTime(t, tz, loc, { weekday: 'short', month: 'short', day: 'numeric' });
  const diff = (h: number) => (h === 0 ? 'Same time as you' : `${fmt(Math.abs(h), { max: 2 })} h ${h > 0 ? 'ahead' : 'behind'}`);

  function addZone() {
    if (!isZone(add)) return;
    const z = canonZone(add);
    if (!s.zones.includes(z)) s.zones = [...s.zones, z];
    add = '';
  }
  const chevron = (up: boolean) => `<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${up ? 'm18 15-6-6-6 6' : 'm6 9 6 6 6-6'}"/></svg>`;
  const iUp = chevron(true), iDown = chevron(false);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <ZoneSelect label="Add a time zone" bind:value={add} hint="Type a city or region, then press Add" />
    <div><button type="button" class="btn btn-primary btn-sm" onclick={addZone} disabled={!isZone(add)}>
      <span class="text-[16px] flex">{@html iPlus}</span><span>Add clock</span></button></div>
    <Toggle label="Use 24-hour clock" bind:checked={s.h24} />
    <p class="hint">Your list is part of this tool's inputs: switch on "Remember my inputs" below to keep it.</p>
  </div>

  <div class="min-w-0">
    {#if now === null}
      <!-- Same rows as the live list, with dashes, so nothing moves when the clocks start. -->
      <ul class="card divide-y divide-line" aria-label="Clocks" aria-busy="true">
        {#each s.zones as z (z)}
          <li class="flex items-center gap-3 px-4 py-3">
            <div class="flex-1 min-w-0">
              <p class="font-semibold">{z.split('/').pop()?.replace(/_/g, ' ')} <span class="text-[13px] font-normal text-fg-3">{z}</span></p>
              <p class="text-2xl font-bold tabular text-fg-3">--:--:--</p>
              <p class="text-[13px] text-fg-2">Starting the clock…</p>
            </div>
            <div class="h-9 pointer-coarse:h-11 w-27 pointer-coarse:w-33 shrink-0"></div>
          </li>
        {/each}
      </ul>
    {:else if clocks.length}
      <ul class="card divide-y divide-line" aria-label="Clocks">
        {#each clocks as c, i (c.tz)}
          <li class="flex items-center gap-3 px-4 py-3 {c.tz === here ? 'bg-tint' : ''}">
            <div class="flex-1 min-w-0">
              <p class="font-semibold">{c.city}
                <span class="text-[13px] font-normal text-fg-3">{c.tz === here ? 'Your time zone' : c.tz}</span></p>
              <p class="text-2xl font-bold tabular">{time(c.tz, now)}
                {#if c.dayShift}<span class="chip ml-1 align-middle">{shiftLabel(c.dayShift)}</span>{/if}</p>
              <p class="text-[13px] text-fg-2">{date(c.tz, now)} · {c.isDay ? 'Day' : 'Night'} · {c.offset}{c.dst ? ' (DST)' : ''} · {diff(c.diffHours)}</p>
            </div>
            <div class="flex shrink-0">
              <button type="button" class="btn btn-ghost btn-sm w-9 pointer-coarse:w-11 px-0" aria-label="Move {c.city} up" title="Move up" disabled={i === 0}
                onclick={() => (s.zones = move(s.zones, s.zones.indexOf(c.tz), -1))}><span class="text-[16px] flex">{@html iUp}</span></button>
              <button type="button" class="btn btn-ghost btn-sm w-9 pointer-coarse:w-11 px-0" aria-label="Move {c.city} down" title="Move down" disabled={i === clocks.length - 1}
                onclick={() => (s.zones = move(s.zones, s.zones.indexOf(c.tz), 1))}><span class="text-[16px] flex">{@html iDown}</span></button>
              <button type="button" class="btn btn-ghost btn-sm w-9 pointer-coarse:w-11 px-0" aria-label="Remove {c.city}" title="Remove"
                onclick={() => (s.zones = s.zones.filter((z) => z !== c.tz))}><span class="text-[16px] flex">{@html iX}</span></button>
            </div>
          </li>
        {/each}
      </ul>
    {:else}
      <div class="card p-5 text-fg-2">No clocks yet. Add a time zone.</div>
    {/if}
  </div>
</div>
