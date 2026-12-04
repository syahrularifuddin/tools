<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { rows: '3', cols: '3' });
</script>

<Shell label="Image" hint="PNG, JPEG, WebP, GIF, BMP, AVIF or SVG." load={() => import('./View.svelte')} view={{ s }}
  empty="Choose an image to cut it into a grid of equal tiles, for example a 3 × 3 Instagram grid or a wide panorama for a carousel. All tiles download together as a ZIP." />
