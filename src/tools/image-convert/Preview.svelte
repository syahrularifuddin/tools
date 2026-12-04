<script lang="ts">
  // Draws an in-memory image onto a canvas (no object URL, so no request of any kind).
  // The preview is capped at 1600 px on the long side; the file itself is untouched.
  import { loadBitmap } from '../../lib/files';
  let { blob, label, class: cls = '' }: { blob: Blob | null; label: string; class?: string } = $props();
  let canvas: HTMLCanvasElement;
  let failed = $state(false);

  $effect(() => {
    const b = blob;
    let live = true;
    failed = false;
    if (!b) { canvas.width = 0; return; }
    loadBitmap(b).then((bmp) => {
      if (live) {
        const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
        canvas.width = Math.max(1, Math.round(bmp.width * k));
        canvas.height = Math.max(1, Math.round(bmp.height * k));
        const ctx = canvas.getContext('2d');
        if (ctx) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height); }
      }
      bmp.close();
    }, () => { if (live) failed = true; });
    return () => { live = false; };
  });
</script>

<div role="img" aria-label={label} class="max-w-full"><canvas bind:this={canvas} class="{cls} {failed ? 'hidden' : ''}"></canvas></div>
{#if failed}<p class="text-sm text-fg-2 p-4">No preview for this file in your browser.</p>{/if}
