<script lang="ts">
  import Lazy from '../audio-editor/Lazy.svelte';
  let { slug, mode = 'tempo' }: { slug: string; mode?: 'tempo' | 'pitch' } = $props();
  const empty = $derived(mode === 'pitch'
    ? 'Open an audio file to raise or lower its pitch by semitones while keeping its length.'
    : 'Open an audio file to make it faster or slower while keeping its pitch: handy for practice, transcription and podcasts.');
</script>

<Lazy load={() => import('./Editor.svelte')} props={{ slug, mode, empty }} {empty} />
