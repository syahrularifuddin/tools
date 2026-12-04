<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import ZoneSelect from '../time-zone-converter/ZoneSelect.svelte';
  import CopyRows from './CopyRows.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { locale } from '../../lib/num';
  import { parseTimestamp, allUnits, subMs, UNIT_NAMES, type Unit } from './logic';
  import { relative } from '../relative-time/logic';
  import {
    localZone, isZone, isoInZone, rfc2822, fmtDateTime, wallAt, wallStr, parseWall, zonedToUtc, WEEKDAYS, weekday, toDays, pad,
  } from '../date-difference/dates';

  let { slug }: { slug: string } = $props();
  const here = localZone();
  const start = Date.now();
  const s = toolState(slug, {
    ts: String(Math.floor(start / 1000)), unit: 'auto', tz: here,
    dt: wallStr(wallAt(here, start), true), dtTz: here,
  });

  let now = $state(start);
  onMount(() => { now = Date.now(); const id = setInterval(() => (now = Date.now()), 10_000); return () => clearInterval(id); });

  const loc = locale();
  const p = $derived(parseTimestamp(s.ts, s.unit as Unit | 'auto'));
  const tz = $derived(isZone(s.tz) ? s.tz : null);
  const r = $derived.by(() => {
    if ('error' in p || !tz) return null;
    const w = wallAt(tz, p.ms), sub = subMs(p.ns);
    return {
      iso: new Date(p.ms).toISOString(),
      precise: sub ? new Date(p.ms).toISOString().replace(/Z$/, pad(sub, 6) + 'Z') : '',
      zoned: isoInZone(p.ms, tz, true), rfc: rfc2822(p.ms, tz), human: fmtDateTime(p.ms, tz, loc),
      rel: relative(p.ms - now, loc), dow: WEEKDAYS[weekday(toDays(w))], units: allUnits(p.ns),
    };
  });

  const back = $derived.by(() => {
    const w = parseWall(s.dt);
    if (!w) return { error: 'Pick a date and time' };
    if (!isZone(s.dtTz)) return { error: 'Pick a valid time zone' };
    const z = zonedToUtc(s.dtTz, w);
    return { z, units: allUnits(BigInt(z.ms) * 1_000_000n) };
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Unix timestamp" bind:value={s.ts} mono inputmode="numeric"
      error={'error' in p ? p.error : ''} hint={'error' in p ? '' : s.unit === 'auto' ? `Read as ${UNIT_NAMES[p.unit]}` : ''} />
    <Select label="Unit" bind:value={s.unit} options={[
      { value: 'auto', label: 'Detect automatically' }, { value: 's', label: 'Seconds' }, { value: 'ms', label: 'Milliseconds' },
      { value: 'us', label: 'Microseconds' }, { value: 'ns', label: 'Nanoseconds' },
    ]} />
    <ZoneSelect label="Show in time zone" bind:value={s.tz} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="ISO 8601 (UTC)" value={r.iso} tone="primary" sub="{r.dow} · {r.rel}" />
      <CopyRows title="Formats" rows={[
        { label: `ISO in ${s.tz}`, value: r.zoned },
        ...(r.precise ? [{ label: 'ISO, full precision', value: r.precise }] : []),
        { label: 'RFC 2822', value: r.rfc },
        { label: 'Readable', value: r.human, mono: false },
        { label: 'Relative', value: r.rel, mono: false },
        { label: 'Day of week', value: r.dow, mono: false },
        { label: 'Seconds', value: r.units.s }, { label: 'Milliseconds', value: r.units.ms },
        { label: 'Microseconds', value: r.units.us }, { label: 'Nanoseconds', value: r.units.ns },
      ]} />
    {:else}
      <div class="card p-5 text-fg-2" role="status">{'error' in p ? p.error : 'Pick a valid time zone'}</div>
    {/if}
  </div>
</div>

<section class="mt-8 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start" aria-labelledby="ts-back-h">
  <div class="card p-5 grid gap-4">
    <h2 id="ts-back-h" class="text-base font-semibold">Date and time to timestamp</h2>
    <TextField label="Date and time" type="datetime-local" step="1" bind:value={s.dt} />
    <ZoneSelect label="Time zone of the date" bind:value={s.dtTz} />
  </div>
  <div class="grid gap-4 min-w-0">
    {#if 'error' in back}
      <div class="card p-5 text-fg-2" role="status">{back.error}</div>
    {:else}
      {#if back.z.status !== 'ok'}
        <p class="card p-4 text-sm text-fg-2" role="status">
          {back.z.status === 'gap'
            ? 'This clock time is skipped by a daylight-saving change in that zone; it was moved forward by the length of the gap.'
            : 'This clock time happens twice because clocks go back; the first (earlier) occurrence is used.'}
        </p>
      {/if}
      <CopyRows title="Unix time" rows={[
        { label: 'Seconds', value: back.units.s }, { label: 'Milliseconds', value: back.units.ms },
        { label: 'Microseconds', value: back.units.us }, { label: 'Nanoseconds', value: back.units.ns },
        { label: 'ISO 8601 (UTC)', value: new Date(back.z.ms).toISOString() },
      ]} />
    {/if}
  </div>
</section>
