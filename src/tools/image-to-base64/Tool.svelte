<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { kind: 'uri' });
</script>

<Shell label="Image" hint="Small images work best: icons, logos, placeholders." load={() => import('./View.svelte')} view={{ s }}
  empty="Choose an image to get it as Base64 text: a data URI, a CSS background, an HTML <img> tag, Markdown or JSON. It's encoded in this tab; nothing is uploaded." />
