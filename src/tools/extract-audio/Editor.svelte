<script lang="ts">
  import { onMount } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import BlobMedia from '../../components/BlobMedia.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtBytes } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import { fmtTime } from '../video-inspector/logic';
  import { readContainer } from '../video-inspector/video';
  import { blobMedia, release } from '../../lib/media';
  import { BITS, audioName, channelLabel, checkSize, decodeRate, encodeWav, mapChannels, type Bits } from './logic';

  let { slug, initial = [] }: { slug: string; initial?: File[] } = $props();
  const s = toolState(slug, { rate: 'original', channels: 'keep', bits: '16' }, () => { file = null; out = null; error = ''; });

  let file = $state.raw<File | null>(null);
  let fileRate = $state<number | undefined>(undefined);
  let noAudio = $state(false);
  let out = $state.raw<{ blob: Blob; name: string; seconds: number; rate: number; channels: number } | null>(null);
  let error = $state('');
  let busy = $state(false);
  let gen = 0, opening = 0;
  // The decoded sound of the current file at one rate: changing channels or bit depth only re-encodes.
  let cache: { f: File; rate: number; buf: AudioBuffer } | null = null;

  /** Length from the file's metadata (no decoding); NaN when the browser can't tell. */
  async function metaSeconds(f: File): Promise<number> {
    try { const el = await blobMedia(f, 'audio'); const d = el.duration; release(el); return d; } catch { return NaN; }
  }

  async function open(files: File[]) {
    const f = files[0], my = ++opening;
    out = null; error = ''; fileRate = undefined; noAudio = false; cache = null;
    const big = checkSize(f.size);
    if (big) { file = null; error = big; return; }
    const [c, secs] = await Promise.all([readContainer(f), metaSeconds(f)]);
    if (my !== opening) return;
    // Refuse long files before decoding them (the decoded check below catches files without a length).
    const long = Number.isFinite(secs) ? checkSize(f.size, secs) : null;
    if (long) { file = null; error = long; return; }
    const a = c?.tracks.find((t) => t.kind === 'audio');
    fileRate = a?.rate;
    noAudio = !!c?.tracks.length && !a;
    file = f;
  }

  $effect(() => {
    const f = file, choice = s.rate, mix = s.channels === 'mono', bits = s.bits as Bits, fr = fileRate, none = noAudio;
    const my = ++gen;
    if (!f) return;
    if (none) { error = 'This video has no audio track.'; out = null; return; }
    busy = true; error = '';
    (async () => {
      try {
        const rate = decodeRate(choice, fr);
        let buf = cache?.f === f && cache.rate === rate ? cache.buf : null;
        if (!buf) {
          cache = null;
          buf = await new OfflineAudioContext(1, 1, rate).decodeAudioData(await f.arrayBuffer());
          if (file === f) cache = { f, rate, buf };
        }
        if (my !== gen) return;
        const tooBig = checkSize(f.size, buf.duration, rate, mix ? 1 : buf.numberOfChannels, bits);
        if (tooBig) throw new Error(tooBig);
        const a = mapChannels({ rate, channels: Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i)) }, mix ? 'mix' : 'keep');
        const bytes = encodeWav(a, bits);
        if (my === gen) out = { blob: new Blob([bytes], { type: 'audio/wav' }), name: audioName(f.name), seconds: buf.duration, rate, channels: a.channels.length };
      } catch (e) {
        if (my === gen) { out = null; error = e instanceof Error && !(e instanceof DOMException) ? e.message : "No audio could be decoded: the video has no sound track, or your browser can't decode its audio codec."; }
      } finally {
        if (my === gen) busy = false;
      }
    })();
  });

  const rates = $derived([{ value: 'original', label: fileRate ? `Original (${fileRate / 1000} kHz)` : 'Original' }, ...['48000', '44100', '32000', '22050', '16000'].map((v) => ({ value: v, label: `${Number(v) / 1000} kHz` }))]);
  onMount(() => { if (initial.length) open(initial); });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <FileDrop label="Video" accept="video/*,audio/*,.webm,.mkv,.mp4,.m4v,.mov,.ogv" hint="WebM, MP4, MOV or MKV with a sound track." onfiles={open} compact={!!file} />
    {#if error}
      <div class="card p-5 text-danger" role="status">{error}</div>
    {:else if busy}
      <div class="card p-5 text-fg-2" role="status">Decoding the sound…</div>
    {:else if out}
      <div class="card p-4 grid gap-3 min-w-0">
        <BlobMedia blob={out.blob} kind="audio" label="Extracted audio" class="w-full" />
        <div class="rounded-lg border border-primary/20 bg-tint p-4 grid gap-1" aria-live="polite">
          <p class="text-[13px] font-medium text-fg-2 break-all">{out.name}</p>
          <p class="text-2xl font-bold text-primary tabular">{fmtBytes(out.blob.size)}<span class="ml-2 text-base font-semibold text-fg-2">· {fmtTime(out.seconds)}</span></p>
          <p class="text-[13px] text-fg-2">WAV · {out.rate / 1000} kHz · {channelLabel(out.channels)} · {BITS.find((b) => b.value === s.bits)?.label}</p>
          <div class="mt-2"><button type="button" class="btn btn-primary btn-sm" onclick={() => out && downloadBlob(out.blob, out.name)}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download {out.name}</button></div>
        </div>
      </div>
    {:else}
      <div class="card p-5 text-sm text-fg-2">
        <p class="font-semibold text-fg mb-1">No video chosen yet</p>
        <p>Choose a video to save its sound track as a WAV file you can open in any audio editor. The sound is decoded in this tab.</p>
      </div>
    {/if}
  </div>

  <div class="card p-5 grid gap-4 min-w-0">
    <Select label="Sample rate" bind:value={s.rate} options={rates} />
    <Segmented label="Channels" bind:value={s.channels} options={[{ value: 'keep', label: 'As in the video' }, { value: 'mono', label: 'Mix to mono' }]} />
    <Segmented label="Bit depth" bind:value={s.bits} options={BITS} />
    <p class="text-[13px] text-fg-3">WAV is uncompressed: about 10 MB per minute of 48 kHz stereo at 16-bit. Nothing is uploaded.</p>
  </div>
</div>
