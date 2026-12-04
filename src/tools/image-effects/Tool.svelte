<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { effectState } from './effects';

  // Presets pass `effect` and get that effect only; the engine page offers all of them.
  let { slug, effect = '', blurb = '' }: { slug: string; effect?: string; blurb?: string } = $props();
  // svelte-ignore state_referenced_locally
  const s = toolState(slug, effectState(effect || 'filter'));
  // svelte-ignore state_referenced_locally
  const only = effect ? [effect] : [];
</script>

<Shell label="Image" hint="PNG, JPEG, WebP, GIF, BMP, AVIF or SVG, up to 50 megapixels." load={() => import('./View.svelte')} view={{ s, only }}
  empty="{blurb ? `${blurb} ` : ''}Choose an image: the preview updates as you change the options, and the full-size result is made in a background worker. The image never leaves this tab." />
