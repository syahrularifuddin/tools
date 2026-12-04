<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  let { slug }: { slug: string } = $props();
  // svelte-ignore state_referenced_locally
  const s = toolState(slug, { cols: 80, ramp: 'standard', custom: ' .:oO8@', invert: false, color: false });
</script>

<Shell label="Image" hint="Photos, logos and high-contrast drawings work best." load={() => import('./View.svelte')} view={{ s }}
  empty="Choose an image to redraw it with text characters: plain ASCII to paste anywhere, or coloured characters as an HTML page. Width, character set and light-on-dark are adjustable. Nothing is uploaded." />
