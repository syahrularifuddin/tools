<script lang="ts">
  import { onMount } from 'svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Select from '../../components/Select.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { iPlay, iStop } from '../../lib/icons';
  import { percentToGain } from '../tone-generator/logic';
  import { whiteFrom, colour, seamless, secondsLeft, type Colour } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { kind: 'pink', volume: '30', timer: '0' }, () => stop());

  const gain = $derived(percentToGain(parseNum(s.volume)));
  const minutes = $derived(Math.max(0, parseNum(s.timer) || 0));

  const about: Record<Colour, string> = {
    white: 'Equal energy at every frequency: a bright hiss, like a detuned radio.',
    pink: 'Energy falls 3 dB per octave: softer, like steady rain. Often used for sleep and focus.',
    brown: 'Energy falls 6 dB per octave: a deep rumble, like a waterfall or wind.',
  };

  let ctx: AudioContext | null = null;
  let amp: GainNode | null = null; // volume
  let fade: GainNode | null = null; // sleep-timer fade
  let src: AudioBufferSourceNode | null = null;
  const buffers = new Map<string, AudioBuffer>();
  let playing = $state(false);
  let endsAt = $state(0);
  let now = $state(0);
  let stopTimer = 0;
  let audioErr = $state('');

  function buffer(c: AudioContext, kind: Colour): AudioBuffer {
    const hit = buffers.get(kind);
    if (hit) return hit;
    const fadeLen = Math.round(c.sampleRate * 0.25);
    const words = new Uint32Array(c.sampleRate * 6 + fadeLen); // a 6 s loop
    for (let i = 0; i < words.length; i += 16384) crypto.getRandomValues(words.subarray(i, i + 16384));
    const data = seamless(colour(whiteFrom(words), kind), fadeLen);
    const b = c.createBuffer(1, data.length, c.sampleRate);
    b.getChannelData(0).set(data);
    buffers.set(kind, b);
    return b;
  }

  function startSource(kind: Colour) {
    if (!ctx || !amp) return;
    const old = src;
    src = ctx.createBufferSource();
    src.buffer = buffer(ctx, kind);
    src.loop = true;
    src.connect(amp);
    src.start();
    old?.stop();
  }

  function arm() {
    clearTimeout(stopTimer);
    if (!ctx || !fade) return;
    const t = ctx.currentTime;
    fade.gain.cancelScheduledValues(t);
    fade.gain.setValueAtTime(1, t);
    endsAt = 0;
    if (!minutes) return;
    const secs = minutes * 60;
    const fadeLen = Math.min(30, secs);
    endsAt = Date.now() + secs * 1000;
    now = Date.now();
    fade.gain.setValueAtTime(1, t + secs - fadeLen);
    fade.gain.linearRampToValueAtTime(0, t + secs);
    stopTimer = window.setTimeout(stop, secs * 1000 + 200);
  }

  async function play() {
    try {
      ctx ??= new AudioContext();
      await ctx.resume();
      stop();
      amp = ctx.createGain();
      fade = ctx.createGain();
      amp.gain.setValueAtTime(0, ctx.currentTime);
      amp.gain.setTargetAtTime(gain, ctx.currentTime, 0.05);
      amp.connect(fade).connect(ctx.destination);
      startSource(s.kind as Colour);
      playing = true;
      audioErr = '';
      arm();
    } catch {
      audioErr = 'Audio could not start in this browser.';
      stop();
    }
  }

  function stop() {
    clearTimeout(stopTimer);
    if (ctx && amp && src) {
      const t = ctx.currentTime;
      amp.gain.cancelScheduledValues(t);
      amp.gain.setTargetAtTime(0, t, 0.03);
      src.stop(t + 0.2);
    }
    src = amp = fade = null;
    playing = false;
    endsAt = 0;
  }

  $effect(() => { const g = gain; if (playing && ctx && amp) amp.gain.setTargetAtTime(g, ctx.currentTime, 0.05); });
  let lastKind = s.kind;
  $effect(() => { const k = s.kind; if (playing && k !== lastKind) startSource(k as Colour); lastKind = k; });
  let lastMin = minutes;
  $effect(() => { const m = minutes; if (playing && m !== lastMin) arm(); lastMin = m; });
  $effect(() => {
    if (!endsAt) return;
    const id = setInterval(() => (now = Date.now()), 500);
    return () => clearInterval(id);
  });

  onMount(() => {
    const off = () => { stop(); ctx?.close(); ctx = null; buffers.clear(); };
    window.addEventListener('pagehide', off);
    return () => { window.removeEventListener('pagehide', off); off(); };
  });

  const left = $derived(endsAt ? secondsLeft(endsAt, now) : 0);
  const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  const timers = [{ value: '0', label: 'Off' }, ...[5, 10, 15, 30, 45, 60, 90].map((m) => ({ value: String(m), label: `${m} min` }))];
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Noise colour" bind:value={s.kind} options={[{ value: 'white', label: 'White' }, { value: 'pink', label: 'Pink' }, { value: 'brown', label: 'Brown' }]} />
    <p class="text-[13px] text-fg-2 -mt-2">{about[s.kind as Colour] ?? ''}</p>
    <div>
      <label class="label" for="noise-vol">Volume <span class="text-fg-3 font-normal">({Math.round(gain / 0.5 * 100)} %)</span></label>
      <input id="noise-vol" type="range" min="0" max="100" step="1" bind:value={s.volume} class="w-full accent-primary" />
    </div>
    <Select label="Sleep timer" bind:value={s.timer} options={timers} hint="Fades out over the last 30 seconds, then stops." />
  </div>

  <div class="card p-5 grid gap-4 bg-tint border-primary/20">
    <div>
      <p class="text-[13px] font-medium text-fg-2">Now</p>
      <p class="text-2xl font-bold text-primary" aria-live="polite">{audioErr || (playing ? `Playing ${s.kind} noise` : 'Stopped')}</p>
    </div>
    {#if playing}
      <button type="button" class="btn btn-primary" onclick={stop}><span class="text-[18px] flex">{@html iStop}</span>Stop</button>
    {:else}
      <button type="button" class="btn btn-primary" onclick={play}><span class="text-[18px] flex">{@html iPlay}</span>Play noise</button>
    {/if}
    <p class="text-[13px] text-fg-2 tabular">
      {playing && endsAt ? `Stops in ${clock(left)}` : minutes ? `Stops after ${minutes} min` : 'Plays until you press Stop.'}
    </p>
  </div>
</div>
