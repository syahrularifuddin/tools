<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { defaults } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, defaults());
  const empty = "Choose one or more photos to resize them to a platform's exact size: cropped to fill it, or fitted whole with bars or a blurred copy of the photo behind.";
</script>

<Shell label="Images" multiple hint="PNG, JPEG, WebP, GIF, BMP, AVIF or SVG." {empty}
  load={() => import('./View.svelte')} view={{ s, empty }} />
