<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import Select from '../../components/Select.svelte';
  import TextField from '../../components/TextField.svelte';
  import Field from '../../components/Field.svelte';
  import { untrack } from 'svelte';
  import { fmtBytes } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import Preview from '../image-convert/Preview.svelte';
  import type { Source } from '../image-convert/image';
  import { ACCEPT, outName } from '../image-convert/formats';
  import { parseRatio } from '../image-transform/logic';
  import type { Rect } from '../image-resize/logic';
  import { HANDLES, clampRect, dragRect, fitRatio, setSide, type Handle } from './logic';

  let { s, initial = [] }: { s: { ratio: string; custom: string }; initial?: File[] } = $props();

  let file = $state<File | null>(null);
  let src = $state.raw<Source | null>(null);
  let error = $state('');
  let crop = $state<Rect>({ x: 0, y: 0, w: 1, h: 1 });
  let out = $state.raw<{ blob: Blob; name: string; w: number; h: number } | null>(null);
  let busy = $state(false);
  let box = $state<HTMLDivElement>();

  const ratio = $derived(s.ratio === 'free' ? null : parseRatio(s.ratio === 'custom' ? s.custom : s.ratio));
  const ratioError = $derived(s.ratio === 'custom' && !ratio ? 'Enter a ratio like 3:2 or 1.5' : '');
  const W = $derived(src?.width ?? 1), H = $derived(src?.height ?? 1);

  async function open(files: File[]) {
    const f = files[0];
    src = null; out = null; error = ''; file = f;
    try {
      const next = await (await import('../image-convert/image')).openImage(f);
      if (file !== f) { next.close(); return; }
      src = next;
      crop = fitRatio({ x: 0, y: 0, w: next.width, h: next.height }, ratio, next.width, next.height);
    } catch (e) { error = e instanceof Error ? e.message : 'This image could not be opened.'; }
  }
  $effect(() => { const cur = src; return () => cur?.close(); });

  if (initial.length) open(initial);

  // A new ratio refits the crop around its centre.
  $effect(() => { const r = ratio, sr = src; if (sr) crop = fitRatio(untrack(() => crop), r, sr.width, sr.height); });

  // Render the result shortly after the crop stops changing.
  $effect(() => {
    const c = { ...crop }, sr = src, f = file;
    if (!sr || !f) return;
    busy = true;
    let live = true;
    const t = setTimeout(async () => {
      try {
        const { resolveOutput, encode, render } = await import('../image-convert/image');
        const { fmt, background } = await resolveOutput(sr, { format: 'same', quality: 0.92 });
        const blob = await encode(render(sr, { crop: c, width: c.w, height: c.h, background }), fmt, 0.92);
        if (live) out = { blob, name: outName(f.name, fmt, '-cropped'), w: c.w, h: c.h };
      } catch (e) { if (live) error = e instanceof Error ? e.message : 'Cropping failed.'; }
      if (live) busy = false;
    }, 250);
    return () => { live = false; clearTimeout(t); };
  });

  // Pointer dragging: image pixels per screen pixel come from the displayed box.
  let drag: { handle: Handle; x: number; y: number; start: Rect; k: number } | null = null;
  function down(e: PointerEvent, handle: Handle) {
    e.preventDefault(); e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag = { handle, x: e.clientX, y: e.clientY, start: { ...crop }, k: W / (box?.clientWidth || W) };
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    crop = dragRect(drag.start, drag.handle, (e.clientX - drag.x) * drag.k, (e.clientY - drag.y) * drag.k, W, H, ratio);
  }
  function key(e: KeyboardEvent) {
    const step = e.shiftKey ? 10 : 1;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    crop = dragRect(crop, 'move', d[0], d[1], W, H, ratio);
  }
  function typed(side: 'x' | 'y' | 'w' | 'h', v: string) {
    const n = Number(v.replace(',', '.'));
    if (!Number.isFinite(n) || v.trim() === '') return;
    crop = side === 'w' || side === 'h' ? setSide(crop, side, n, ratio, W, H) : clampRect({ ...crop, [side]: n }, W, H);
  }
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  const cursor: Record<string, string> = { n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', ne: 'nesw-resize', sw: 'nesw-resize', nw: 'nwse-resize', se: 'nwse-resize' };
  const pos = (h: string) => `${h.includes('n') ? 'top:0;' : h.includes('s') ? 'top:100%;' : 'top:50%;'}${h.includes('w') ? 'left:0;' : h.includes('e') ? 'left:100%;' : 'left:50%;'}`;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <FileDrop label="Image" accept={ACCEPT} onfiles={open} compact={!!file} hint="PNG, JPEG, WebP, GIF, BMP, AVIF or SVG." />
    {#if !file}
      <div class="card p-5 text-fg-2">Choose an image, then drag the box or its handles (or type exact pixels) to crop it. The result keeps the original format.</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if src}
      <div class="card p-4 grid place-items-center bg-subtle min-w-0">
        <!-- Shown as large as fits (small images are scaled up) so the handles are easy to grab. -->
        <div bind:this={box} class="relative select-none touch-none" style="width:min(100%, calc(65vh * {W / H}))">
          <Preview blob={file} label="Image to crop: {file.name}" class="block w-full h-auto" />
          <!-- Dimmed outside, bright inside: one box with a huge outline-like shadow. -->
          <div role="slider" tabindex="0" aria-label="Crop area. Arrow keys move it; Shift moves 10 px."
            aria-valuetext="{crop.w} × {crop.h} at {crop.x}, {crop.y}" aria-valuenow={crop.x}
            class="absolute border-2 border-white cursor-move outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary"
            style="left:{pct(crop.x, W)};top:{pct(crop.y, H)};width:{pct(crop.w, W)};height:{pct(crop.h, H)};box-shadow:0 0 0 9999px rgb(0 0 0 / 0.5)"
            onpointerdown={(e) => down(e, 'move')} onpointermove={move} onpointerup={() => (drag = null)} onkeydown={key}>
            {#each HANDLES as h (h)}
              <span role="presentation" class="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary shadow"
                style="{pos(h)}cursor:{cursor[h]}"
                onpointerdown={(e) => down(e, h)} onpointermove={move} onpointerup={() => (drag = null)}></span>
            {/each}
          </div>
        </div>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">Opening…</div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <Select label="Aspect ratio" bind:value={s.ratio} options={[
        { value: 'free', label: 'Free' }, { value: '1:1', label: '1:1 square' }, { value: '4:3', label: '4:3' }, { value: '3:2', label: '3:2' },
        { value: '16:9', label: '16:9 wide' }, { value: '4:5', label: '4:5 portrait post' }, { value: '9:16', label: '9:16 story' }, { value: 'custom', label: 'Custom…' },
      ]} />
      {#if s.ratio === 'custom'}<TextField label="Custom ratio" bind:value={s.custom} placeholder="3:2" error={ratioError} />{/if}
      <div class="grid grid-cols-2 gap-3">
        {#each [['x', 'Left'], ['y', 'Top'], ['w', 'Width'], ['h', 'Height']] as [k, label] (k)}
          <Field {label}>
            {#snippet children({ id })}
              <div class="relative flex items-center">
                <input {id} class="input tabular pr-9" type="text" inputmode="numeric" autocomplete="off" disabled={!src}
                  value={crop[k as 'x' | 'y' | 'w' | 'h']} oninput={(e) => typed(k as 'x' | 'y' | 'w' | 'h', e.currentTarget.value)} />
                <span class="absolute right-3 text-fg-3 pointer-events-none text-[14px]">px</span>
              </div>
            {/snippet}
          </Field>
        {/each}
      </div>
      {#if src}<button type="button" class="btn btn-secondary btn-sm justify-self-start" onclick={() => (crop = fitRatio({ x: 0, y: 0, w: W, h: H }, ratio, W, H))}>Select all</button>{/if}
    </div>
    {#if out && file}
      {@const o = out}
      <div class="rounded-lg border border-primary/20 bg-tint p-4 grid gap-1" aria-live="polite">
        <p class="text-[13px] font-medium text-fg-2 break-all">{out.name}</p>
        <p class="text-2xl font-bold text-primary tabular">{out.w} × {out.h}<span class="ml-2 text-base font-semibold text-fg-2">· {fmtBytes(out.blob.size)}</span></p>
        <p class="text-[13px] text-fg-2">From {W} × {H}{busy ? ' · updating…' : ''}</p>
        <div class="mt-2"><button type="button" class="btn btn-primary btn-sm" onclick={() => downloadBlob(o.blob, o.name)}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download {o.name}</button></div>
      </div>
    {/if}
  </div>
</div>
