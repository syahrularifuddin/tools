<script lang="ts">
  import { onMount } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import BlobMedia from '../../components/BlobMedia.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { fmtBytes } from '../../lib/files';
  import { toolState } from '../../lib/tool-state.svelte';
  import { aspectLabel, bitrate, fmtBitrate, fmtTime, type Track } from './logic';
  import { openVideo, probeFps, readContainer, release, VIDEO_ACCEPT } from './video';

  let { slug, initial = [] }: { slug: string; initial?: File[] } = $props();

  interface Info { name: string; size: number; type: string; w: number; h: number; duration: number; fps: number | null; fpsExact: boolean; format: string; tracks: Track[] }
  let file = $state.raw<File | null>(null);
  let info = $state.raw<Info | null>(null);
  let error = $state('');
  let busy = $state(false);
  let gen = 0;
  toolState(slug, {}, () => { file = null; info = null; error = ''; gen++; });

  async function open(files: File[]) {
    const f = files[0];
    const my = ++gen;
    file = f; info = null; error = ''; busy = true;
    let v: HTMLVideoElement | null = null;
    try {
      const [c, el] = await Promise.all([readContainer(f), openVideo(f)]);
      v = el;
      const vt = c?.tracks.find((t) => t.kind === 'video');
      const fps = vt?.fps ?? (await probeFps(v));
      if (my !== gen) return;
      info = {
        name: f.name, size: f.size, type: f.type || 'unknown', w: v.videoWidth, h: v.videoHeight, duration: v.duration,
        fps: fps ?? null, fpsExact: !!vt?.fps, format: c?.format ?? 'Not recognised', tracks: c?.tracks ?? [],
      };
    } catch (e) {
      if (my === gen) error = e instanceof Error ? e.message : 'This file could not be read.';
    } finally {
      if (v) release(v);
      if (my === gen) busy = false;
    }
  }

  const trackLine = (t: Track) => [
    t.codec,
    t.width && t.height ? `${t.width} × ${t.height}` : '',
    t.fps ? `${t.fps} fps` : '',
    t.rate ? `${t.rate / 1000} kHz` : '',
    t.channels ? (t.channels === 1 ? 'mono' : t.channels === 2 ? 'stereo' : `${t.channels} channels`) : '',
  ].filter(Boolean).join(' · ');
  const hasAudio = $derived(info ? info.tracks.some((t) => t.kind === 'audio') : false);
  onMount(() => { if (initial.length) open(initial); });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <FileDrop label="Video" accept={VIDEO_ACCEPT} hint="WebM, MP4, MOV or MKV that your browser can play." onfiles={open} compact={!!file} />
    {#if file && !error}
      <div class="card p-3"><BlobMedia blob={file} label="Preview of {file.name}" class="w-full max-h-96 rounded-md bg-subtle" /></div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0" aria-live="polite">
    {#if error}
      <div class="card p-5 text-danger" role="status">{error}</div>
    {:else if busy}
      <div class="card p-5 text-fg-2" role="status">Reading the video…</div>
    {:else if info}
      <ResultCard tone="primary" label="Resolution" value="{info.w} × {info.h}" sub="{aspectLabel(info.w, info.h)} · {info.w * info.h >= 1e6 ? `${(info.w * info.h / 1e6).toFixed(1)} megapixels` : `${Math.round(info.w * info.h / 1e3)} thousand pixels`}" copy="{info.w}x{info.h}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Duration" value={fmtTime(info.duration)} sub="{+info.duration.toFixed(3)} s" />
        <ResultCard size="sm" label="Frame rate" value={info.fps ? `${info.fps} fps` : '—'} sub={info.fps ? (info.fpsExact ? 'from the file header' : 'measured during playback') : 'could not be measured'} />
        <ResultCard size="sm" label="Overall bitrate" value={fmtBitrate(bitrate(info.size, info.duration))} sub="video and audio together" />
        <ResultCard size="sm" label="File size" value={fmtBytes(info.size)} sub="{info.size.toLocaleString('en-US')} bytes" />
      </div>
      <div class="card p-5 grid gap-3 min-w-0">
        <h2 class="text-sm font-semibold">File and tracks</h2>
        <dl class="grid gap-2 text-sm">
          <div class="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-3"><dt class="text-fg-2">Name</dt><dd class="break-all">{info.name}</dd></div>
          <div class="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-3"><dt class="text-fg-2">Container</dt><dd>{info.format}</dd></div>
          <div class="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-3"><dt class="text-fg-2">MIME type</dt><dd class="break-all">{info.type}</dd></div>
          {#each info.tracks as t, i (i)}
            <div class="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-3"><dt class="text-fg-2">{t.kind === 'video' ? 'Video track' : t.kind === 'audio' ? 'Audio track' : 'Other track'}</dt><dd>{trackLine(t)} <span class="text-fg-3 font-mono text-xs">{t.id}</span></dd></div>
          {/each}
          {#if !info.tracks.length}
            <div class="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-3"><dt class="text-fg-2">Tracks</dt><dd>Codec details aren’t readable for this container; the browser plays the picture.</dd></div>
          {:else if !hasAudio}
            <div class="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-3"><dt class="text-fg-2">Audio</dt><dd>No audio track</dd></div>
          {/if}
        </dl>
      </div>
    {:else}
      <div class="card p-5 text-sm text-fg-2">
        <p class="font-semibold text-fg mb-1">No video opened yet</p>
        <p>Choose a video to see its length, resolution, aspect ratio, frame rate, bitrate and the codecs of its video and audio tracks. The file is read in this tab only.</p>
      </div>
    {/if}
  </div>
</div>
