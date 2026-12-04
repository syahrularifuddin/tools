<script lang="ts" module>
  export type Op = 'edit' | 'trim' | 'volume' | 'fade' | 'reverse' | 'normalize' | 'silence' | 'channels' | 'speed' | 'convert';
</script>

<script lang="ts">
  import Lazy from './Lazy.svelte';
  let { slug, op = 'edit' }: { slug: string; op?: Op } = $props();
  const empty: Record<Op, string> = {
    edit: 'Open an audio file to trim it, change the volume, fade, normalize, remove silences, change speed or channels, and save it as WAV.',
    trim: 'Open an audio file, then drag across the waveform (or type the times) to choose the part to keep or remove.',
    volume: 'Open an audio file to make it louder or quieter by a number of decibels.',
    fade: 'Open an audio file to fade it in at the start and out at the end.',
    reverse: 'Open an audio file to play it backwards.',
    normalize: 'Open an audio file to bring its loudest peak (or its average level) to a target.',
    silence: 'Open an audio file to cut out long pauses and silent starts and ends.',
    channels: 'Open a stereo file to mix it to mono, keep one side, or swap left and right.',
    speed: 'Open an audio file to play it faster or slower, like a tape: the pitch changes with the speed.',
    convert: 'Open any audio file your browser can play (MP3, OGG, FLAC, M4A, WebM…) and save it as WAV.',
  };
</script>

<Lazy load={() => import('./Editor.svelte')} props={{ slug, op, empty: empty[op] }} empty={empty[op]} />
