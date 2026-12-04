<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { percentToGain } from '../tone-generator/logic';
  import { playAudio, closeAudio } from '../audio-editor/player';
  import Output from '../audio-editor/Output.svelte';
  import { KEYPAD, dtmfPair, fileName, generateDtmf, parseSequence } from './logic';

  const RATE = 8000; // telephone rate; the highest DTMF tone is 1633 Hz
  const MAX_KEYS = 100;
  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { seq: '0123456789', toneMs: '150', gapMs: '100', volume: '40', bits: '16' }, () => stop());

  const parsed = $derived(parseSequence(s.seq));
  const toneMs = $derived(parseNum(s.toneMs));
  const gapMs = $derived(parseNum(s.gapMs));
  const amp = $derived(percentToGain(parseNum(s.volume)));
  const timingOk = $derived(toneMs >= 20 && toneMs <= 2000 && gapMs >= 0 && gapMs <= 2000);
  const seqErr = $derived(parsed.invalid.length ? `Not DTMF keys: ${parsed.invalid.join(' ')}` : parsed.keys.length > MAX_KEYS ? `Up to ${MAX_KEYS} keys` : '');
  const audio = $derived(timingOk && !seqErr && parsed.keys ? generateDtmf(parsed.keys, { toneMs, gapMs, rate: RATE, amp }) : null);

  let stopFn: (() => void) | null = null;
  let audioErr = $state('');

  async function start(keys: string, tone: number, gap: number) {
    stop();
    try {
      const a = generateDtmf(keys, { toneMs: tone, gapMs: gap, rate: RATE, amp });
      stopFn = await playAudio(a, () => { stopFn = null; });
      audioErr = '';
    } catch {
      audioErr = 'Audio could not start in this browser.';
    }
  }
  function stop() { stopFn?.(); stopFn = null; }

  function press(k: string) {
    if (s.seq.length < 400) s.seq += k;
    void start(k, 200, 0);
  }

  onMount(() => {
    const off = () => { stop(); closeAudio(); };
    window.addEventListener('pagehide', off);
    return () => { window.removeEventListener('pagehide', off); off(); };
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-4 gap-2 max-w-xs" role="group" aria-label="Keypad">
      {#each KEYPAD.join('').split('') as k (k)}
        {@const p = dtmfPair(k)}
        <button type="button" class="btn btn-secondary h-14 flex-col gap-0 px-0" onclick={() => press(k)} aria-label="Key {k}">
          <span class="text-lg font-semibold leading-none" aria-hidden="true">{k}</span>
          <span class="text-[11px] font-normal text-fg-3 tabular leading-tight" aria-hidden="true">{p?.[0]}/{p?.[1]}</span>
        </button>
      {/each}
    </div>
    <p class="hint -mt-2">Each key plays its two tones (low/high Hz) and is added to the sequence.</p>
    <TextField label="Sequence" bind:value={s.seq} mono placeholder="555 0123#" error={seqErr} hint="Digits, * # and A–D. Spaces, dashes and brackets are ignored." />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Tone length" bind:value={s.toneMs} suffix="ms" min={20} max={2000} />
      <NumberInput label="Gap" bind:value={s.gapMs} suffix="ms" min={0} max={2000} />
    </div>
    <div>
      <label class="label" for="dtmf-vol">Volume <span class="text-fg-3 font-normal">({Math.round(parseNum(s.volume) || 0)} %)</span></label>
      <input id="dtmf-vol" type="range" min="0" max="100" step="1" bind:value={s.volume} class="w-full accent-primary" />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-3 bg-tint border-primary/20">
      <p class="text-[13px] font-medium text-fg-2">Keys</p>
      <p class="text-2xl font-bold text-primary font-mono break-all">{parsed.keys || '—'}</p>
      <p class="text-[13px] text-fg-2" aria-live="polite">{audioErr || 'Starts quietly; volume is capped at a safe level. Play result plays the whole sequence.'}</p>
    </div>
    <Output {audio} name={fileName(parsed.keys)} bind:bits={s.bits} label="Sequence length" empty="Type or press some keys to make a sequence." />
  </div>
</div>
