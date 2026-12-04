<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import ZoneSelect from './ZoneSelect.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { locale } from '../../lib/num';
  import { iPlus, iX } from '../../lib/icons';
  import { localZone, isZone, canonZone, parseWall, wallAt, wallStr, zonedToUtc, fmtDateTime, utcLabel, offsetMs, zoneLongName } from '../date-difference/dates';
  import { rowFor, dstNote, shiftLabel } from './logic';

  let { slug }: { slug: string } = $props();
  const here = localZone();
  const defaults = ['UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo', 'Australia/Sydney'];
  const s = toolState(slug, { dt: wallStr(wallAt(here, Date.now())), from: here, targets: defaults });
  let add = $state('');
  const loc = locale();

  const src = $derived.by(() => {
    const w = parseWall(s.dt);
    if (!w) return { error: 'Pick a date and time' };
    if (!isZone(s.from)) return { error: 'Pick a valid source time zone' };
    const r = zonedToUtc(s.from, w);
    return { w, r, note: dstNote(s.from, w, r) };
  });
  const rows = $derived('error' in src ? [] : s.targets.filter(isZone).map((z) => rowFor(z, src.r.ms, src.w)));

  const time = (ms: number, tz: string) => fmtDateTime(ms, tz, loc, { timeStyle: 'short' });
  const date = (ms: number, tz: string) => fmtDateTime(ms, tz, loc, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

  function addZone() {
    if (!isZone(add)) return;
    const z = canonZone(add);
    if (!s.targets.includes(z)) s.targets = [...s.targets, z];
    add = '';
  }
  const remove = (z: string) => (s.targets = s.targets.filter((x) => x !== z));
  const now = () => (s.dt = wallStr(wallAt(isZone(s.from) ? s.from : here, Date.now())));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid gap-2">
      <TextField label="Date and time" type="datetime-local" bind:value={s.dt} />
      <div><button type="button" class="btn btn-secondary btn-sm" onclick={now}>Now</button></div>
    </div>
    <ZoneSelect label="From time zone" bind:value={s.from} />
    <div class="grid gap-2 border-t border-line pt-4">
      <ZoneSelect label="Add a time zone" bind:value={add} hint="Type a city or region, then press Add" />
      <div><button type="button" class="btn btn-primary btn-sm" onclick={addZone} disabled={!isZone(add)}>
        <span class="text-[16px] flex">{@html iPlus}</span><span>Add</span></button></div>
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if 'error' in src}
      <div class="card p-5 text-fg-2" role="status">{src.error}</div>
    {:else}
      <ResultCard label="In {s.from}" value={fmtDateTime(src.r.ms, s.from, loc, { dateStyle: 'medium', timeStyle: 'short' })} tone="primary"
        sub="{utcLabel(offsetMs(s.from, src.r.ms))} · {zoneLongName(s.from, src.r.ms, loc)}" copy={new Date(src.r.ms).toISOString()} />
      {#if src.note}<p class="card p-4 text-sm text-fg-2" role="status">{src.note}</p>{/if}
      {#if rows.length}
        <ul class="card divide-y divide-line" aria-label="Converted times">
          {#each rows as r (r.tz)}
            <li class="flex items-center gap-3 px-4 py-3">
              <div class="flex-1 min-w-0">
                <p class="font-semibold">{r.city} <span class="text-[13px] font-normal text-fg-3">{r.tz}</span></p>
                <p class="text-2xl font-bold tabular">{time(r.ms, r.tz)}
                  {#if r.dayShift}<span class="chip ml-1 align-middle">{shiftLabel(r.dayShift)}</span>{/if}</p>
                <p class="text-[13px] text-fg-2">{date(r.ms, r.tz)} · {r.offset}{r.dst ? ' · daylight saving time' : ''}</p>
                <p class="text-xs font-mono text-fg-3 break-all">{r.iso}</p>
              </div>
              <button type="button" class="btn btn-ghost btn-sm w-9 px-0" aria-label="Remove {r.tz}" title="Remove" onclick={() => remove(r.tz)}>
                <span class="text-[16px] flex">{@html iX}</span></button>
            </li>
          {/each}
        </ul>
      {:else}
        <div class="card p-5 text-fg-2">Add a time zone to compare.</div>
      {/if}
    {/if}
  </div>
</div>
