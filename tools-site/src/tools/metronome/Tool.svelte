<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { iPlay, iStop } from '../../lib/icons';
  import { percentToGain } from '../tone-generator/logic';
  import { MIN_BPM, MAX_BPM, clampBpm, tickSeconds, advance, kindOf, dueTicks, tapBpm, type Pos } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { bpm: '120', beats: '4', sub: '1', accent: true, volume: '50' }, () => stop());

  const bpmRaw = $derived(parseNum(s.bpm));
  const bpmOk = $derived(Number.isFinite(bpmRaw) && bpmRaw >= MIN_BPM && bpmRaw <= MAX_BPM);
  const bpm = $derived(clampBpm(bpmRaw));
  const beats = $derived(Math.max(1, Math.min(12, parseInt(s.beats) || 4)));
  const sub = $derived(Math.max(1, Math.min(4, parseInt(s.sub) || 1)));
  const gain = $derived(percentToGain(parseNum(s.volume)));

  const TIMER_MS = 25; // scheduler wake-up
  const AHEAD = 0.1; // seconds scheduled in advance on the audio clock

  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let timer = 0;
  let raf = 0;
  let next = 0;
  let pos: Pos = { beat: 0, sub: 0 };
  let queue: { t: number; beat: number; sub: number }[] = [];
  let running = $state(false);
  let shown = $state<{ beat: number; sub: number } | null>(null);
  let audioErr = $state('');

  function click(t: number, kind: 'accent' | 'beat' | 'sub') {
    if (!ctx || !master) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = kind === 'accent' ? 1760 : kind === 'beat' ? 1100 : 800;
    const peak = kind === 'sub' ? 0.5 : 1;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.06);
  }

  function schedule() {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (next < now - 0.05) next = now + 0.05; // timers were throttled: resync instead of a burst of late clicks
    const step = tickSeconds(bpm, sub);
    const due = dueTicks(next, step, now + AHEAD);
    for (const t of due) {
      click(t, kindOf(pos, s.accent));
      queue.push({ t, ...pos });
      pos = advance(pos, beats, sub);
    }
    if (due.length) next = due[due.length - 1] + step;
  }

  // The light follows the audio clock: show each tick once ctx.currentTime reaches it.
  function draw() {
    if (!ctx) return;
    while (queue.length && queue[0].t <= ctx.currentTime) {
      const q = queue.shift()!;
      shown = { beat: q.beat, sub: q.sub };
    }
    raf = requestAnimationFrame(draw);
  }

  async function start() {
    try {
      ctx ??= new AudioContext();
      await ctx.resume();
      stop();
      master = ctx.createGain();
      master.gain.value = gain;
      master.connect(ctx.destination);
      pos = { beat: 0, sub: 0 };
      queue = [];
      next = ctx.currentTime + 0.05;
      running = true;
      audioErr = '';
      schedule();
      timer = window.setInterval(schedule, TIMER_MS);
      raf = requestAnimationFrame(draw);
    } catch {
      audioErr = 'Audio could not start in this browser.';
      stop();
    }
  }

  function stop() {
    clearInterval(timer);
    cancelAnimationFrame(raf);
    master?.disconnect(); // silences clicks already scheduled
    master = null;
    queue = [];
    running = false;
    shown = null;
  }

  $effect(() => { const g = gain; if (running && ctx && master) master.gain.setTargetAtTime(g, ctx.currentTime, 0.02); });

  let taps: number[] = [];
  function tap() {
    taps = [...taps, performance.now()].slice(-20);
    const b = tapBpm(taps);
    if (b) s.bpm = String(b);
  }

  onMount(() => {
    const off = () => { stop(); ctx?.close(); ctx = null; };
    window.addEventListener('pagehide', off);
    return () => { window.removeEventListener('pagehide', off); off(); };
  });

  const subs = [{ value: '1', label: 'None' }, { value: '2', label: '8ths' }, { value: '3', label: 'Triplets' }, { value: '4', label: '16ths' }];
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="Tempo (BPM)" bind:value={s.bpm} min={MIN_BPM} max={MAX_BPM} />
    <input type="range" min={MIN_BPM} max={MAX_BPM} step="1" value={bpm} aria-label="Tempo slider" aria-valuetext="{bpm} BPM"
      class="w-full accent-primary" oninput={(e) => (s.bpm = e.currentTarget.value)} />
    <div class="grid grid-cols-2 gap-4">
      <Select label="Beats per bar" bind:value={s.beats} options={Array.from({ length: 12 }, (_, i) => String(i + 1))} />
      <div class="flex items-end"><button type="button" class="btn btn-secondary w-full" onclick={tap}>Tap tempo</button></div>
    </div>
    <Segmented label="Subdivision" bind:value={s.sub} options={subs} />
    <Toggle label="Accent the first beat" bind:checked={s.accent} />
    <div>
      <label class="label" for="met-vol">Volume <span class="text-fg-3 font-normal">({Math.round(gain / 0.5 * 100)} %)</span></label>
      <input id="met-vol" type="range" min="0" max="100" step="1" bind:value={s.volume} class="w-full accent-primary" />
    </div>
  </div>

  <div class="card p-5 grid gap-5 bg-tint border-primary/20">
    <div>
      <p class="text-[13px] font-medium text-fg-2">Tempo</p>
      <p class="text-[clamp(2rem,6vw,2.6rem)] font-bold text-primary tabular leading-tight">{bpmOk ? bpm : '—'} <span class="text-lg font-semibold">BPM</span></p>
      <p class="text-[13px] text-fg-2 tabular">{bpmOk ? `${fmt(tickSeconds(bpm) * 1000, { max: 1 })} ms between beats` : `Enter ${MIN_BPM} to ${MAX_BPM}`}</p>
    </div>
    <div class="flex flex-wrap gap-3" aria-hidden="true">
      {#each Array.from({ length: beats }, (_, i) => i) as i (i)}
        <span class="grid place-items-center rounded-full border-2 transition-colors duration-75
          {i === 0 && s.accent ? 'h-12 w-12' : 'h-10 w-10'}
          {shown?.beat === i ? (shown.sub ? 'border-primary bg-primary-soft' : 'border-primary bg-primary') : 'border-line-strong bg-surface'}"></span>
      {/each}
    </div>
    <p class="sr-only" aria-live="polite">{running ? `Metronome running at ${bpm} BPM` : 'Metronome stopped'}</p>
    {#if running}
      <button type="button" class="btn btn-primary" onclick={stop}><span class="text-[18px] flex">{@html iStop}</span>Stop</button>
    {:else}
      <button type="button" class="btn btn-primary" onclick={start} disabled={!bpmOk}><span class="text-[18px] flex">{@html iPlay}</span>Start</button>
    {/if}
    {#if audioErr}<p class="hint-error" role="status">{audioErr}</p>{/if}
  </div>
</div>
