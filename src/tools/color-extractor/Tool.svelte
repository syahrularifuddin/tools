<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  import { toolState } from '../../lib/tool-state.svelte';

  let { slug, focus = '' }: { slug: string; focus?: string } = $props();
  // svelte-ignore state_referenced_locally
  const code = focus === 'code';
  // svelte-ignore state_referenced_locally
  const s = toolState(slug, { count: code ? 5 : 6, sort: code ? 'light' : 'share', format: 'css', name: code ? 'brand' : 'color' });
</script>

<Shell label="Image" hint="A photo, logo, screenshot or artwork." load={() => import('./View.svelte')} view={{ s }}
  empty={code
    ? 'Choose an image to turn its main colours into a ready-to-paste palette: CSS custom properties, SCSS variables, a Tailwind @theme block or JSON. The image stays in this tab.'
    : 'Choose an image to find its dominant colours, with how much of the picture each one covers and its HEX, RGB and HSL values to copy. The image stays in this tab.'} />
