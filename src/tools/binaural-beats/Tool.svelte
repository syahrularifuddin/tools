<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { iPlay, iStop } from '../../lib/icons';
  import { percentToGain } from '../tone-generator/logic';
  import { output, fadeStop, track, closeAudio } from '../audio-editor/player';
  import Output from '../audio-editor/Output.svelte';
  import type { Audio } from '../audio-editor/logic';
  import { LIMITS, band, earFreqs, fileName, generateBinaural, validate } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { carrier: '200', beat: '10', volume: '40', minutes: '1', bits: '16' }, () => stop());

  const carrier = $derived(parseNum(s.carrier));
  const beat = $derived(parseNum(s.beat));
  const gain = $derived(percentToGain(parseNum(s.volume)));
  const error = $derived(validate(carrier, beat));
  const ears = $derived(error ? null : earFreqs(carrier, beat));
  const b = $derived(error ? null : band(beat));
  const minutes = $derived(parseNum(s.minutes));
  const minutesOk = $derived(minutes > 0 && minutes <= LIMITS.maxWavSec / 60);

  // Live playback: one oscillator per ear through a channel merger.
  let live: { ctx: AudioContext; l: OscillatorNode; r: OscillatorNode; amp: GainNode; untrack: () => void } | null = null;
  let playing = $state(false);
  let audioErr = $state('');

  async function play() {
    if (!ears) return;
    stop();
    try {
      const { ctx, out } = await output();
      const t = ctx.currentTime;
      const merger = ctx.createChannelMerger(2);
      const l = ctx.createOscillator(), r = ctx.createOscillator(), amp = ctx.createGain();
      l.frequency.value = ears.left; r.frequency.value = ears.right;
      l.connect(merger, 0, 0); r.connect(merger, 0, 1);
      amp.gain.setValueAtTime(0, t);
      amp.gain.setTargetAtTime(gain, t, 0.03);
      merger.connect(amp).connect(out);
      l.start(t); r.start(t);
      live = { ctx, l, r, amp, untrack: track(() => stop()) };
      playing = true; audioErr = '';
    } catch {
      audioErr = 'Audio could not start in this browser.'; playing = false;
    }
  }
  function stop() {
    const x = live;
    live = null; playing = false;
    if (!x) return;
    x.untrack();
    fadeStop(x.ctx, x.amp, [x.l, x.r]);
  }

  // Changes while playing glide instead of jumping.
  $effect(() => {
    const e = ears, g = gain;
    if (!live || !e) return;
    const t = live.ctx.currentTime;
    live.l.frequency.setTargetAtTime(e.left, t, 0.05);
    live.r.frequency.setTargetAtTime(e.right, t, 0.05);
    live.amp.gain.setTargetAtTime(g, t, 0.05);
  });

  // WAV export only on request: up to 10 minutes of stereo is a lot to build on every keystroke.
  let made = $state.raw<{ key: string; audio: Audio } | null>(null);
  const key = $derived(`${carrier}|${beat}|${gain}|${minutes}`);
  const wav = $derived(made && made.key === key ? made.audio : null);
  function makeWav() {
    if (error || !minutesOk) return;
    made = { key, audio: generateBinaural(carrier, beat, minutes * 60, 44100, gain) };
  }

  onMount(() => {
    const off = () => { stop(); closeAudio(); };
    window.addEventListener('pagehide', off);
    return () => { window.removeEventListener('pagehide', off); off(); };
  });

  const hz = (f: number) => `${fmt(f, { max: 2 })} Hz`;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Carrier frequency" bind:value={s.carrier} suffix="Hz" min={LIMITS.minCarrier} max={LIMITS.maxCarrier} hint="The pitch you hear. 100–500 Hz works best." />
    <NumberInput label="Beat frequency" bind:value={s.beat} suffix="Hz" min={LIMITS.minBeat} max={LIMITS.maxBeat} hint="The difference between the ears." />
    <div>
      <label class="label" for="bb-vol">Volume <span class="text-fg-3 font-normal">({Math.round(parseNum(s.volume) || 0)} %)</span></label>
      <input id="bb-vol" type="range" min="0" max="100" step="1" bind:value={s.volume} class="w-full accent-primary" />
    </div>
    <p class="hint">Use headphones: each ear must hear only its own tone. Through speakers the two tones mix into an ordinary beating sound.</p>
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-3 bg-tint border-primary/20">
      {#if ears && b}
        <div class="grid grid-cols-2 gap-3">
          <div><p class="text-[13px] font-medium text-fg-2">Left ear</p><p class="text-2xl font-bold text-primary tabular">{hz(ears.left)}</p></div>
          <div><p class="text-[13px] font-medium text-fg-2">Right ear</p><p class="text-2xl font-bold text-primary tabular">{hz(ears.right)}</p></div>
        </div>
        <p class="text-sm text-fg-2">Beat {hz(beat)}: in the <strong>{b.name}</strong> range ({b.range}) by the usual EEG band names.</p>
      {:else}
        <p class="text-fg-2" role="status">{error}</p>
      {/if}
      {#if playing}
        <button type="button" class="btn btn-primary" onclick={stop}><span class="text-[18px] flex">{@html iStop}</span>Stop</button>
      {:else}
        <button type="button" class="btn btn-primary" onclick={play} disabled={!ears}><span class="text-[18px] flex">{@html iPlay}</span>Play beats</button>
      {/if}
      <p class="text-[13px] text-fg-2" aria-live="polite">{audioErr || (playing ? 'Playing. Changes glide in while it plays.' : 'Starts quietly; volume is capped at a safe level. Informational only, not medical advice.')}</p>
    </div>

    <div class="card p-5 grid gap-3">
      <NumberInput label="WAV length" bind:value={s.minutes} suffix="min" min={0.1} max={LIMITS.maxWavSec / 60} hint="Up to 10 minutes. Loop it in your player for longer sessions." />
      <button type="button" class="btn btn-secondary" onclick={makeWav} disabled={!!error || !minutesOk}>Create WAV</button>
    </div>
    <Output audio={wav} name={error ? 'binaural.wav' : fileName(carrier, beat)} bind:bits={s.bits} label="Binaural WAV" empty="Press Create WAV to build the file for the current settings." />
  </div>
</div>
