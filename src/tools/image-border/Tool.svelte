<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { defaults, type Mode } from './logic';

  // border: frame + padding + shadow; rounded: corners only; circle: round crop; avatar: profile picture.
  let { slug, mode = 'border' }: { slug: string; mode?: Mode } = $props();
  const s = toolState(slug, defaults(mode));
  const empty = mode === 'border' ? 'Choose one or more images to add a border, padding and a soft shadow. The same frame is applied to each.'
    : mode === 'rounded' ? 'Choose one or more images to round their corners. The corners become transparent (PNG) or a colour you pick.'
    : mode === 'circle' ? 'Choose one or more images to cut a circle from the middle. Zoom and move the circle to frame a face; the outside becomes transparent.'
    : 'Choose a photo to make a square or round profile picture. Zoom in and move the frame with the sliders; download it at the size you need.';
</script>

<Shell label={mode === 'avatar' ? 'Image' : 'Images'} multiple={mode !== 'avatar'} hint="PNG, JPEG, WebP, GIF, BMP, AVIF or SVG." {empty}
  load={() => import('./View.svelte')} view={{ s, mode, empty }} />
