<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  // mode: 'vertical' | 'horizontal' | 'grid' start the layout chooser there; 'sheet' is the contact sheet.
  let { slug, mode = 'vertical' }: { slug: string; mode?: string } = $props();
  const sheet = mode === 'sheet';
  const s = toolState(slug, {
    layout: sheet ? 'sheet' : mode, match: true, align: 'center', cols: sheet ? '4' : '2', fit: 'contain', cell: '240', labels: true,
    gap: sheet ? 16 : 0, pad: sheet ? 24 : 0, background: '#ffffff', transparent: false, format: 'png',
  });
  const base = sheet ? 'contact-sheet' : slug.startsWith('screenshot-stitch') ? 'stitched' : 'combined';
</script>

<Shell label="Images" multiple hint="PNG, JPEG, WebP, GIF, BMP, AVIF or SVG. Choose several at once." load={() => import('./View.svelte')} view={{ s, sheet, base }}
  empty={sheet ? 'Choose a set of photos to lay them out as labelled thumbnails on one sheet, ready to print or share as a single PNG or JPEG.'
    : mode === 'horizontal' ? 'Choose two or more screenshots to join them side by side into one image. Reorder them after choosing.'
    : mode === 'grid' ? 'Choose images to place them in a grid with even cells.'
    : 'Choose two or more images to join them into one: top to bottom, side by side or as a grid. Reorder them after choosing.'} />
