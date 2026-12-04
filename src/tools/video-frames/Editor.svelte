<script lang="ts">
  import { onMount } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import BlobImg from '../../components/BlobImg.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Range from '../../components/Range.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { canvasToBlob, downloadFiles, fmtBytes, makeCanvas } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { parseNum } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import { fmtTime } from '../video-inspector/logic';
  import { eachFrame, openVideo, release, VIDEO_ACCEPT } from '../video-inspector/video';
  import { frameName, frameTimes, sheetLayout, type Pick } from './logic';

  let { slug, mode = 'frames', initial = [] }: { slug: string; mode?: 'frames' | 'grid'; initial?: File[] } = $props();
  const grid = mode === 'grid';
  const s = toolState(slug, { pick: 'count', count: '12', every: '1', at: '0:01, 0:05', cols: '4', thumb: '320', stamps: true, header: true, format: grid ? 'jpeg' : 'png', quality: 90 },
    () => { ctrl?.abort(); file = null; src = null; frames = []; sheet = null; openError = ''; runError = ''; });

  let file = $state.raw<File | null>(null);
  let src = $state.raw<{ w: number; h: number; duration: number } | null>(null);
  let openError = $state('');
  let frames = $state.raw<{ t: number; name: string; blob: Blob }[]>([]);
  let sheet = $state.raw<{ name: string; blob: Blob; w: number; h: number } | null>(null);
  let progress = $state(-1);
  let runError = $state('');
  let ctrl: AbortController | null = null;
  let gen = 0;

  async function open(files: File[]) {
    ctrl?.abort();
    const f = files[0], my = ++gen;
    file = f; src = null; frames = []; sheet = null; openError = ''; runError = '';
    let v: HTMLVideoElement | null = null;
    try {
      v = await openVideo(f);
      if (my === gen) src = { w: v.videoWidth, h: v.videoHeight, duration: v.duration };
    } catch (e) {
      if (my === gen) openError = e instanceof Error ? e.message : 'This video could not be opened.';
    } finally { if (v) release(v); }
  }

  const sel = $derived(src ? frameTimes(src.duration, grid ? 'count' : (s.pick as Pick), { count: parseNum(s.count), every: parseNum(s.every), at: s.at }) : null);
  const layout = $derived(src && grid ? sheetLayout(parseNum(s.count), parseNum(s.cols), src.w, src.h, parseNum(s.thumb), { header: s.header ? 44 : 0 }) : null);
  const error = $derived((sel && 'error' in sel && sel.error) || (layout && 'error' in layout && layout.error) || '');
  const ext = $derived(s.format === 'jpeg' ? 'jpg' : 'png');
  const mime = $derived(s.format === 'jpeg' ? 'image/jpeg' : 'image/png');

  onMount(() => { const stop = () => ctrl?.abort(); window.addEventListener('pagehide', stop); return () => { window.removeEventListener('pagehide', stop); stop(); }; });

  async function run() {
    if (!file || !src || !sel || 'error' in sel || error) return;
    ctrl?.abort();
    const c = (ctrl = new AbortController());
    const f = file, info = src, times = sel.times, type = mime, q = s.quality / 100, e = ext;
    runError = ''; progress = 0; frames = []; sheet = null;
    let v: HTMLVideoElement | null = null;
    try {
      v = await openVideo(f);
      const vid = v;
      const prog = (x: number) => { if (ctrl === c) progress = x; };
      if (grid && layout && !('error' in layout)) {
        const L = layout;
        const { canvas, ctx } = makeCanvas(L.width, L.height);
        ctx.fillStyle = '#16181d';
        ctx.fillRect(0, 0, L.width, L.height);
        const fs = Math.max(11, Math.round(L.cellW / 18));
        await eachFrame(vid, times, (i, t) => {
          const { x, y } = L.cells[i];
          ctx.drawImage(vid, x, y, L.cellW, L.cellH);
          if (s.stamps) {
            const label = fmtTime(t, 1);
            ctx.font = `600 ${fs}px system-ui, sans-serif`;
            const w = ctx.measureText(label).width + fs * 0.8;
            ctx.fillStyle = 'rgba(0,0,0,0.65)';
            ctx.fillRect(x + L.cellW - w - 4, y + L.cellH - fs * 1.6 - 4, w, fs * 1.6);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(label, x + L.cellW - w - 4 + fs * 0.4, y + L.cellH - 4 - fs * 0.45);
          }
        }, prog, c.signal);
        if (L.header) {
          ctx.fillStyle = '#ffffff';
          ctx.font = '600 16px system-ui, sans-serif';
          ctx.fillText(f.name.slice(0, 80), L.gap, 28, L.width - 2 * L.gap - 260);
          ctx.font = '14px system-ui, sans-serif';
          ctx.fillStyle = '#c4c8ce';
          const meta = `${fmtTime(info.duration, 0)} · ${info.w} × ${info.h} · ${fmtBytes(f.size)}`;
          ctx.fillText(meta, Math.max(L.gap, L.width - L.gap - ctx.measureText(meta).width), 28);
        }
        const blob = await canvasToBlob(canvas, type, q);
        canvas.width = 0;
        if (ctrl === c) sheet = { name: `${f.name.replace(/\.[^./\\]+$/, '') || 'video'}-contact-sheet.${e}`, blob, w: L.width, h: L.height };
      } else {
        const { canvas, ctx } = makeCanvas(info.w, info.h);
        const out: { t: number; name: string; blob: Blob }[] = [];
        await eachFrame(vid, times, async (i, t) => {
          ctx.drawImage(vid, 0, 0, info.w, info.h);
          out.push({ t, name: frameName(f.name, i, t, e), blob: await canvasToBlob(canvas, type, q) });
          if (ctrl === c && (i < 12 || i % 10 === 0)) frames = [...out];
        }, prog, c.signal);
        canvas.width = 0;
        if (ctrl === c) frames = out;
      }
    } catch (err) {
      if (ctrl === c && !(err instanceof DOMException && err.name === 'AbortError')) runError = err instanceof Error ? err.message : 'Frames could not be read.';
    } finally {
      if (v) release(v);
      if (ctrl === c) { progress = -1; ctrl = null; }
    }
  }
  const cancel = () => { ctrl?.abort(); ctrl = null; progress = -1; };
  const total = $derived(frames.reduce((a, f) => a + f.blob.size, 0));
  const action = grid ? 'Make contact sheet' : 'Grab frames';
  onMount(() => { if (initial.length) open(initial); });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <FileDrop label="Video" accept={VIDEO_ACCEPT} hint="WebM, MP4, MOV or MKV that your browser can play." onfiles={open} compact={!!file} />
    {#if openError}
      <div class="card p-5 text-danger" role="status">{openError}</div>
    {:else if sheet}
      <div class="card p-4 grid gap-3 min-w-0">
        <div class="rounded-md bg-subtle p-2 overflow-auto max-h-[560px]"><BlobImg blob={sheet.blob} alt="Contact sheet of {file?.name ?? 'the video'}" class="max-w-full h-auto mx-auto" /></div>
        <div class="rounded-lg border border-primary/20 bg-tint p-4 grid gap-1" aria-live="polite">
          <p class="text-[13px] font-medium text-fg-2 break-all">{sheet.name}</p>
          <p class="text-2xl font-bold text-primary tabular">{fmtBytes(sheet.blob.size)}<span class="ml-2 text-base font-semibold text-fg-2">· {sheet.w} × {sheet.h}</span></p>
          <div class="mt-2"><button type="button" class="btn btn-primary btn-sm" onclick={() => sheet && downloadBlob(sheet.blob, sheet.name)}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download sheet</button></div>
        </div>
      </div>
    {:else if frames.length}
      <div class="card min-w-0">
        <div class="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-line">
          <p class="text-sm" aria-live="polite"><strong>{frames.length} frames</strong><span class="text-fg-2"> · {fmtBytes(total)} in all</span></p>
          {#if progress < 0}
            <button type="button" class="btn btn-secondary btn-sm" onclick={() => downloadFiles(frames.map((f) => ({ name: f.name, data: f.blob })), `${file?.name.replace(/\.[^./\\]+$/, '') || 'video'}-frames.zip`)}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>{frames.length > 1 ? 'Download all (ZIP)' : 'Download'}</button>
          {/if}
        </div>
        <ul class="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 max-h-[640px] overflow-auto">
          {#each frames as f (f.name)}
            <li class="grid gap-1 min-w-0">
              <BlobImg blob={f.blob} alt="Frame at {fmtTime(f.t)}" class="w-full h-auto rounded-md bg-subtle" />
              <div class="flex items-center justify-between gap-1">
                <span class="text-xs text-fg-2 tabular truncate">{fmtTime(f.t)} · {fmtBytes(f.blob.size)}</span>
                <button type="button" class="btn btn-icon btn-ghost btn-sm" aria-label="Download {f.name}" onclick={() => downloadBlob(f.blob, f.name)}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span></button>
              </div>
            </li>
          {/each}
        </ul>
      </div>
    {:else if file && !src}
      <div class="card p-5 text-fg-2" role="status">Opening the video…</div>
    {:else if !file}
      <div class="card p-5 text-sm text-fg-2">
        <p class="font-semibold text-fg mb-1">No video chosen yet</p>
        <p>{grid ? 'Choose a video to lay out evenly spaced thumbnails, with timestamps, on one image: a quick overview of the whole video.' : 'Choose a video to save still frames as PNG or JPEG: a number of evenly spaced frames, one every few seconds, or at the exact times you type.'} Everything runs in this tab.</p>
      </div>
    {/if}
  </div>

  <div class="card p-5 grid gap-4 min-w-0">
    {#if src && file}<p class="text-[13px] text-fg-2">{file.name}: {src.w} × {src.h} · {fmtTime(src.duration)}</p>{/if}
    {#if grid}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Thumbnails" bind:value={s.count} integer min={1} max={200} />
        <NumberInput label="Columns" bind:value={s.cols} integer min={1} max={20} />
      </div>
      <NumberInput label="Thumbnail width" bind:value={s.thumb} suffix="px" integer min={32} max={1920} />
      <div class="flex flex-wrap gap-x-6">
        <Toggle label="Timestamps" bind:checked={s.stamps} />
        <Toggle label="Header with file details" bind:checked={s.header} />
      </div>
    {:else}
      <Segmented label="Which frames" bind:value={s.pick} options={[{ value: 'count', label: 'Evenly spaced' }, { value: 'every', label: 'Every N seconds' }, { value: 'at', label: 'At times' }]} />
      {#if s.pick === 'count'}
        <NumberInput label="Number of frames" bind:value={s.count} integer min={1} max={200} hint="Taken from the middle of equal slices of the video." />
      {:else if s.pick === 'every'}
        <NumberInput label="Interval" bind:value={s.every} suffix="s" min={0.04} hint="Starting at 0:00. Up to 200 frames." />
      {:else}
        <TextField label="Times" bind:value={s.at} placeholder="0:05, 12.5, 1:00" hint="Seconds or m:ss, separated by commas or spaces." />
      {/if}
    {/if}
    <Segmented label="Image format" bind:value={s.format} options={[{ value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPEG' }]} />
    {#if s.format === 'jpeg'}<Range label="JPEG quality" bind:value={s.quality} min={30} max={100} suffix="%" />{/if}

    {#if error}
      <p class="hint-error" role="status">{error}</p>
    {:else if sel && 'times' in sel}
      <p class="text-sm text-fg-2">{sel.times.length} {sel.times.length === 1 ? 'frame' : 'frames'}{sel.capped ? ' (limited to the first 200)' : ''}{layout && 'width' in layout ? ` · sheet ${layout.width} × ${layout.height} px` : ''}</p>
    {/if}
    {#if runError}<p class="hint-error" role="status">{runError}</p>{/if}
    {#if progress >= 0}
      <div class="grid gap-2" aria-live="polite">
        <progress class="w-full accent-primary" max="1" value={progress} aria-label="Progress"></progress>
        <div class="flex items-center justify-between gap-3">
          <p class="text-sm text-fg-2 tabular">{Math.round(progress * 100)} %</p>
          <button type="button" class="btn btn-secondary btn-sm" onclick={cancel}>Cancel</button>
        </div>
      </div>
    {:else}
      <button type="button" class="btn btn-primary" disabled={!src || !!error} onclick={run}>{action}</button>
    {/if}
    <p class="text-[13px] text-fg-3">Frames are drawn from the video in this tab. Nothing is uploaded.</p>
  </div>
</div>
