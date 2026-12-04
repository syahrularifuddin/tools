<script lang="ts">
  // Slides mode: one page at a time, fitted to the stage; full screen on request.
  import { onMount } from 'svelte';
  import PdfOpen from './PdfOpen.svelte';
  import { renderPage, pageSize, destroy, errorMessage, type Opened, type PdfDoc } from './pdfjs';
  import { fitScale } from './logic';

  let { slug, initial = [] }: { slug: string; initial?: File[] } = $props();

  let doc = $state.raw<PdfDoc | null>(null);
  let page = $state(1);
  let dims = $state({ width: 0, height: 0 });
  let boxW = $state(0);
  let boxH = $state(0);
  let full = $state(false);
  let error = $state('');
  let cv = $state<HTMLCanvasElement>();
  let stage: HTMLDivElement;

  const total = $derived(doc?.numPages ?? 0);
  const scale = $derived(fitScale(dims.width, dims.height, boxW, boxH, 'page'));

  function onclear() {
    const old = doc; doc = null; error = ''; destroy(old);
  }
  function onopen(o: Opened) {
    const old = doc;
    doc = o.doc; page = 1; error = '';
    destroy(old);
  }
  function go(n: number) { if (total) page = Math.min(total, Math.max(1, n)); }

  async function toggleFull() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch { error = 'Full screen is not available here; the slides still work in the page.'; }
  }

  onMount(() => {
    const sync = () => (full = document.fullscreenElement === stage);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  });

  $effect(() => {
    const d = doc, n = page;
    if (!d) return;
    pageSize(d, n).then((sz) => { if (d === doc && n === page) dims = sz; }).catch(() => {});
  });

  let chain: Promise<unknown> = Promise.resolve();
  let seq = 0;
  $effect(() => {
    const d = doc, n = page, sc = scale, c = cv;
    if (!d || !c || !dims.width || !(sc > 0)) return;
    const id = ++seq;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    chain = chain.then(async () => {
      if (id !== seq) return;
      try { await renderPage(d, n, sc * dpr, { canvas: c }); } catch (e) { if (id === seq) error = errorMessage(e); }
    });
  });

  function onkey(e: KeyboardEvent) {
    if (!doc || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
    if (t !== document.body && !stage.contains(t)) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Enter') go(page + 1);
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') go(page - 1);
    else if (k === 'Home') go(1);
    else if (k === 'End') go(total);
    else if (k === 'f' || k === 'F') toggleFull();
    else return;
    e.preventDefault();
  }
</script>

<svelte:window onkeydown={onkey} />

<div class="grid gap-4">
  <div class="card p-5 grid gap-4">
    <PdfOpen {initial} {onopen} {onclear} label="Slides (PDF)" />
    {#if !doc}
      <p class="text-sm text-fg-2">Open a PDF exported from your slides. Each page becomes a slide fitted to the screen. Click the right or left half, or use <span class="kbd">→</span> <span class="kbd">Space</span> and <span class="kbd">←</span>; <span class="kbd">F</span> toggles full screen. Nothing is uploaded.</p>
    {/if}
  </div>

  {#if doc}
    <div class="flex flex-wrap items-center gap-2">
      <button type="button" class="btn btn-primary btn-sm" onclick={toggleFull}>{full ? 'Exit full screen' : 'Full screen'}</button>
      <button type="button" class="btn btn-secondary btn-sm" onclick={() => go(1)} disabled={page <= 1}>First slide</button>
      <span class="text-sm text-fg-2 tabular" aria-live="polite">Slide {page} of {total}</span>
      <span class="text-xs text-fg-3 hidden sm:inline">Keys: → Space next, ← back, F full screen, Esc to leave.</span>
    </div>
    {#if error}<p class="hint-error" role="alert">{error}</p>{/if}
  {/if}

  <div bind:this={stage} id="{slug}-stage"
    class="relative overflow-hidden rounded-lg bg-subtle {doc ? '' : 'hidden'} {full ? 'flex items-center justify-center' : 'h-[60vh] sm:h-[72vh] flex items-center justify-center'}"
    bind:clientWidth={boxW} bind:clientHeight={boxH}>
    <canvas bind:this={cv} role="img" aria-label="Slide {page} of {total}" class="bg-surface shadow-card"
      style:width="{dims.width * scale}px" style:height="{dims.height * scale}px"></canvas>
    <button type="button" class="absolute inset-y-0 left-0 w-1/3 opacity-0 focus-visible:opacity-100 cursor-w-resize" aria-label="Previous slide" onclick={() => go(page - 1)}></button>
    <button type="button" class="absolute inset-y-0 right-0 w-2/3 opacity-0 focus-visible:opacity-100 cursor-e-resize" aria-label="Next slide" onclick={() => go(page + 1)}></button>
    {#if full}<span class="absolute bottom-3 right-4 text-sm text-fg-2 tabular" aria-hidden="true">{page} / {total}</span>{/if}
  </div>
</div>
