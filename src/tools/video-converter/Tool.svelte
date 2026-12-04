<script lang="ts">
  import Lazy from '../video-inspector/Lazy.svelte';
  import type { Focus } from './logic';
  let props: { slug: string; focus?: Focus } = $props();
  const what: Record<Focus, string> = {
    '': 'convert it to WebM (or MP4 where your browser can record it), with optional trim, crop, rotation, resize and speed',
    trim: 'cut it to a start and end time',
    crop: 'crop it to 1:1, 9:16, 16:9 or your own area',
    resize: 'scale it to 1080p, 720p, 480p or a custom width',
    compress: 'shrink the file with a lower bitrate and, if you like, a smaller picture',
    rotate: 'turn it by 90° or 180°, or mirror it',
    speed: 'speed it up to 4× or slow it down to 0.25×',
    mute: 'remove its sound and keep the picture',
  };
</script>

<Lazy load={() => import('./Editor.svelte')} {props} title="No video chosen yet"
  empty="Choose a video to {what[props.focus ?? '']}."
  side="The video is played into a canvas in this tab and recorded again by your browser’s own encoder, so processing takes as long as the result plays. Nothing is uploaded." />
