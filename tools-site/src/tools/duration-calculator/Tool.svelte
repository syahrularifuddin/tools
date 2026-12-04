<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyRows from '../timestamp-converter/CopyRows.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmt } from '../../lib/num';
  import { sumLines, formatHms, parts, toIso } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { text: '1:30:00\n45m\n-10m 30s' });

  const r = $derived(sumLines(s.text));
  const p = $derived(parts(r.total));
  const sign = $derived(r.total < 0 ? '-' : '');
  const error = $derived(r.errors.length ? r.errors[0].error + (r.errors.length > 1 ? ` (and ${r.errors.length - 1} more)` : '') : '');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Durations" bind:value={s.text} rows={8} mono {error}
      hint="One per line: 1:30 (h:mm), 1:30:15, 1h 30m, 90min, 2d 3h or ISO PT1H30M. Start a line with - to subtract." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r.lines.length - r.errors.length > 0}
      <ResultCard label="Total" value={formatHms(r.total)} tone="primary"
        sub="{sign}{p.d} d {p.h} h {p.m} min {p.s}{p.ms ? '.' + String(p.ms).padStart(3, '0') : ''} s{r.errors.length ? ` · ${r.errors.length} unreadable line(s) left out` : ''}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Decimal hours" value={fmt(r.total / 3_600_000, { max: 6 })} />
        <ResultCard size="sm" label="Decimal minutes" value={fmt(r.total / 60_000, { max: 4 })} />
        <ResultCard size="sm" label="Seconds" value={fmt(r.total / 1000, { max: 3 })} />
        <ResultCard size="sm" label="Days" value={fmt(r.total / 86_400_000, { max: 6 })} />
      </div>
      <CopyRows title="ISO 8601 duration" rows={[
        { label: 'With days', value: toIso(r.total) },
        { label: 'Hours only', value: toIso(r.total, false) },
      ]} />
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error || 'Enter at least one duration'}</div>
    {/if}
  </div>
</div>
