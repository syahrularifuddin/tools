<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import ZoneSelect from '../time-zone-converter/ZoneSelect.svelte';
  import CopyRows from '../timestamp-converter/CopyRows.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { localZone, isZone, wallAt, wallStr } from '../date-difference/dates';
  import { parseAny, formats, formatPattern, PATTERN_TOKENS } from './logic';

  let { slug }: { slug: string } = $props();
  const here = localZone();
  const s = toolState(slug, { pick: wallStr(wallAt(here, Date.now()), true), text: '', tz: here, pattern: 'ddd, DD MMM YYYY HH:mm:ss Z' });

  const zoneOk = $derived(isZone(s.tz));
  // Date.now() is read when the input changes, so "now" means the moment you typed it.
  const p = $derived(zoneOk ? parseAny(s.text.trim() || s.pick, s.tz, Date.now()) : { error: 'Pick a valid time zone' });
  const rows = $derived('error' in p ? [] : formats(p.ms, s.tz));
  const custom = $derived('error' in p ? '' : formatPattern(p.ms, s.tz, s.pattern));

  function useNow() { s.text = ''; s.pick = wallStr(wallAt(isZone(s.tz) ? s.tz : here, Date.now()), true); }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid gap-2">
      <TextField label="Date and time" type="datetime-local" step="1" bind:value={s.pick} />
      <div><button type="button" class="btn btn-secondary btn-sm" onclick={useNow}>Now</button></div>
    </div>
    <TextField label="Or paste any date" bind:value={s.text} mono placeholder="now, 1710055800, 2024-03-10T07:30Z…"
      hint="Overrides the picker when filled. Text without an offset is read in the time zone below." />
    <ZoneSelect label="Time zone" bind:value={s.tz} />
    <TextField label="Custom pattern" bind:value={s.pattern} mono hint="Tokens: {PATTERN_TOKENS}. Put literal text in [brackets]." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if 'error' in p}
      <div class="card p-5 text-fg-2" role="status">{p.error}</div>
    {:else}
      <ResultCard label="ISO 8601" value={rows[0].value} tone="primary" sub={p.note} />
      <ResultCard size="sm" label="Custom pattern result" value={custom || '—'} copy={custom || null} />
      <CopyRows title="All formats" rows={rows.slice(1)} />
    {/if}
  </div>
</div>
