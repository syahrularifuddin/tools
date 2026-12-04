<script lang="ts">
  import { onMount } from 'svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import CopyRows from '../timestamp-converter/CopyRows.svelte';
  import { iPause, iPlay } from '../../lib/icons';
  import { localZone } from '../date-difference/dates';
  import { snapshot } from './logic';

  let { slug: _slug }: { slug: string } = $props();
  const tz = localZone();
  // null until mounted: the prerendered page shows a placeholder, the clock starts in the browser.
  let now = $state<number | null>(null);
  let paused = $state(false);

  onMount(() => {
    const tick = () => { if (!paused) now = Date.now(); };
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  });

  // Before the clock starts the cards hold dashes, so the page keeps its height when it does.
  const v = $derived(now === null ? { s: '—', ms: '—', isoUtc: '—', isoLocal: '—' } : snapshot(now, tz));
</script>

<div class="grid gap-4">
  <div class="grid gap-3 sm:grid-cols-2">
    <div class="rounded-lg border p-4 sm:p-5 min-w-0 bg-tint border-primary/20">
      <div class="flex items-start justify-between gap-3">
        <p class="text-[13px] font-medium text-fg-2">Seconds since 1970-01-01 UTC</p>
        <CopyButton text={v.s} iconOnly label="Copy seconds" />
      </div>
      <p class="mt-1 font-bold tracking-tight tabular text-primary text-[clamp(1.6rem,5vw,2.1rem)] leading-tight break-all">{v.s}</p>
    </div>
    <div class="rounded-lg border p-4 sm:p-5 min-w-0 bg-surface border-line">
      <div class="flex items-start justify-between gap-3">
        <p class="text-[13px] font-medium text-fg-2">Milliseconds</p>
        <CopyButton text={v.ms} iconOnly label="Copy milliseconds" />
      </div>
      <p class="mt-1 font-bold tracking-tight tabular text-[clamp(1.6rem,5vw,2.1rem)] leading-tight break-all">{v.ms}</p>
    </div>
  </div>
  <div>
    <button type="button" class="btn btn-secondary" onclick={() => (paused = !paused)} aria-pressed={paused}>
      <span class="text-[18px] flex">{@html paused ? iPlay : iPause}</span><span>{paused ? 'Resume' : 'Pause'}</span>
    </button>
    {#if paused}<span class="ml-3 text-sm text-fg-2" role="status">Paused: the values above are frozen so you can copy them.</span>{/if}
  </div>
  <CopyRows title="Now as ISO 8601" rows={[
    { label: 'UTC', value: v.isoUtc },
    { label: `Local (${tz})`, value: v.isoLocal },
  ]} />
</div>

