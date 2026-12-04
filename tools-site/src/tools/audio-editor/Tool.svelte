<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { baseName } from '../../lib/files';
  import Opener from './Opener.svelte';
  import Waveform from './Waveform.svelte';
  import Output from './Output.svelte';
  import { NEUTRAL, duration, fmtTime, fmtDb, parseTime, peak, render, type Audio, type EditOpts, type Rendered, type ChannelMode, type Curve } from './logic';

  type Op = 'edit' | 'trim' | 'volume' | 'fade' | 'reverse' | 'normalize' | 'silence' | 'channels' | 'speed' | 'convert';
  let { slug, op = 'edit' }: { slug: string; op?: Op } = $props();
  // svelte-ignore state_referenced_locally
  const mode: Op = op;
  const all = mode === 'edit';
  const show = (o: Op) => all || mode === o;

  const s = toolState(slug, {
    trim: mode === 'trim' ? 'keep' : 'off', start: '0', end: '',
    gain: mode === 'volume' ? '6' : '0',
    fadeIn: mode === 'fade' ? '2' : '0', fadeOut: mode === 'fade' ? '2' : '0', curve: 'power',
    normalize: mode === 'normalize', normMode: 'peak', normPeak: '-1', normRms: '-20',
    silence: mode === 'silence', threshold: '-40', minSilence: '0.5', keep: '0.1',
    channels: mode === 'channels' ? 'mix' : 'keep',
    speed: mode === 'speed' ? '1.25' : '1',
    rate: '0',
    reverse: mode === 'reverse',
    bits: '16',
  });

  let audio = $state.raw<Audio | null>(null);
  let name = $state('audio');
  const dur = $derived(audio ? duration(audio) : 0);

  const num = (v: string, lo: number, hi: number) => { const n = parseNum(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : NaN; };
  const startSec = $derived(parseTime(s.start));
  const endSec = $derived(s.end.trim() === '' ? Infinity : parseTime(s.end));
  const selErr = $derived(s.trim === 'off' ? '' : Number.isNaN(startSec) ? 'start' : Number.isNaN(endSec) ? 'end'
    : endSec <= startSec ? 'order' : audio && startSec >= dur ? 'late' : '');

  const opts = $derived.by((): EditOpts | null => {
    const o: EditOpts = {
      ...NEUTRAL,
      trim: s.trim as EditOpts['trim'], start: startSec, end: endSec,
      gainDb: num(s.gain, -60, 40),
      fadeIn: num(s.fadeIn, 0, 600), fadeOut: num(s.fadeOut, 0, 600), curve: s.curve as Curve,
      normalize: (all ? s.normalize : mode === 'normalize') ? { mode: s.normMode as 'peak' | 'rms', target: num(s.normMode === 'peak' ? s.normPeak : s.normRms, -60, 0) } : null,
      silence: (all ? s.silence : mode === 'silence') ? { threshold: num(s.threshold, -90, 0), min: num(s.minSilence, 0.01, 60), keep: num(s.keep, 0, 10) } : null,
      channels: s.channels as ChannelMode,
      speed: num(s.speed, 0.25, 4),
      rate: parseNum(s.rate) || 0,
      reverse: all ? s.reverse : mode === 'reverse',
    };
    const nums = [o.gainDb, o.fadeIn, o.fadeOut, o.speed, o.normalize?.target ?? 0, o.silence?.threshold ?? 0, o.silence?.min ?? 0, o.silence?.keep ?? 0];
    return selErr || nums.some(Number.isNaN) ? null : o;
  });

  let result = $state.raw<Rendered | null>(null);
  let busy = $state(false);
  $effect(() => {
    const a = audio, o = opts;
    if (!a || !o) { result = null; return; }
    busy = true;
    // Debounced so typing a number doesn't re-render a long file on every keystroke.
    const t = setTimeout(() => { result = render(a, o); busy = false; }, 120);
    return () => clearTimeout(t);
  });

  const suffix: Record<Op, string> = {
    edit: '-edited', trim: '-trimmed', volume: '-volume', fade: '-faded', reverse: '-reversed', normalize: '-normalized',
    silence: '-no-silence', channels: '-channels', speed: '-speed', convert: '',
  };
  const outName = $derived(`${baseName(name)}${mode === 'channels' && ['mix', 'left', 'right'].includes(s.channels) ? '-mono' : suffix[mode]}.wav`);

  function open(a: Audio, f: File) {
    audio = a; name = f.name;
    if (s.trim !== 'off' && (Number.isNaN(startSec) || startSec >= duration(a))) { s.start = '0'; s.end = ''; }
  }
  const t2 = (x: number) => String(Math.round(x * 100) / 100);

  const empty: Record<Op, string> = {
    edit: 'Open an audio file to trim it, change the volume, fade, normalize, remove silences, change speed or channels, and save it as WAV.',
    trim: 'Open an audio file, then drag across the waveform (or type the times) to choose the part to keep or remove.',
    volume: 'Open an audio file to make it louder or quieter by a number of decibels.',
    fade: 'Open an audio file to fade it in at the start and out at the end.',
    reverse: 'Open an audio file to play it backwards.',
    normalize: 'Open an audio file to bring its loudest peak (or its average level) to a target.',
    silence: 'Open an audio file to cut out long pauses and silent starts and ends.',
    channels: 'Open a stereo file to mix it to mono, keep one side, or swap left and right.',
    speed: 'Open an audio file to play it faster or slower, like a tape: the pitch changes with the speed.',
    convert: 'Open any audio file your browser can play (MP3, OGG, FLAC, M4A, WebM…) and save it as WAV.',
  };
  const rates = [{ value: '0', label: 'Keep the original' }, ...[8000, 16000, 22050, 32000, 44100, 48000, 96000].map((r) => ({ value: String(r), label: `${fmt(r)} Hz` }))];
  const origPeak = $derived(audio ? peak(audio) : 0);
  const pk = $derived(result ? peak(result.audio) : 0);
  const semis = $derived(12 * Math.log2(num(s.speed, 0.25, 4)));
</script>

<div class="grid gap-6">
  <div class="card p-5 grid gap-4 min-w-0">
    <Opener onopen={open} />
    {#if audio}
      <Waveform {audio} start={Number.isFinite(startSec) ? startSec : 0} end={Number.isFinite(endSec) ? endSec : dur}
        onselect={show('trim') && s.trim !== 'off' ? (a, b) => { s.start = t2(a); s.end = t2(b); } : undefined} />
    {:else}
      <p class="text-sm text-fg-2">{empty[mode]}</p>
    {/if}
  </div>

  <div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
    <div class="card p-5 grid gap-5 min-w-0">
      {#if show('trim')}
        <section class="grid gap-3">
          {#if all}<h2 class="font-semibold">Selection</h2>{/if}
          <Segmented label={all ? 'Use the selection to' : 'Selected part'} bind:value={s.trim}
            options={all ? [{ value: 'off', label: 'Ignore' }, { value: 'keep', label: 'Keep only it' }, { value: 'cut', label: 'Remove it' }] : [{ value: 'keep', label: 'Keep it' }, { value: 'cut', label: 'Remove it' }]} />
          {#if s.trim !== 'off'}
            <div class="grid grid-cols-2 gap-3">
              <TextField label="Start" bind:value={s.start} inputmode="decimal" placeholder="0:00.00"
                error={selErr === 'start' ? 'Use seconds or m:ss' : selErr === 'late' ? 'After the end of the file' : ''} />
              <TextField label="End" bind:value={s.end} inputmode="decimal" placeholder={audio ? fmtTime(dur) : 'end of file'}
                error={selErr === 'end' ? 'Use seconds or m:ss' : selErr === 'order' ? 'Must be after the start' : ''} hint="Empty means the end of the file." />
            </div>
          {/if}
        </section>
      {/if}

      {#if show('volume')}
        <section class="grid gap-3">
          {#if all}<h2 class="font-semibold">Volume</h2>{/if}
          <NumberInput label="Gain" bind:value={s.gain} suffix="dB" min={-60} max={40} hint="+6 dB is about twice the amplitude; −6 dB is half." />
        </section>
      {/if}

      {#if show('fade')}
        <section class="grid gap-3">
          {#if all}<h2 class="font-semibold">Fades</h2>{/if}
          <div class="grid grid-cols-2 gap-3">
            <NumberInput label="Fade in" bind:value={s.fadeIn} suffix="s" min={0} max={600} />
            <NumberInput label="Fade out" bind:value={s.fadeOut} suffix="s" min={0} max={600} />
          </div>
          <Select label="Curve" bind:value={s.curve} options={[{ value: 'power', label: 'Equal power (smooth)' }, { value: 'linear', label: 'Linear' }, { value: 'exp', label: 'Exponential (slow start)' }]} />
        </section>
      {/if}

      {#if show('normalize')}
        <section class="grid gap-3">
          {#if all}<Toggle label="Normalize" bind:checked={s.normalize} />{/if}
          {#if !all || s.normalize}
            <Segmented label="Normalize by" bind:value={s.normMode} options={[{ value: 'peak', label: 'Peak' }, { value: 'rms', label: 'Average (RMS)' }]} />
            {#if s.normMode === 'peak'}
              <NumberInput label="Target peak" bind:value={s.normPeak} suffix="dBFS" min={-60} max={0} hint="−1 dBFS leaves a little headroom for MP3 encoders." />
            {:else}
              <NumberInput label="Target RMS" bind:value={s.normRms} suffix="dBFS" min={-60} max={0} hint="−20 dBFS suits speech; the gain stops before the peak would clip." />
            {/if}
          {/if}
        </section>
      {/if}

      {#if show('silence')}
        <section class="grid gap-3">
          {#if all}<Toggle label="Remove silence" bind:checked={s.silence} />{/if}
          {#if !all || s.silence}
            <NumberInput label="Silence threshold" bind:value={s.threshold} suffix="dBFS" min={-90} max={0} hint="Quieter than this counts as silence." />
            <div class="grid grid-cols-2 gap-3">
              <NumberInput label="Minimum silence" bind:value={s.minSilence} suffix="s" min={0.01} max={60} />
              <NumberInput label="Pause to keep" bind:value={s.keep} suffix="s" min={0} max={10} />
            </div>
            <p class="hint">Silence at the very start and end is removed; pauses in between are shortened to the length you keep.</p>
          {/if}
        </section>
      {/if}

      {#if show('channels')}
        <Select label="Channels" bind:value={s.channels} options={[
          { value: 'keep', label: 'Keep as they are' }, { value: 'mix', label: 'Mix to mono' }, { value: 'left', label: 'Left only (mono)' },
          { value: 'right', label: 'Right only (mono)' }, { value: 'swap', label: 'Swap left and right' }]} />
      {/if}

      {#if show('speed')}
        <section class="grid gap-3">
          <NumberInput label="Speed" bind:value={s.speed} suffix="×" min={0.25} max={4}
            hint={Number.isFinite(semis) ? `Pitch moves with it: ${semis >= 0 ? '+' : '−'}${fmt(Math.abs(semis), { max: 1 })} semitones. To keep the pitch, use Audio Tempo Changer.` : ''} />
        </section>
      {/if}

      {#if all || mode === 'convert'}
        <Select label="Sample rate" bind:value={s.rate} options={rates} />
      {/if}

      {#if all}
        <Toggle label="Reverse" bind:checked={s.reverse} />
      {:else if mode === 'reverse'}
        <p class="text-sm text-fg-2">The whole file is reversed, so it plays from the end to the start.</p>
      {/if}

      {#if audio}
        <p class="text-[13px] text-fg-3 tabular">Original: {fmtTime(dur)} · peak {fmtDb(origPeak)}{result ? ` · result peak ${fmtDb(pk)}` : ''}</p>
      {/if}
    </div>

    <Output audio={result?.audio ?? null} name={outName} bind:bits={s.bits} {busy} notes={result?.notes ?? []}
      warn={result?.clipped && s.bits !== '32f' ? 'The result peaks above 0 dBFS and will clip in 16/24-bit WAV. Lower the gain or choose 32-bit float.' : ''} />
  </div>
</div>
