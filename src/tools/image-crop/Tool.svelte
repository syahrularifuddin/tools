<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { ratio: 'free', custom: '3:2' });
</script>

<Shell label="Image" hint="PNG, JPEG, WebP, GIF, BMP, AVIF or SVG." load={() => import('./View.svelte')} view={{ s }}
  empty="Choose an image, then drag the box or its handles (or type exact pixels) to crop it. The result keeps the original format." />
