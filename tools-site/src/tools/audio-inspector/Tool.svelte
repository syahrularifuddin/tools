<script lang="ts">
  import Lazy from '../audio-editor/Lazy.svelte';
  let { slug }: { slug: string } = $props();
  const empty = 'Open an audio file to see its format, length, sample rate and channels, how loud its peaks and average level are, and an estimate of its loudness in LUFS. The file is read here and never uploaded.';
</script>

<Lazy load={() => import('./Editor.svelte')} props={{ slug, empty }} {empty} />
