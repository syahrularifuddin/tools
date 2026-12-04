<script lang="ts">
  import Lazy from '../video-inspector/Lazy.svelte';
  let props: { slug: string } = $props();
</script>

<Lazy load={() => import('./Editor.svelte')} {props} title="No video chosen yet"
  empty="Choose a video, then pick the part you want (up to 20 seconds), the frame rate and the width, and make an animated GIF."
  side="Frames are taken and encoded into a GIF in this tab. Nothing is uploaded." />
