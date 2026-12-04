<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { percentToGain } from '../tone-generator/logic';
  import Output from '../audio-editor/Output.svelte';
  import { LIMITS, fileName, freqAt, generateSweep, validate, type SweepMode } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { from: '20', to: '20000', seconds: '10', mode: 'log', rate: '48000', volume: '40', bits: '16' });

  const o = $derived({ from: parseNum(s.from), to: parseNum(s.to), seconds: parseNum(s.seconds), mode: s.mode as SweepMode, rate: Number(s.rate) || 48000, amp: percentToGain(parseNum(s.volume)) });
  const error = $derived(validate(o));
  const sweep = $derived(error ? null : generateSweep(o));

  const hz = (f: number) => `${fmt(f, { max: f < 100 ? 1 : 0 })} Hz`;
  const mid = $derived(error ? '—' : hz(freqAt(o.seconds / 2, o)));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Start frequency" bind:value={s.from} suffix="Hz" min={LIMITS.minHz} max={LIMITS.maxHz} />
      <NumberInput label="End frequency" bind:value={s.to} suffix="Hz" min={LIMITS.minHz} max={LIMITS.maxHz} />
    </div>
    <NumberInput label="Duration" bind:value={s.seconds} suffix="s" min={LIMITS.minSec} max={LIMITS.maxSec} />
    <Segmented label="Sweep" bind:value={s.mode} options={[{ value: 'log', label: 'Logarithmic' }, { value: 'linear', label: 'Linear' }]} />
    <p class="hint -mt-2">{s.mode === 'log' ? 'Same time for every octave: sounds even, and is the usual choice for testing speakers and rooms.' : 'Same number of hertz per second: the high end flies past.'}</p>
    <Segmented label="Sample rate" bind:value={s.rate} options={[{ value: '44100', label: '44.1 kHz' }, { value: '48000', label: '48 kHz' }]} />
    <div>
      <label class="label" for="sweep-vol">Volume <span class="text-fg-3 font-normal">({Math.round(parseNum(s.volume) || 0)} %)</span></label>
      <input id="sweep-vol" type="range" min="0" max="100" step="1" bind:value={s.volume} class="w-full accent-primary" />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-3 bg-tint border-primary/20">
      {#if error}
        <p class="text-fg-2" role="status">{error}</p>
      {:else}
        <p class="text-[13px] font-medium text-fg-2">Halfway through</p>
        <p class="text-2xl font-bold text-primary tabular">{mid}</p>
      {/if}
      <p class="text-[13px] text-fg-2">Start quietly: high frequencies can sound much louder than low ones. Volume is capped at a safe level.</p>
    </div>
    <Output audio={sweep} name={error ? 'sweep.wav' : fileName(o.from, o.to)} bind:bits={s.bits} label="Sweep" empty="Fix the settings above to make the sweep." />
  </div>
</div>
