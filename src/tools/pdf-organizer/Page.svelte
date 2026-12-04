<script lang="ts">
  // One page card in the organiser: a toggle button (selected or not) with a lazily rendered thumbnail.
  import { onMount } from 'svelte';
  import { renderPage, pageSize, type PdfDoc } from '../pdf-viewer/pdfjs';

  let {
    doc, page, rotate, position, selected, id, ontoggle, onkey, ondragstart, ondrop,
  }: {
    doc: PdfDoc; page: number | null; rotate: number; position: number; selected: boolean; id: number;
    ontoggle: (e: MouseEvent) => void; onkey: (e: KeyboardEvent) => void;
    ondragstart: () => void; ondrop: () => void;
  } = $props();
  let cv = $state<HTMLCanvasElement>();
  let btn: HTMLButtonElement;
  let seen = $state(false);
  let done = $state(false);
  let over = $state(false);

  onMount(() => {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { seen = true; io.disconnect(); }
    }, { rootMargin: '300px' });
    io.observe(btn);
    return () => io.disconnect();
  });

  // Re-render when the card scrolls into view or its rotation changes. Renders are chained:
  // pdf.js refuses two renders into one canvas at once; a superseded one is skipped.
  let chain: Promise<unknown> = Promise.resolve();
  $effect(() => {
    const r = rotate, c = cv, d = doc, p = page;
    if (!seen || p === null || !c) return;
    let live = true;
    chain = chain.then(async () => {
      try {
        const { width, height } = await pageSize(d, p);
        const w = r % 180 ? height : width;
        if (live) { await renderPage(d, p, 240 / w, { canvas: c, rotation: r }); done = true; }
      } catch { /* the document was replaced meanwhile */ }
    });
    return () => { live = false; };
  });
</script>

<button bind:this={btn} type="button" data-id={id} draggable="true" aria-pressed={selected}
  aria-label={`Position ${position}, ${page === null ? 'blank page' : `page ${page}`}${rotate ? `, rotated ${rotate}°` : ''}`}
  class="w-full grid gap-1.5 justify-items-center rounded-lg border-2 p-2 text-xs transition-colors
    {selected ? 'border-primary bg-tint' : over ? 'border-primary/60 bg-subtle' : 'border-transparent hover:bg-subtle'}"
  onclick={ontoggle} onkeydown={onkey}
  ondragstart={(e) => { e.dataTransfer?.setData('text/plain', String(id)); ondragstart(); }}
  ondragover={(e) => { e.preventDefault(); over = true; }}
  ondragleave={() => (over = false)}
  ondrop={(e) => { e.preventDefault(); over = false; ondrop(); }}>
  {#if page === null}
    <span class="grid place-items-center w-full aspect-[1/1.414] border border-line bg-surface text-[11px] text-fg-3">Blank</span>
  {:else}
    <canvas bind:this={cv} width="120" height="170" class="w-full h-auto max-h-48 object-contain border border-line bg-surface {done ? '' : 'animate-pulse'}"></canvas>
  {/if}
  <span class="tabular {selected ? 'text-primary font-semibold' : 'text-fg-2'}" aria-hidden="true">
    {position}{#if page !== null && page !== position}<span class="text-fg-3">{` · p. ${page}`}</span>{/if}{#if rotate}<span class="text-fg-3">{` · ${rotate}°`}</span>{/if}
  </span>
</button>
