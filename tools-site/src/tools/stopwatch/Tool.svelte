<script lang="ts">
  import { onMount } from 'svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { iPlay, iPause, iFlag, iRefresh } from '../../lib/icons';
  import { keepAwake } from '../countdown-timer/device';
  import { formatStopwatch, elapsed, lapRows, lapsText } from './logic';

  let { slug }: { slug: string } = $props();
  // Nothing to configure; the shell's Reset resets the stopwatch.
  toolState(slug, {}, () => reset());

  let banked = $state(0);
  let startedAt = $state<number | null>(null);
  let now = $state(0);
  let splits = $state<number[]>([]);
  const running = $derived(startedAt !== null);
  const total = $derived(elapsed(banked, startedAt, now));
  const rows = $derived(lapRows(splits).reverse());
  const current = $derived(total - (splits.at(-1) ?? 0));

  function toggle() {
    const t = Date.now();
    if (startedAt === null) { startedAt = t; now = t; }
    else { banked = elapsed(banked, startedAt, t); now = t; startedAt = null; }
  }
  function lap() {
    if (startedAt === null) return;
    now = Date.now();
    splits = [...splits, elapsed(banked, startedAt, now)];
  }
  function reset() {
    if (startedAt !== null) return;
    banked = 0;
    splits = [];
  }

  // Redraw every frame while running; the time itself comes from Date.now(), so a throttled
  // background tab shows the right value as soon as it's visible again.
  $effect(() => {
    if (!running) return;
    let raf = 0;
    const loop = () => { now = Date.now(); raf = requestAnimationFrame(loop); };
    loop();
    return () => cancelAnimationFrame(raf);
  });
  $effect(() => { if (running) return keepAwake(); });

  onMount(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      // Leave typing, and Space on a focused button or link, to the browser.
      if (el?.closest('input, textarea, select, button, a, [contenteditable=""], [contenteditable="true"], [role="dialog"]')) return;
      if (e.code === 'Space') { e.preventDefault(); toggle(); }
      else if (e.key === 'l' || e.key === 'L') lap();
      else if (e.key === 'r' || e.key === 'R') reset();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="card p-5 sm:p-8 grid gap-6 bg-tint border-primary/20 text-center">
    <div role="timer" aria-label="Elapsed time" class="font-bold tabular tracking-tight text-primary leading-none text-[clamp(2.75rem,13vw,5.5rem)]">{formatStopwatch(total)}</div>
    {#if splits.length}<p class="-mt-3 text-sm text-fg-2 tabular">Lap {splits.length + 1}: {formatStopwatch(current)}</p>{/if}
    <div class="grid grid-cols-3 gap-2 max-w-md w-full mx-auto">
      <button type="button" class="btn btn-ghost" onclick={reset} disabled={running || (!banked && !splits.length)}>
        <span class="text-[18px] flex">{@html iRefresh}</span>Reset
      </button>
      <button type="button" class="btn btn-primary" onclick={toggle}>
        <span class="text-[18px] flex">{@html running ? iPause : iPlay}</span>{running ? 'Stop' : banked ? 'Resume' : 'Start'}
      </button>
      <button type="button" class="btn btn-ghost" onclick={lap} disabled={!running}>
        <span class="text-[18px] flex">{@html iFlag}</span>Lap
      </button>
    </div>
    <p class="text-[13px] text-fg-2">
      Keys: <kbd class="kbd">Space</kbd> start/stop · <kbd class="kbd">L</kbd> lap · <kbd class="kbd">R</kbd> reset
    </p>
    <p class="sr-only" aria-live="polite">{running ? 'Running' : banked ? `Stopped at ${formatStopwatch(total)}` : ''}</p>
  </div>

  <div class="card min-w-0">
    <div class="flex items-center justify-between gap-3 px-5 min-h-14 border-b border-line">
      <h2 class="font-semibold text-sm">Laps</h2>
      <CopyButton text={splits.length ? lapsText(splits) : ''} label="Copy laps" small />
    </div>
    {#if rows.length}
      <div class="max-h-[28rem] overflow-auto">
        <table class="w-full text-sm">
          <thead class="sticky top-0 bg-subtle text-fg-2 text-[13px]">
            <tr><th scope="col" class="text-left font-medium px-5 py-2">Lap</th><th scope="col" class="text-right font-medium px-3 py-2">Lap time</th><th scope="col" class="text-right font-medium px-5 py-2">Total</th></tr>
          </thead>
          <tbody>
            {#each rows as r (r.n)}
              <tr class="border-t border-line {r.tag === 'fastest' ? 'text-success' : r.tag === 'slowest' ? 'text-danger' : ''}">
                <td class="px-5 py-2">{r.n}{#if r.tag}<span class="ml-2 text-[12px] font-medium">{r.tag}</span>{/if}</td>
                <td class="px-3 py-2 text-right tabular">{formatStopwatch(r.lap)}</td>
                <td class="px-5 py-2 text-right tabular">{formatStopwatch(r.split)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <p class="px-5 py-6 text-sm text-fg-2">Press Lap while running to record split times. The fastest and slowest laps are highlighted.</p>
    {/if}
  </div>
</div>
