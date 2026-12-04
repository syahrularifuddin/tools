<script lang="ts">
  // The result of an audio tool: duration, Play/Stop of the exact samples that will be saved,
  // the WAV sample format, and the download. Encoding happens on Download, in memory (a long file
  // is hundreds of MB), with the writer loaded once there is audio (save.ts), so generator pages
  // don't ship it up front. Playback goes
  // through Web Audio (player.ts: started by the click, limiter in front of the speakers).
  import { onMount } from 'svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import { fmtInt } from '../../lib/num';
  import { iDownload, iPlay, iStop } from '../../lib/icons';
  import { BITS, duration, fmtTime, wavBytes, type Audio, type Bits } from './audio';
  import { closeAudio, playAudio } from './player';

  let { audio, name, bits = $bindable('16'), busy = false, label = 'Result', notes = [], warn = '', empty = 'Open a file to get a WAV to download.' }: {
    audio: Audio | null; name: string; bits?: string; busy?: boolean; label?: string; notes?: string[]; warn?: string; empty?: string;
  } = $props();

  let save = $state.raw<typeof import('./save') | null>(null);
  $effect(() => {
    if (audio && !save) import('./save').then((m) => (save = m)).catch(() => (audioErr = 'Part of this tool failed to load. Reload the page and try again.'));
  });
  const size = $derived(audio ? wavBytes(audio, bits as Bits) : 0);
  function download() {
    if (audio && save) save.downloadBlob(new Blob([save.encodeWav(audio, bits as Bits)], { type: 'audio/wav' }), name);
  }
  const chans = (n: number) => (n === 1 ? 'mono' : n === 2 ? 'stereo' : `${n} channels`);
  const fmtName = $derived(bits === '32f' ? '32-bit float' : `${bits}-bit PCM`);

  let stopFn: (() => void) | null = null;
  let playing = $state(false);
  let audioErr = $state('');
  async function play() {
    if (!audio) return;
    stop();
    try {
      stopFn = await playAudio(audio, () => { playing = false; stopFn = null; });
      playing = true; audioErr = '';
    } catch { audioErr = 'Audio could not start in this browser.'; }
  }
  function stop() { stopFn?.(); stopFn = null; playing = false; }
  // A new result replaces what is playing.
  $effect(() => { void audio; return stop; });
  onMount(() => {
    const off = () => { stop(); closeAudio(); };
    window.addEventListener('pagehide', off);
    // Only our own playback stops on unmount; the tool owns the shared context (it may still be playing).
    return () => { window.removeEventListener('pagehide', off); stop(); };
  });
</script>

<div class="card p-5 grid gap-4 min-w-0">
  {#if audio}
    <ResultCard {label} tone="primary" value={fmtTime(duration(audio))} copy={null}
      sub="{name}{save ? ` · ${save.fmtBytes(size)}` : ''} · WAV, {fmtName}, {fmtInt(audio.rate)} Hz, {chans(audio.channels.length)}" />
    {#each notes as n (n)}<p class="text-[13px] text-fg-2">{n}</p>{/each}
    {#if warn}<p class="text-[13px] text-danger" role="status">{warn}</p>{/if}
  {/if}
  <Segmented label="WAV format" bind:value={bits} options={BITS} />
  <div class="grid grid-cols-2 gap-3">
    {#if playing}
      <button type="button" class="btn btn-secondary" onclick={stop}><span class="text-[18px] flex">{@html iStop}</span>Stop</button>
    {:else}
      <button type="button" class="btn btn-secondary" disabled={!audio || busy} onclick={play}><span class="text-[18px] flex">{@html iPlay}</span>Play result</button>
    {/if}
    <button type="button" class="btn btn-primary" disabled={!audio || !save || busy} onclick={download}>
      <span class="text-[18px] flex">{@html iDownload}</span>Download WAV
    </button>
  </div>
  <p class="text-[13px] text-fg-3" aria-live="polite">{audioErr || (busy ? 'Working…' : audio && save ? '16-bit plays everywhere; 24-bit and 32-bit float keep more detail for editing.' : audio ? '' : empty)}</p>
</div>
