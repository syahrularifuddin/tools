<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { defaults, type Mode } from './state';

  // text: placed text; caption: a bar above/below; meme: top + bottom text; watermark: text or logo, once or tiled.
  let { slug, mode = 'text' }: { slug: string; mode?: Mode } = $props();
  const s = toolState(slug, defaults(mode));
  const empty = mode === 'caption' ? 'Choose one or more images to add a caption bar above or below each. The text wraps to the image width.'
    : mode === 'meme' ? 'Choose a picture, then type the top and bottom lines. Long lines shrink to fit.'
    : mode === 'watermark' ? 'Choose one or more images to stamp with your name or logo, in a corner or tiled across. All of them get the same mark.'
    : 'Choose one or more images, then type your text and place it with the position menu or the sliders.';
</script>

<Shell label={mode === 'meme' ? 'Image' : 'Images'} multiple={mode !== 'meme'} hint="PNG, JPEG, WebP, GIF, BMP, AVIF or SVG." {empty}
  load={() => import('./View.svelte')} view={{ s, mode, empty }} />
