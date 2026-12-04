<script lang="ts">
  import Lazy from '../video-inspector/Lazy.svelte';
  let props: { slug: string; mode?: 'frames' | 'grid' } = $props();
  const grid = $derived(props.mode === 'grid');
</script>

<Lazy load={() => import('./Editor.svelte')} {props} title="No video chosen yet"
  empty={grid ? 'Choose a video to lay out evenly spaced thumbnails, with timestamps, on one image: a quick overview of the whole video.' : 'Choose a video to save still frames as PNG or JPEG: evenly spaced, one every few seconds, or at the exact times you type.'}
  side="Frames are drawn from the video on a canvas in this tab. Nothing is uploaded." />
