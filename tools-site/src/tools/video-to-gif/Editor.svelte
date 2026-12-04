<script lang="ts">
  import { onMount } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import BlobMedia from '../../components/BlobMedia.svelte';
  import BlobImg from '../../components/BlobImg.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtBytes, makeCanvas } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { parseNum } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import { fmtTime } from '../video-inspector/logic';
  import { eachFrame, openVideo, release, VIDEO_ACCEPT } from '../video-inspector/video';
  import { gifName, gifPlan, MAX_SECONDS } from './logic';

  let { slug, initial = [] }: { slug: string; initial?: File[] } = $props();
  const s = toolState(slug, { start: '0', length: '5', fps: '10', width: '480', colors: '256', loop: true },
    () => { ctrl?.abort(); gen++; file = null; src = null; out = null; openError = ''; runError = ''; });

  let file = $state.raw<File | null>(null);
  let src = $state.raw<{ w: number; h: number; duration: number } | null>(null);
  let openError = $state('');
  let out = $state.raw<{ blob: Blob; name: string; w: number; h: number; frames: number } | null>(null);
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
      v = await openVideo(f);
      if (my === gen) src = { w: v.videoWidth, h: v.videoHeight, duration: v.duration };
    } catch (e) {
      if (my === gen) openError = e instanceof Error ? e.message : 'This video could not be opened.';
    } finally { if (v) release(v); }
  }

  const p = $derived(src ? gifPlan({ duration: src.duration, srcW: src.w, srcH: src.h, start: s.start, length: parseNum(s.length), fps: parseNum(s.fps), width: parseNum(s.width) }) : null);
  onMount(() => { const stop = () => ctrl?.abort(); window.addEventListener('pagehide', stop); return () => { window.removeEventListener('pagehide', stop); stop(); }; });

  async function run() {
    if (!file || !p || 'error' in p) return;
    ctrl?.abort();
    const c = (ctrl = new AbortController());
    const plan = p, f = file, colors = Number(s.colors), repeat = s.loop ? 0 : -1;
    runError = ''; out = null; progress = 0;
    let v: HTMLVideoElement | null = null;
    try {
      const [{ GIFEncoder, quantize, applyPalette }, el] = await Promise.all([import('gifenc'), openVideo(f)]);
      v = el;
      const vid = v;
      const gif = GIFEncoder();
      const { canvas, ctx } = makeCanvas(plan.w, plan.h);
      await eachFrame(vid, plan.times, (i) => {
        ctx.drawImage(vid, 0, 0, plan.w, plan.h);
        const rgba = ctx.getImageData(0, 0, plan.w, plan.h).data;
        const palette = quantize(rgba, colors);
        gif.writeFrame(applyPalette(rgba, palette), plan.w, plan.h, { palette, delay: plan.delayMs, ...(i === 0 ? { repeat } : {}) });
      }, (x) => { if (ctrl === c) progress = x * 0.98; }, c.signal);
      gif.finish();
      canvas.width = 0;
      const blob = new Blob([gif.bytes() as Uint8Array<ArrayBuffer>], { type: 'image/gif' });
      if (ctrl === c) out = { blob, name: gifName(f.name), w: plan.w, h: plan.h, frames: plan.times.length };
    } catch (e) {
      if (ctrl === c && !(e instanceof DOMException && e.name === 'AbortError')) runError = e instanceof Error ? e.message : 'The GIF could not be made.';
    } finally {
      if (v) release(v);
      if (ctrl === c) { progress = -1; ctrl = null; }
    }
  }
  const cancel = () => { ctrl?.abort(); ctrl = null; progress = -1; };
  onMount(() => { if (initial.length) open(initial); });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <FileDrop label="Video" accept={VIDEO_ACCEPT} hint="WebM, MP4, MOV or MKV that your browser can play." onfiles={open} compact={!!file} />
    {#if openError}
      <div class="card p-5 text-danger" role="status">{openError}</div>
    {:else if out}
      <div class="card p-4 grid gap-3 min-w-0">
        <div class="rounded-md bg-subtle grid place-items-center p-2 overflow-hidden"><BlobImg blob={out.blob} alt="The animated GIF" class="max-w-full h-auto" /></div>
        <div class="rounded-lg border border-primary/20 bg-tint p-4 grid gap-1" aria-live="polite">
          <p class="text-[13px] font-medium text-fg-2 break-all">{out.name}</p>
          <p class="text-2xl font-bold text-primary tabular">{fmtBytes(out.blob.size)}<span class="ml-2 text-base font-semibold text-fg-2">· {out.w} × {out.h} · {out.frames} frames</span></p>
          <div class="mt-2"><button type="button" class="btn btn-primary btn-sm" onclick={() => out && downloadBlob(out.blob, out.name)}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download GIF</button></div>
        </div>
      </div>
    {:else if file && src}
      <div class="card p-3 grid gap-2">
        <BlobMedia blob={file} label="Original video" class="w-full max-h-80 rounded-md bg-subtle" />
        <p class="text-[13px] text-fg-2 px-1">{src.w} × {src.h} · {fmtTime(src.duration)} · {fmtBytes(file.size)}</p>
      </div>
    {:else if file}
      <div class="card p-5 text-fg-2" role="status">Opening the video…</div>
    {:else}
      <div class="card p-5 text-sm text-fg-2">
        <p class="font-semibold text-fg mb-1">No video chosen yet</p>
        <p>Choose a video, pick the part you want (up to {MAX_SECONDS} seconds), the frame rate and width, then press <strong class="text-fg">Make GIF</strong>. Frames are taken and encoded in this tab.</p>
      </div>
    {/if}
  </div>

  <div class="card p-5 grid gap-4 min-w-0">
    <div class="grid grid-cols-2 gap-3">
      <TextField label="Start" bind:value={s.start} placeholder="0:00" hint="Seconds or m:ss" />
      <NumberInput label="Length" bind:value={s.length} suffix="s" min={0.1} max={MAX_SECONDS} />
      <Select label="Frame rate" bind:value={s.fps} options={['5', '8', '10', '12', '15', '20', '25'].map((v) => ({ value: v, label: `${v} fps` }))} />
      <NumberInput label="Width" bind:value={s.width} suffix="px" integer min={32} max={800} />
    </div>
    <Select label="Colours per frame" bind:value={s.colors} options={[{ value: '256', label: '256 (best)' }, { value: '128', label: '128' }, { value: '64', label: '64 (smaller)' }, { value: '32', label: '32 (smallest)' }]} />
    <Toggle label="Loop forever" bind:checked={s.loop} />

    {#if p && 'error' in p}
      <p class="hint-error" role="status">{p.error}</p>
    {:else if p}
      <p class="text-sm text-fg-2">{p.times.length} frames at {p.realFps} fps · <span class="tabular">{p.w} × {p.h}</span>{p.notes.length ? ` · ${p.notes.join(' · ')}` : ''}</p>
    {/if}
    {#if runError}<p class="hint-error" role="status">{runError}</p>{/if}
    {#if progress >= 0}
      <div class="grid gap-2" aria-live="polite">
        <progress class="w-full accent-primary" max="1" value={progress} aria-label="GIF progress"></progress>
        <div class="flex items-center justify-between gap-3">
          <p class="text-sm text-fg-2 tabular">{Math.round(progress * 100)} %</p>
          <button type="button" class="btn btn-secondary btn-sm" onclick={cancel}>Cancel</button>
        </div>
      </div>
    {:else}
      <button type="button" class="btn btn-primary" disabled={!p || 'error' in p} onclick={run}>Make GIF</button>
    {/if}
    <p class="text-[13px] text-fg-3">GIFs hold 256 colours per frame and no sound, so they get large fast: short clips at 10–15 fps and 480 px wide work best. Nothing is uploaded.</p>
  </div>
</div>
