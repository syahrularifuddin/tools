<script lang="ts">
  // One page thumbnail, rendered only once it scrolls into view.
  import { onMount } from 'svelte';
  import { renderPage, pageSize, type PdfDoc } from './pdfjs';

  let { doc, n, current, onpick }: { doc: PdfDoc; n: number; current: boolean; onpick: (n: number) => void } = $props();
  let cv: HTMLCanvasElement;
  let btn: HTMLButtonElement;
  let done = $state(false);

  onMount(() => {
    const io = new IntersectionObserver(async (entries) => {
      if (!entries.some((e) => e.isIntersecting) || done) return;
      io.disconnect();
      try {
        const { width } = await pageSize(doc, n);
        await renderPage(doc, n, 200 / width, { canvas: cv }); // ~100 CSS px wide at 2x
        done = true;
      } catch { /* the document was replaced or closed meanwhile */ }
    }, { rootMargin: '200px' });
    io.observe(btn);
    return () => io.disconnect();
  });

  $effect(() => { if (current) btn.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
</script>

<button bind:this={btn} type="button" onclick={() => onpick(n)} aria-label="Page {n}" aria-current={current ? 'page' : undefined}
  class="shrink-0 grid gap-1 justify-items-center rounded-md p-1.5 text-xs text-fg-2 hover:bg-subtle {current ? 'bg-tint text-primary font-medium' : ''}">
  <canvas bind:this={cv} width="100" height="141" class="w-[100px] h-auto border border-line bg-surface {done ? '' : 'animate-pulse'}"></canvas>
  <span aria-hidden="true">{n}</span>
</button>
