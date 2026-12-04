<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { iPlay, iStop } from '../../lib/icons';
  import { MIN_HZ, MAX_HZ, noteToFreq, freqToNote, posToFreq, freqToPos, roundFreq, percentToGain } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { wave: 'sine', freq: '440', volume: '40', sweep: false, sweepTo: '2000', sweepSecs: '5' }, () => stop());

  const inRange = (f: number) => Number.isFinite(f) && f >= MIN_HZ && f <= MAX_HZ;
  const freq = $derived(parseNum(s.freq));
  const freqOk = $derived(inRange(freq));
  const to = $derived(parseNum(s.sweepTo));
  const secs = $derived(parseNum(s.sweepSecs));
  const sweepOk = $derived(!s.sweep || (inRange(to) && secs >= 0.1 && secs <= 600));
  const gain = $derived(percentToGain(parseNum(s.volume)));
  const near = $derived(freqOk ? freqToNote(freq) : null);

  // Typing a note name sets the frequency; the field itself is not part of the saved state.
  let note = $state('');
  const noteErr = $derived(note.trim() && noteToFreq(note) === null ? 'Use a note like A4, C#3 or Bb2 (20 Hz–20 kHz)' : '');
  $effect(() => {
    const f = noteToFreq(note);
    if (f !== null) s.freq = String(Math.round(f * 100) / 100);
  });

  let ctx: AudioContext | null = null;
  let osc: OscillatorNode | null = null;
  let amp: GainNode | null = null;
  let playing = $state(false);
  let audioErr = $state('');

  async function play() {
    if (!freqOk || !sweepOk) return;
    try {
      ctx ??= new AudioContext();
      await ctx.resume();
      stop();
      const t = ctx.currentTime;
      osc = ctx.createOscillator();
      amp = ctx.createGain();
      osc.type = s.wave as OscillatorType;
      osc.frequency.setValueAtTime(freq, t);
      if (s.sweep) osc.frequency.exponentialRampToValueAtTime(to, t + secs);
      amp.gain.setValueAtTime(0, t);
      amp.gain.setTargetAtTime(gain, t, 0.015); // ~50 ms fade-in: no click
      osc.connect(amp).connect(ctx.destination);
      osc.start(t);
      playing = true;
      audioErr = '';
    } catch {
      audioErr = 'Audio could not start in this browser.';
      playing = false;
    }
  }

  function stop() {
    if (ctx && osc && amp) {
      const t = ctx.currentTime;
      amp.gain.cancelScheduledValues(t);
      amp.gain.setTargetAtTime(0, t, 0.015);
      osc.stop(t + 0.12);
    }
    osc = amp = null;
    playing = false;
  }

  // Live changes while playing glide instead of jumping.
  $effect(() => {
    const w = s.wave as OscillatorType, f = freq, g = gain, sweeping = s.sweep;
    if (!playing || !ctx || !osc || !amp) return;
    const t = ctx.currentTime;
    osc.type = w;
    amp.gain.setTargetAtTime(g, t, 0.02);
    if (!sweeping && inRange(f)) {
      osc.frequency.cancelScheduledValues(t);
      osc.frequency.setTargetAtTime(f, t, 0.01);
    }
  });

  onMount(() => {
    const off = () => { stop(); ctx?.close(); ctx = null; };
    window.addEventListener('pagehide', off);
    return () => { window.removeEventListener('pagehide', off); off(); };
  });

  const pos = $derived(Math.round(freqToPos(freqOk ? freq : 440) * 1000));
  const waves = [{ value: 'sine', label: 'Sine' }, { value: 'square', label: 'Square' }, { value: 'sawtooth', label: 'Sawtooth' }, { value: 'triangle', label: 'Triangle' }];
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Waveform" bind:value={s.wave} options={waves} />
    <NumberInput label="Frequency" bind:value={s.freq} suffix="Hz" min={MIN_HZ} max={MAX_HZ} />
    <input type="range" min="0" max="1000" step="1" value={pos} aria-label="Frequency, logarithmic slider" aria-valuetext="{fmt(freqOk ? freq : 440)} Hz"
      class="w-full accent-primary" oninput={(e) => (s.freq = String(roundFreq(posToFreq(Number(e.currentTarget.value) / 1000))))} />
    <TextField label="Note" bind:value={note} placeholder="A4" error={noteErr} hint="Type a note name (A4 = 440 Hz) to jump to it." />
    <div>
      <label class="label" for="tone-vol">Volume <span class="text-fg-3 font-normal">({Math.round(gain / 0.5 * 100)} %)</span></label>
      <input id="tone-vol" type="range" min="0" max="100" step="1" bind:value={s.volume} class="w-full accent-primary" />
    </div>
    <Toggle label="Sweep" bind:checked={s.sweep} hint="Glide from the frequency above to another one, once." />
    {#if s.sweep}
      <div class="grid grid-cols-2 gap-4">
        <NumberInput label="Sweep to" bind:value={s.sweepTo} suffix="Hz" min={MIN_HZ} max={MAX_HZ} />
        <NumberInput label="Sweep time" bind:value={s.sweepSecs} suffix="s" min={0.1} max={600} />
      </div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    <ResultCard label="Frequency" tone="primary" value={freqOk ? `${fmt(freq, { max: 2 })} Hz` : '—'} copy={null}
      sub={near ? `Nearest note ${near.name} (${fmt(near.freq, { max: 2 })} Hz)${near.cents ? `, ${near.cents > 0 ? '+' : '−'}${Math.abs(near.cents)} cents` : ''}` : 'Enter 20 to 20,000 Hz'} />
    <div class="card p-5 grid gap-3">
      {#if playing}
        <button type="button" class="btn btn-primary" onclick={stop}><span class="text-[18px] flex">{@html iStop}</span>Stop</button>
      {:else}
        <button type="button" class="btn btn-primary" onclick={play} disabled={!freqOk || !sweepOk}><span class="text-[18px] flex">{@html iPlay}</span>Play tone</button>
      {/if}
      <p class="text-[13px] text-fg-2" aria-live="polite">{audioErr || (playing ? (s.sweep ? 'Playing the sweep.' : 'Playing.') : 'Start quietly: high frequencies and square waves sound much louder. Volume is capped at a safe level.')}</p>
    </div>
  </div>
</div>
