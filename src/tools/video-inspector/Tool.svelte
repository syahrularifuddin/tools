<script lang="ts">
  import Lazy from './Lazy.svelte';
  let props: { slug: string } = $props();
</script>

<Lazy load={() => import('./Editor.svelte')} {props} title="No video opened yet"
  empty="Choose a video to see its length, resolution, aspect ratio, frame rate, bitrate and the codecs of its video and audio tracks."
  side="The file is read in this tab by your browser’s own player and a small container reader. Nothing is uploaded." />
