<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { baseName } from '../../lib/files';
  import { latestWorker } from '../../lib/worker';
  import Opener from '../audio-editor/Opener.svelte';
  import Waveform from '../audio-editor/Waveform.svelte';
  import Output from '../audio-editor/Output.svelte';
  import { duration, fmtTime, type Audio } from '../audio-editor/logic';
  import { MIN_TEMPO, MAX_TEMPO, pitchFactor, type Job } from './logic';

  let { slug, mode = 'tempo' }: { slug: string; mode?: 'tempo' | 'pitch' } = $props();
  // svelte-ignore state_referenced_locally
  const pitch = mode === 'pitch';
  const s = toolState(slug, { tempo: '1.25', semis: '3', cents: '0', bits: '16' });

  const run = latestWorker<Job, Audio>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

  let audio = $state.raw<Audio | null>(null);
  let name = $state('audio');
  let result = $state.raw<Audio | null>(null);
  let busy = $state(false);
  let err = $state('');

  const inRange = (n: number, lo: number, hi: number) => Number.isFinite(n) && n >= lo && n <= hi;
  const tempo = $derived(parseNum(s.tempo));
  const semis = $derived(parseNum(s.semis));
  const cents = $derived(parseNum(s.cents));
  const amount = $derived(pitch
    ? (inRange(semis, -12, 12) && inRange(cents, -100, 100) ? pitchFactor(semis, cents) : null)
    : (inRange(tempo, MIN_TEMPO, MAX_TEMPO) ? tempo : null));

  $effect(() => {
    const a = audio, amt = amount;
    if (!a || amt === null) { result = null; busy = false; return; }
    busy = true; err = '';
    const t = setTimeout(() => {
      run({ audio: a, mode, amount: amt })
        .then((r) => { result = r; busy = false; })
        .catch((e: Error) => { if (e.message !== 'superseded') { busy = false; result = null; err = 'Processing failed. Try a shorter file.'; } });
    }, 200);
    return () => clearTimeout(t);
  });

  const dur = $derived(audio ? duration(audio) : 0);
  const tempoHint = $derived(inRange(tempo, MIN_TEMPO, MAX_TEMPO)
    ? `${fmt(tempo * 100, { max: 1 })} % of the original speed${audio ? `; ${fmtTime(dur)} becomes ${fmtTime(dur / tempo)}` : ''}. 0.5× to 2×.`
    : '0.5× (half speed) to 2× (double speed).');
</script>

<div class="grid gap-6">
  <div class="card p-5 grid gap-4 min-w-0">
    <Opener onopen={(a, f) => { audio = a; name = f.name; }} />
    {#if audio}
      <Waveform {audio} />
    {:else}
      <p class="text-sm text-fg-2">{pitch
        ? 'Open an audio file to raise or lower its pitch by semitones while keeping its length.'
        : 'Open an audio file to make it faster or slower while keeping its pitch: handy for practice, transcription and podcasts.'}</p>
    {/if}
  </div>

  <div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
    <div class="card p-5 grid gap-4 min-w-0">
      {#if pitch}
        <NumberInput label="Semitones" bind:value={s.semis} min={-12} max={12} hint="+12 is one octave up, −12 one octave down. The length stays the same." />
        <NumberInput label="Fine tune" bind:value={s.cents} suffix="cents" min={-100} max={100} hint="100 cents = 1 semitone." />
      {:else}
        <NumberInput label="Tempo" bind:value={s.tempo} suffix="×" min={MIN_TEMPO} max={MAX_TEMPO} hint={tempoHint} />
        <div class="flex flex-wrap gap-2">
          {#each ['0.5', '0.75', '0.9', '1.1', '1.25', '1.5', '2'] as t (t)}
            <button type="button" class="chip" aria-pressed={s.tempo === t} onclick={() => (s.tempo = t)}>{t}×</button>
          {/each}
        </div>
      {/if}
      <p class="hint">Works on overlapping 40 ms slices lined up by waveform similarity (WSOLA), in a background thread. Steady tones and speech sound cleanest; big changes add some echo to drums.</p>
      {#if err}<p class="text-[13px] text-danger" role="status">{err}</p>{/if}
    </div>

    <Output audio={result} name="{baseName(name)}-{pitch ? 'pitch' : 'tempo'}.wav" bind:bits={s.bits} {busy} />
  </div>
</div>
