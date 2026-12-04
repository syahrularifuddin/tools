<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { defaults } from './state';

  let { slug }: { slug: string } = $props();
  // svelte-ignore state_referenced_locally
  const s = toolState(slug, defaults());
</script>

<Shell label="Image" hint="PNG, JPEG, WebP, GIF, BMP, AVIF or SVG, up to 50 megapixels." load={() => import('./View.svelte')} view={{ s }}
  empty="Choose a photo to crop, rotate, adjust the light and colour, add a filter, or mark it up with text, shapes and freehand drawing. Every step can be undone, and the photo never leaves this tab." />
