<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  import { toolState } from '../../lib/tool-state.svelte';

  let { slug, mode = 'solid', whole = false }: { slug: string; mode?: string; whole?: boolean } = $props();
  // svelte-ignore state_referenced_locally
  const s = toolState(slug, { mode, blocks: 4, color: '#000000', whole });
  // svelte-ignore state_referenced_locally
  const suffix = whole ? '-pixelated' : '-redacted';
</script>

<Shell label="Image" hint="PNG, JPEG, WebP, GIF, BMP, AVIF or SVG, up to 50 megapixels." load={() => import('./View.svelte')} view={{ s, suffix }}
  empty={whole
    ? 'Choose an image to pixelate it all, or switch off "Whole image" and draw boxes over just the faces, plates or text to hide. Nothing is uploaded.'
    : 'Choose an image, then draw boxes over faces, names, card numbers or addresses. They are filled, pixelated or blurred so the original pixels are gone from the saved copy, and its metadata is removed. Nothing is uploaded.'} />
