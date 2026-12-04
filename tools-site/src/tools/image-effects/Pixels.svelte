<script lang="ts">
  // Draws in-memory pixels on a canvas (no object URL). Decorative: wrap it in a labelled role="img".
  import type { Img } from './ops';
  import { toImageData } from './canvas';
  let { img, class: cls = '', style = '' }: { img: Img | null; class?: string; style?: string } = $props();
  let canvas: HTMLCanvasElement;
  $effect(() => {
    const d = img;
    if (!d) { canvas.width = 0; return; }
    canvas.width = d.width; canvas.height = d.height;
    canvas.getContext('2d')?.putImageData(toImageData(d), 0, 0);
  });
</script>

<canvas bind:this={canvas} class={cls} {style} aria-hidden="true"></canvas>
