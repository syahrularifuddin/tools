<script lang="ts">
  // Waveform of in-memory audio as an SVG (theme colours for free). With `onselect`, dragging across it
  // selects a time range; the Start/End inputs next to it are the keyboard way to do the same.
  import { peaks, duration, fmtTime, type Audio } from './logic';

  let { audio, start = 0, end = 0, onselect, label = 'Waveform of the audio' }: {
    audio: Audio; start?: number; end?: number; onselect?: (start: number, end: number) => void; label?: string;
  } = $props();

  const W = 800, H = 120;
  const dur = $derived(duration(audio));
  const d = $derived.by(() => {
    const p = peaks(audio, W);
    let out = '';
    for (let c = 0; c < W; c++) {
      let y1 = ((1 - Math.min(1, p[c * 2 + 1])) * H) / 2, y2 = ((1 - Math.max(-1, p[c * 2])) * H) / 2;
      if (y2 - y1 < 1) { const m = (y1 + y2) / 2; y1 = m - 0.5; y2 = m + 0.5; }
      out += `M${c + 0.5} ${y1.toFixed(1)}V${y2.toFixed(1)}`;
    }
    return out;
  });
  const sel = $derived(onselect && dur > 0 && end > start ? { x: (start / dur) * W, w: ((Math.min(end, dur) - start) / dur) * W } : null);

  let anchor: number | null = null;
  const at = (e: PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * dur;
  };
</script>

<div class="grid gap-1 min-w-0">
  <div role="presentation" class="rounded-md bg-subtle border border-line overflow-hidden touch-none {onselect ? 'cursor-crosshair' : ''}"
    onpointerdown={(e) => { if (!onselect) return; anchor = at(e); e.currentTarget.setPointerCapture(e.pointerId); }}
    onpointermove={(e) => { if (anchor === null || !onselect) return; const t = at(e); onselect(Math.min(anchor, t), Math.max(anchor, t)); }}
    onpointerup={() => (anchor = null)} onpointercancel={() => (anchor = null)}>
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="none" class="block w-full h-28 sm:h-32" role="img" aria-label={label}>
      {#if sel}<rect x={sel.x} y="0" width={Math.max(1, sel.w)} height={H} class="fill-primary/15" />{/if}
      <line x1="0" x2={W} y1={H / 2} y2={H / 2} class="stroke-line-strong" stroke-width="1" vector-effect="non-scaling-stroke" />
      <path {d} class="stroke-primary" stroke-width="1" fill="none" />
      {#if sel}
        <line x1={sel.x} x2={sel.x} y1="0" y2={H} class="stroke-primary" stroke-width="2" vector-effect="non-scaling-stroke" />
        <line x1={sel.x + sel.w} x2={sel.x + sel.w} y1="0" y2={H} class="stroke-primary" stroke-width="2" vector-effect="non-scaling-stroke" />
      {/if}
    </svg>
  </div>
  <div class="flex justify-between text-xs text-fg-3 tabular"><span>0:00.00</span>{#if onselect}<span>Drag across the waveform to select</span>{/if}<span>{fmtTime(dur)}</span></div>
</div>
