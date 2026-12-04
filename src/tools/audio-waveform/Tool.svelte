<script lang="ts">
  import Lazy from '../audio-editor/Lazy.svelte';
  let { slug }: { slug: string } = $props();
  const empty = 'Open an audio file to draw its waveform as an image for a podcast cover, video or website. Pick the style, size and colours, then save it as SVG or PNG.';
</script>

<Lazy load={() => import('./Editor.svelte')} props={{ slug, empty }} {empty} />
