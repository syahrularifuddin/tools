<script lang="ts">
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { latestWorker } from '../../lib/worker';
  import { baseName, canvasToBlob } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { fmt } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import Opener from '../audio-editor/Opener.svelte';
  import { duration, fmtTime, mapChannels, type Audio } from '../audio-editor/logic';
  import { FFT_SIZES, LOG_MIN_HZ, fmtHz, rowFreq, type MapName, type SpecReq, type SpecRes } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { fftSize: '2048', scale: 'linear', range: '90', map: 'heat' });

  let audio = $state.raw<Audio | null>(null);
  let mono = $state.raw<Float32Array | null>(null);
  let name = $state('audio');
  let res = $state.raw<SpecRes | null>(null);
  let busy = $state(false);
  let error = $state('');
  let canvas = $state<HTMLCanvasElement>();

  const run = latestWorker<SpecReq, SpecRes>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

  function open(a: Audio, f: File) {
    audio = a; name = f.name;
    mono = mapChannels(a, 'mix').channels[0];
  }

  $effect(() => {
    if (!audio || !mono) return;
    const req: SpecReq = { samples: mono, rate: audio.rate, fftSize: Number(s.fftSize), log: s.scale === 'log', range: Number(s.range), map: s.map as MapName };
    busy = true; error = '';
    run(req).then((r) => { res = r; busy = false; })
      .catch((e: Error) => { if (e.message !== 'superseded') { busy = false; error = 'The spectrogram could not be drawn.'; } });
  });

  $effect(() => {
    if (!canvas || !res) return;
    canvas.width = res.width; canvas.height = res.height;
    canvas.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(res.pixels), res.width, res.height), 0, 0);
  });

  const outName = $derived(`${baseName(name)}-spectrogram.png`);
  async function save() {
    if (canvas) downloadBlob(await canvasToBlob(canvas, 'image/png'), outName);
  }

  // Five labels from top (Nyquist) to bottom.
  const ticks = $derived(res ? [1, 0.75, 0.5, 0.25, 0].map((f) => fmtHz(f === 0 && s.scale === 'log' ? LOG_MIN_HZ : rowFreq(f, res!.nyquist, s.scale === 'log'))) : []);
  const dur = $derived(audio ? duration(audio) : 0);
  const sizes = FFT_SIZES.map((n) => ({ value: String(n), label: String(n) }));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    <Opener onopen={open} />
    <Segmented label="FFT size" bind:value={s.fftSize} options={sizes} />
    <p class="hint -mt-2">Bigger sizes separate close frequencies better but blur fast changes in time.</p>
    <Segmented label="Frequency axis" bind:value={s.scale} options={[{ value: 'linear', label: 'Linear' }, { value: 'log', label: 'Logarithmic' }]} />
    <Select label="Dynamic range" bind:value={s.range} options={['60', '80', '90', '100', '120'].map((v) => ({ value: v, label: `${v} dB` }))} hint="Anything quieter than this below full scale is drawn as the darkest colour." />
    <Select label="Colours" bind:value={s.map} options={[{ value: 'heat', label: 'Heat' }, { value: 'viridis', label: 'Viridis-like' }, { value: 'ocean', label: 'Ocean' }, { value: 'grey', label: 'Greyscale' }]} />
  </div>

  <div class="card p-5 grid gap-4 min-w-0">
    {#if !audio}
      <p class="text-sm text-fg-2">Open an audio file to see its frequencies over time: time runs left to right, pitch goes up, and brighter colours are louder. Everything is computed in this tab.</p>
    {:else}
      <div class="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
        <div class="flex flex-col justify-between text-xs text-fg-3 tabular text-right" aria-hidden="true">
          {#each ticks as t, i (i)}<span>{t}</span>{/each}
        </div>
        <canvas bind:this={canvas} class="block w-full h-64 sm:h-80 rounded-md bg-subtle border border-line {busy ? 'opacity-60' : ''}" role="img"
          aria-label="Spectrogram of {name}, {fmtTime(dur)} long, up to {res ? fmtHz(res.nyquist) : ''}"></canvas>
        <span></span>
        <div class="flex justify-between text-xs text-fg-3 tabular" aria-hidden="true"><span>0:00.00</span><span>{fmtTime(dur / 2)}</span><span>{fmtTime(dur)}</span></div>
      </div>
      <p class="text-[13px] text-fg-2 tabular" aria-live="polite">
        {#if error}<span class="text-danger">{error}</span>{:else if busy && !res}Working…{:else if res}{outName} · {fmt(res.width)} × {fmt(res.height)} px · {fmt(res.binHz, { max: 1 })} Hz per bin · {fmt(res.stepSec * 1000, { max: 1 })} ms per column{/if}
      </p>
      <button type="button" class="btn btn-primary justify-self-start" disabled={!res || busy} onclick={save}>
        <span class="text-[18px] flex">{@html iDownload}</span>Download PNG
      </button>
    {/if}
  </div>
</div>
