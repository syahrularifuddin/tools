<script lang="ts">
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { fmt, fmtInt } from '../../lib/num';
  import { fmtBytes } from '../../lib/files';
  import Opener from '../audio-editor/Opener.svelte';
  import Waveform from '../audio-editor/Waveform.svelte';
  import { duration, fmtDb, fmtTime, frames, peak, rms, type Audio } from '../audio-editor/logic';
  import { channelStats, loudness, sniffFormat, type ChannelStats } from './logic';

  let { slug: _slug }: { slug: string } = $props();

  interface Report {
    audio: Audio; format: string; size: number; dur: number; peak: number; rms: number;
    lufs: number | null; chans: ChannelStats[]; clipped: number;
  }
  let report = $state.raw<Report | null>(null);
  let busy = $state(false);
  let job = 0;

  async function open(a: Audio, f: File) {
    const me = ++job;
    busy = true;
    const head = new Uint8Array(await f.slice(0, 4096).arrayBuffer());
    await new Promise((r) => setTimeout(r, 0)); // let "Analysing…" paint before the heavy loop
    if (me !== job) return;
    // ponytail: runs on the main thread; a 30-minute file takes about a second. Move to a worker if that matters.
    const chans = a.channels.map(channelStats);
    report = {
      audio: a, format: sniffFormat(head, f.type), size: f.size, dur: duration(a), peak: peak(a), rms: rms(a),
      lufs: loudness(a), chans, clipped: chans.reduce((s, c) => s + c.clipped, 0),
    };
    busy = false;
  }

  const chName = (i: number, n: number) => (n === 2 ? (i ? 'Right' : 'Left') : `Channel ${i + 1}`);
  const layout = (n: number) => (n === 1 ? 'Mono' : n === 2 ? 'Stereo' : `${n} channels`);
  const pct = (x: number) => `${x < 0 ? '−' : ''}${fmt(Math.abs(x) * 100, { max: 3 })} %`;
  const r = $derived(report);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    <Opener onopen={open} />
    {#if r}
      <Waveform audio={r.audio} />
    {:else}
      <p class="text-sm text-fg-2">Open an audio file to see its format, length, sample rate and channels, how loud its peaks and average level are, and an estimate of its loudness in LUFS. The file is read here and never uploaded.</p>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0" aria-busy={busy}>
    {#if busy}
      <div class="card p-5 text-fg-2" role="status">Analysing…</div>
    {:else if r}
      <ResultCard label="Duration" tone="primary" value={fmtTime(r.dur)} sub="{r.format} · {fmtBytes(r.size)}" copy={null} />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Sample rate" value="{fmtInt(r.audio.rate)} Hz" copy={null} />
        <ResultCard size="sm" label="Channels" value={layout(r.audio.channels.length)} copy={null} />
        <ResultCard size="sm" label="Peak" value={fmtDb(r.peak)} copy={null} />
        <ResultCard size="sm" label="RMS" value={fmtDb(r.rms)} copy={null} />
        <ResultCard size="sm" label="Loudness" value={r.lufs === null ? '—' : `${r.lufs.toFixed(1).replace('-', '−')} LUFS`}
          sub={r.lufs === null ? 'Too short or too quiet to measure' : 'Integrated, approximate'} copy={null} />
        <ResultCard size="sm" label="Average bitrate" value="{fmtInt(Math.round((r.size * 8) / r.dur / 1000))} kbps" copy={null} />
        <ResultCard size="sm" label="Samples per channel" value={fmtInt(frames(r.audio))} copy={null} />
        <ResultCard size="sm" label="Clipped samples" value={fmtInt(r.clipped)} sub={r.clipped ? 'At full scale: likely distortion' : 'None at full scale'} copy={null} />
      </div>
      <DataTable caption="Per channel"
        columns={[{ key: 'ch', label: 'Channel' }, { key: 'peak', label: 'Peak', align: 'right' }, { key: 'rms', label: 'RMS', align: 'right' },
          { key: 'dc', label: 'DC offset', align: 'right' }, { key: 'clip', label: 'Clipped', align: 'right' }]}
        rows={r.chans.map((c, i) => ({ ch: chName(i, r.chans.length), peak: fmtDb(c.peak), rms: fmtDb(c.rms), dc: pct(c.dc), clip: fmtInt(c.clipped) }))} />
    {:else}
      <div class="card p-5 text-fg-2" role="status">No file yet. Results appear here as soon as a file is decoded.</div>
    {/if}
  </div>
</div>
