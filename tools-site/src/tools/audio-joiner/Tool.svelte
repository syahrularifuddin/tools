<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtInt } from '../../lib/num';
  import { iX } from '../../lib/icons';
  import Output from '../audio-editor/Output.svelte';
  import { decodeFile } from '../audio-editor/decode';
  import { duration, fmtTime, type Audio } from '../audio-editor/logic';
  import { join } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { between: 'none', gap: '1', crossfade: '1', bits: '16' });

  type Clip = { id: number; name: string; audio: Audio };
  let clips = $state.raw<Clip[]>([]);
  let errors = $state<string[]>([]);
  let decoding = $state('');
  let nextId = 0;

  async function add(files: File[]) {
    errors = [];
    for (const [i, f] of files.entries()) {
      decoding = files.length > 1 ? `Decoding ${i + 1} of ${files.length}…` : 'Decoding…';
      try { clips = [...clips, { id: nextId++, name: f.name, audio: await decodeFile(f) }]; }
      catch (e) { errors = [...errors, `${f.name}: ${e instanceof Error ? e.message : 'could not be opened.'}`]; }
    }
    decoding = '';
  }
  function move(i: number, d: number) {
    const c = [...clips];
    [c[i], c[i + d]] = [c[i + d], c[i]];
    clips = c;
  }

  const secs = (v: string) => { const n = parseNum(v); return Number.isFinite(n) && n >= 0 && n <= 60 ? n : NaN; };
  const opts = $derived({ gap: s.between === 'gap' ? secs(s.gap) : 0, crossfade: s.between === 'crossfade' ? secs(s.crossfade) : 0 });

  let result = $state.raw<Audio | null>(null);
  let busy = $state(false);
  $effect(() => {
    const list = clips, o = opts;
    if (!list.length || Number.isNaN(o.gap) || Number.isNaN(o.crossfade)) { result = null; return; }
    busy = true;
    const t = setTimeout(() => { result = join(list.map((c) => c.audio), o); busy = false; }, 120);
    return () => clearTimeout(t);
  });

  const rates = $derived(new Set(clips.map((c) => c.audio.rate)));
  const notes = $derived(rates.size > 1 && result ? [`Clips were converted to ${fmtInt(result.rate)} Hz, the highest rate among them.`] : []);
  const chev = (up: boolean) => `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${up ? 'm18 15-6-6-6 6' : 'm6 9 6 6 6-6'}"/></svg>`;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    <FileDrop label="Audio files" multiple accept="audio/*,.wav,.mp3,.ogg,.oga,.opus,.flac,.m4a,.aac,.webm" onfiles={add} compact={clips.length > 0}
      hint="Add two or more clips; you can add more later. Up to 30 minutes each." />
    <p class="text-[13px] text-fg-2 min-h-5" aria-live="polite">{decoding}</p>
    {#each errors as e (e)}<p class="text-[13px] text-danger">{e}</p>{/each}
    {#if clips.length}
      <ol class="grid gap-2">
        {#each clips as c, i (c.id)}
          <li class="flex items-center gap-2 rounded-md border border-line bg-surface p-2 pl-3 min-w-0">
            <span class="text-[13px] text-fg-3 tabular w-5 shrink-0">{i + 1}</span>
            <span class="text-sm truncate min-w-0 flex-1">{c.name}</span>
            <span class="text-[13px] text-fg-2 tabular shrink-0">{fmtTime(duration(c.audio))}</span>
            <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Move {c.name} up" disabled={i === 0} onclick={() => move(i, -1)}><span class="text-[18px] flex">{@html chev(true)}</span></button>
            <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Move {c.name} down" disabled={i === clips.length - 1} onclick={() => move(i, 1)}><span class="text-[18px] flex">{@html chev(false)}</span></button>
            <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Remove {c.name}" onclick={() => (clips = clips.filter((x) => x.id !== c.id))}><span class="text-[18px] flex">{@html iX}</span></button>
          </li>
        {/each}
      </ol>
    {:else}
      <p class="text-sm text-fg-2">Choose the clips to join. They play in the order listed; use the arrows to reorder. Different sample rates and mono/stereo clips are converted to match.</p>
    {/if}
    <Segmented label="Between clips" bind:value={s.between} options={[{ value: 'none', label: 'Nothing' }, { value: 'gap', label: 'Silence' }, { value: 'crossfade', label: 'Crossfade' }]} />
    {#if s.between === 'gap'}
      <NumberInput label="Silence length" bind:value={s.gap} suffix="s" min={0} max={60} />
    {:else if s.between === 'crossfade'}
      <NumberInput label="Crossfade length" bind:value={s.crossfade} suffix="s" min={0} max={60} hint="Equal-power: each clip fades out while the next fades in. Capped at the shorter clip." />
    {/if}
  </div>

  <Output audio={result} name="joined-audio.wav" bind:bits={s.bits} {busy} label="Joined audio" {notes}
    warn={result && clips.length === 1 ? 'Only one clip so far: add another to join.' : ''} />
</div>
