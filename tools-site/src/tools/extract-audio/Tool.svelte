<script lang="ts">
  import Lazy from '../video-inspector/Lazy.svelte';
  let props: { slug: string } = $props();
</script>

<Lazy load={() => import('./Editor.svelte')} {props} title="No video chosen yet"
  accept="video/*,audio/*,.webm,.mkv,.mp4,.m4v,.mov,.ogv" hint="WebM, MP4, MOV or MKV with a sound track."
  empty="Choose a video to save its sound track as a WAV file you can open in any audio editor."
  side="The sound is decoded by your browser in this tab and written as WAV. Nothing is uploaded." />
