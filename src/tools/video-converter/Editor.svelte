<script lang="ts">
  import { onMount } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import BlobMedia from '../../components/BlobMedia.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtBytes } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { parseNum } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import { fmtTime } from '../video-inspector/logic';
  import { openVideo, readContainer, release, VIDEO_ACCEPT } from '../video-inspector/video';
  import { FORMATS, RATIOS, outName, pickMime, plan, type Focus, type Format, type Quality, type Rotation } from './logic';

  let { slug, focus = '', initial = [] }: { slug: string; focus?: Focus; initial?: File[] } = $props();
  const f0 = focus;
  const s = toolState(slug, {
    start: '0', end: '', crop: f0 === 'crop' ? '1:1' : 'none', cx: '0', cy: '0', cw: '', ch: '',
    rotate: f0 === 'rotate' ? '90' : '0', flipH: false, flipV: false,
    size: f0 === 'resize' ? '720' : 'original', width: '640', speed: f0 === 'speed' ? '2' : '1',
    audio: f0 === 'mute' ? 'mute' : 'keep', quality: f0 === 'compress' ? 'low' : 'medium', kbps: '1000', format: 'webm-vp9',
  }, () => { ctrl?.abort(); gen++; file = null; src = null; out = null; openError = ''; runError = ''; });
  const show = (k: Focus) => !focus || focus === k || (focus === 'compress' && k === 'resize');

  let file = $state.raw<File | null>(null);
  let src = $state.raw<{ w: number; h: number; duration: number; audio: boolean } | null>(null);
  let openError = $state('');
  let out = $state.raw<{ blob: Blob; name: string; w: number; h: number; seconds: number } | null>(null);
  let progress = $state(-1);
  let runError = $state('');
  let ctrl: AbortController | null = null;
  let gen = 0;

  async function open(files: File[]) {
    ctrl?.abort();
    const f = files[0], my = ++gen;
    file = f; src = null; out = null; openError = ''; runError = '';
    let v: HTMLVideoElement | null = null;
    try {
      const [c, el] = await Promise.all([readContainer(f), openVideo(f)]);
      v = el;
      if (my !== gen) return;
      src = { w: v.videoWidth, h: v.videoHeight, duration: v.duration, audio: !c?.tracks.length || c.tracks.some((t) => t.kind === 'audio') };
      // A custom crop belongs to one video: start each new one from the full frame.
      s.cx = '0'; s.cy = '0'; s.cw = String(v.videoWidth); s.ch = String(v.videoHeight);
    } catch (e) {
      if (my === gen) openError = e instanceof Error ? e.message : 'This video could not be opened.';
    } finally { if (v) release(v); }
  }

  let supported = $state<Format[] | null>(null);
  let canRecord = $state(true);
  onMount(() => {
    canRecord = typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';
    if (canRecord) supported = FORMATS.filter((f) => pickMime(f.value, (t) => MediaRecorder.isTypeSupported(t))).map((f) => f.value);
    const stop = () => ctrl?.abort();
    window.addEventListener('pagehide', stop);
    return () => { window.removeEventListener('pagehide', stop); stop(); };
  });
  const formats = $derived(FORMATS.filter((f) => !supported || supported.includes(f.value)).map((f) => ({ value: f.value, label: f.label })));
  $effect(() => { if (supported?.length && !supported.includes(s.format as Format)) s.format = supported[0]; });

  const p = $derived(src ? plan({
    srcW: src.w, srcH: src.h, duration: src.duration, start: s.start, end: s.end,
    crop: s.crop, cropRect: { x: parseNum(s.cx), y: parseNum(s.cy), w: parseNum(s.cw), h: parseNum(s.ch) },
    rotate: Number(s.rotate) as Rotation, flipH: s.flipH, flipV: s.flipV, size: s.size, width: parseNum(s.width),
    speed: Number(s.speed), mute: s.audio === 'mute' || !src.audio, quality: s.quality as Quality, kbps: parseNum(s.kbps),
  }) : null);
  const fmt = $derived(FORMATS.find((f) => f.value === s.format) ?? FORMATS[0]);
  const action = $derived(({ '': 'Convert', trim: 'Trim video', crop: 'Crop video', resize: 'Resize video', compress: 'Compress video', rotate: 'Rotate video', speed: 'Change speed', mute: 'Remove audio' } as const)[focus]);

  async function run() {
    if (!file || !p || 'error' in p) return;
    const mime = pickMime(s.format as Format, (t) => MediaRecorder.isTypeSupported(t));
    if (!mime) { runError = "This browser can't record that format. Choose another one."; return; }
    ctrl?.abort();
    const c = (ctrl = new AbortController());
    runError = ''; out = null; progress = 0;
    const job = { plan: p, rotate: Number(s.rotate) as Rotation, flipH: s.flipH, flipV: s.flipV, mime, withAudio: !!src?.audio };
    const name = outName(file.name, focus, fmt.ext, p.speed);
    try {
      const { reencode } = await import('./encode');
      const blob = await reencode(file, job, (x) => { if (ctrl === c) progress = x; }, c.signal);
      if (ctrl === c) out = { blob, name, w: p.outW, h: p.outH, seconds: p.outSeconds };
    } catch (e) {
      if (ctrl === c && !(e instanceof DOMException && e.name === 'AbortError')) runError = e instanceof Error ? e.message : 'Re-encoding failed.';
    } finally {
      if (ctrl === c) { progress = -1; ctrl = null; }
    }
  }
  const cancel = () => { ctrl?.abort(); ctrl = null; progress = -1; };
  const busy = $derived(progress >= 0);
  const speeds = ['0.25', '0.5', '0.75', '1', '1.25', '1.5', '2', '3', '4'].map((v) => ({ value: v, label: `${v}×` }));
  onMount(() => { if (initial.length) open(initial); });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <FileDrop label="Video" accept={VIDEO_ACCEPT} hint="WebM, MP4, MOV or MKV that your browser can play." onfiles={open} compact={!!file} />
    {#if openError}
      <div class="card p-5 text-danger" role="status">{openError}</div>
    {:else if file && src}
      <div class="card p-3 grid gap-2">
        <BlobMedia blob={file} label="Original video" class="w-full max-h-80 rounded-md bg-subtle" />
        <p class="text-[13px] text-fg-2 px-1">Original: {src.w} × {src.h} · {fmtTime(src.duration)} · {fmtBytes(file.size)}{src.audio ? '' : ' · no audio track'}</p>
      </div>
    {:else if file}
      <div class="card p-5 text-fg-2" role="status">Opening the video…</div>
    {:else}
      <div class="card p-5 text-sm text-fg-2">
        <p class="font-semibold text-fg mb-1">No video chosen yet</p>
        <p>Choose a video, set the options, then press <strong class="text-fg">{action}</strong>. The video plays into a canvas in this tab and is recorded again as {focus ? 'WebM or MP4' : 'the format you pick'}; it takes as long as the result plays.</p>
      </div>
    {/if}

    {#if out}
      <div class="card p-4 grid gap-3 min-w-0">
        <BlobMedia blob={out.blob} label="Result video" class="w-full max-h-80 rounded-md bg-subtle" />
        <div class="rounded-lg border border-primary/20 bg-tint p-4 grid gap-1" aria-live="polite">
          <p class="text-[13px] font-medium text-fg-2 break-all">{out.name}</p>
          <p class="text-2xl font-bold text-primary tabular">{fmtBytes(out.blob.size)}<span class="ml-2 text-base font-semibold text-fg-2">· {out.w} × {out.h} · {fmtTime(out.seconds)}</span></p>
          {#if file}<p class="text-[13px] text-fg-2">Original {fmtBytes(file.size)}</p>{/if}
          <div class="mt-2"><button type="button" class="btn btn-primary btn-sm" onclick={() => out && downloadBlob(out.blob, out.name)}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download {out.name}</button></div>
        </div>
      </div>
    {/if}
  </div>

  <div class="card p-5 grid gap-4 min-w-0">
    {#if !canRecord}
      <p class="text-sm text-danger" role="status">This browser can't record video from a canvas (MediaRecorder or captureStream is missing). Try a current Chrome, Edge or Firefox.</p>
    {/if}
    {#if show('trim')}
      <div class="grid grid-cols-2 gap-3">
        <TextField label="Start" bind:value={s.start} placeholder="0:00" hint="Seconds or m:ss" />
        <TextField label="End" bind:value={s.end} placeholder={src ? fmtTime(src.duration, 1) : 'end'} hint="Empty = to the end" />
      </div>
    {/if}
    {#if show('crop')}
      <Select label="Crop" bind:value={s.crop} options={[{ value: 'none', label: 'No crop' }, ...RATIOS.map((r) => ({ value: r, label: `${r} (centred)` })), { value: 'custom', label: 'Custom area' }]} />
      {#if s.crop === 'custom'}
        <div class="grid grid-cols-2 gap-3">
          <NumberInput label="Left" bind:value={s.cx} suffix="px" integer min={0} />
          <NumberInput label="Top" bind:value={s.cy} suffix="px" integer min={0} />
          <NumberInput label="Crop width" bind:value={s.cw} suffix="px" integer min={16} />
          <NumberInput label="Crop height" bind:value={s.ch} suffix="px" integer min={16} />
        </div>
      {/if}
    {/if}
    {#if show('rotate')}
      <Segmented label="Rotate clockwise" bind:value={s.rotate} options={[{ value: '0', label: '0°' }, { value: '90', label: '90°' }, { value: '180', label: '180°' }, { value: '270', label: '270°' }]} />
      <div class="flex flex-wrap gap-x-6">
        <Toggle label="Mirror left–right" bind:checked={s.flipH} />
        <Toggle label="Flip upside down" bind:checked={s.flipV} />
      </div>
    {/if}
    {#if show('resize')}
      <Select label="Size" bind:value={s.size} options={[{ value: 'original', label: 'Keep size' }, { value: '2160', label: '2160p (4K)' }, { value: '1440', label: '1440p' }, { value: '1080', label: '1080p' }, { value: '720', label: '720p' }, { value: '480', label: '480p' }, { value: '360', label: '360p' }, { value: '240', label: '240p' }, { value: 'custom', label: 'Custom width' }]} hint="p = the shorter side, so it works for portrait video too. Never upscales." />
      {#if s.size === 'custom'}<NumberInput label="Width" bind:value={s.width} suffix="px" integer min={16} max={4096} hint="Height follows the aspect ratio." />{/if}
    {/if}
    {#if show('speed')}
      <Select label="Speed" bind:value={s.speed} options={speeds} hint="Audio keeps its pitch. Slow speeds take longer to process." />
    {/if}
    {#if show('mute')}
      <Segmented label="Audio" bind:value={s.audio} options={[{ value: 'keep', label: 'Keep audio' }, { value: 'mute', label: 'Remove audio' }]} />
    {/if}
    <div class="grid gap-4 border-t border-line pt-4">
      <Select label="Format" bind:value={s.format} options={formats} hint={s.format === 'mp4' ? 'MP4 is offered because this browser can record it.' : 'WebM plays in every modern browser and in VLC.'} />
      {#if !focus || focus === 'compress'}
        <Segmented label="Quality" bind:value={s.quality} options={[{ value: 'high', label: 'High' }, { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Small file' }, { value: 'custom', label: 'Bitrate' }]} />
        {#if s.quality === 'custom'}<NumberInput label="Video bitrate" bind:value={s.kbps} suffix="kbit/s" min={100} max={25000} />{/if}
      {/if}
    </div>

    {#if p && 'error' in p}
      <p class="hint-error" role="status">{p.error}</p>
    {:else if p}
      <p class="text-sm text-fg-2" aria-live="polite">Result: <strong class="text-fg tabular">{p.outW} × {p.outH}</strong> · {fmtTime(p.outSeconds)} · about {fmtBytes(p.estBytes)}{p.mute ? ' · no audio' : ''}{p.notes.length ? ` · ${p.notes.join(' · ')}` : ''}</p>
    {/if}
    {#if runError}<p class="hint-error" role="status">{runError}</p>{/if}

    {#if busy}
      <div class="grid gap-2" aria-live="polite">
        <progress class="w-full accent-primary" max="1" value={progress} aria-label="Re-encoding progress"></progress>
        <div class="flex items-center justify-between gap-3">
          <p class="text-sm text-fg-2 tabular">{Math.round(progress * 100)} % · keep this tab in front</p>
          <button type="button" class="btn btn-secondary btn-sm" onclick={cancel}>Cancel</button>
        </div>
      </div>
    {:else}
      <button type="button" class="btn btn-primary" disabled={!p || 'error' in p || !canRecord} onclick={run}>{action}</button>
    {/if}
    <p class="text-[13px] text-fg-3">Processed in this tab with your browser's own encoder. Nothing is uploaded.</p>
  </div>
</div>
