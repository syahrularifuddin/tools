<script lang="ts">
  import Lazy from '../audio-editor/Lazy.svelte';
  let { slug }: { slug: string } = $props();
  const empty = 'Open an audio file to see its frequencies over time: time runs left to right, pitch goes up, and brighter colours are louder. Everything is computed in this tab.';
</script>

<Lazy load={() => import('./Editor.svelte')} props={{ slug, empty }} {empty} />
