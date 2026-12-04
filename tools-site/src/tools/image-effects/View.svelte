<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import Select from '../../components/Select.svelte';
  import Field from '../../components/Field.svelte';
  import Range from '../image-convert/Range.svelte';
  import { fmtBytes } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import { openImage, resolveOutput, type Source } from '../image-convert/image';
  import { ACCEPT, outName } from '../image-convert/formats';
  import { EFFECTS, specOf, paramsOf, suffixOf, type EffectState } from './effects';
  import Pixels from './Pixels.svelte';
  import { readPixels, previewSize, encodeImg, pixelWorker, errText } from './canvas';
  import type { Img } from './ops';

  let { s, only = [], initial = [] }: { s: EffectState; only?: string[]; initial?: File[] } = $props();

  const runPreview = pixelWorker<Img>(), runFull = pixelWorker<Img>();
  let file = $state<File | null>(null);
  let src = $state.raw<Source | null>(null);
  let base = $state.raw<Img | null>(null);
  let k = $state(1);
  let shown = $state.raw<Img | null>(null);
  let out = $state.raw<{ blob: Blob; name: string; w: number; h: number } | null>(null);
  let error = $state('');
  let rendering = $state(false);
  let original = $state(false);

  // svelte-ignore state_referenced_locally
  const locked = only.length === 1;
  const id = $derived(locked ? only[0] : specOf(s.effect).id);
  const spec = $derived(specOf(id));
  const params = $derived(paramsOf(s, id));
  const strength = $derived(Number(s.strength));

  async function open(files: File[]) {
    const f = files[0];
    file = f; src = null; base = null; shown = null; out = null; error = '';
    try {
      const next = await openImage(f);
      if (file !== f) { next.close(); return; }
      const p = previewSize(next.width, next.height);
      base = readPixels(next, p.w, p.h);
      k = p.k;
      src = next;
    } catch (e) { if (file === f) error = errText(e, 'This image could not be opened.'); }
  }
  $effect(() => { const cur = src; return () => cur?.close(); });
  // svelte-ignore state_referenced_locally
  if (initial.length) open(initial);

  // Live preview on the downscaled copy.
  $effect(() => {
    const img = base;
    if (!img) return;
    runPreview({ kind: 'effect', img, id, params, k, strength }).then((r) => (shown = r), (e: Error) => {
      if (e.message !== 'superseded') error = 'The preview failed. Try a smaller image.';
    });
  });

  // Full-size result shortly after the options stop changing.
  $effect(() => {
    const sr = src, f = file, req = { id, params, strength }, suffix = suffixOf(s, id);
    if (!sr || !f) return;
    rendering = true;
    let live = true;
    const t = setTimeout(async () => {
      try {
        const { fmt } = await resolveOutput(sr, { format: 'same', quality: 0.92 });
        const r = await runFull({ kind: 'effect', img: readPixels(sr, sr.width, sr.height), ...req, k: 1 });
        const blob = await encodeImg(r, fmt);
        if (live) out = { blob, name: outName(f.name, fmt, suffix), w: r.width, h: r.height };
      } catch (e) {
        if (live && !(e instanceof Error && e.message === 'superseded')) error = errText(e, 'Saving the full-size image failed.');
      }
      if (live) rendering = false;
    }, 400);
    return () => { live = false; clearTimeout(t); };
  });

  const key = (p: string) => `${id}_${p}`;
  const num = (p: string) => Number(s[key(p)]);
  const str = (p: string) => String(s[key(p)]);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <FileDrop label="Image" accept={ACCEPT} onfiles={open} compact={!!file} hint="PNG, JPEG, WebP, GIF, BMP, AVIF or SVG, up to 50 megapixels." />
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if base}
      <div class="card p-3 grid gap-3 min-w-0">
        <div class="rounded-md overflow-hidden grid place-items-center bg-[repeating-conic-gradient(var(--color-line)_0_25%,var(--color-surface)_0_50%)] bg-[length:16px_16px]">
          <div role="img" aria-label={original ? 'Original image' : `Preview: ${spec.name}`} class="max-w-full">
            <Pixels img={original ? base : (shown ?? base)} class="block max-w-full h-auto max-h-[70vh]" />
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-xs text-fg-3">{original ? 'Original' : 'Preview'}{k < 1 ? ` at ${Math.round(k * 100)} %` : ''}</p>
          <button type="button" class="btn btn-secondary btn-sm" aria-pressed={original} onclick={() => (original = !original)}>{original ? 'Show result' : 'Show original'}</button>
        </div>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">Opening…</div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      {#if !locked}
        <Select label="Effect" bind:value={s.effect} options={EFFECTS.filter((e) => !only.length || only.includes(e.id)).map((e) => ({ value: e.id, label: e.name }))} />
      {/if}
      {#each spec.params as p (key(p.key))}
        {#if p.kind === 'select'}
          <Select label={p.label} hint={p.hint} options={p.options} bind:value={() => str(p.key), (v) => (s[key(p.key)] = v)} />
        {:else if p.kind === 'color'}
          <Field label={p.label} hint={p.hint}>
            {#snippet children({ id: fid, describedby })}
              <div class="flex items-center gap-3">
                <input id={fid} type="color" aria-describedby={describedby} bind:value={() => str(p.key), (v) => (s[key(p.key)] = v)}
                  class="h-11 w-20 rounded-sm border border-line-strong bg-surface p-1 cursor-pointer" />
                <span class="tabular text-sm text-fg-2">{str(p.key)}</span>
              </div>
            {/snippet}
          </Field>
        {:else}
          <Range label={p.label} hint={p.hint} min={p.min} max={p.max} step={p.step ?? 1} suffix={p.suffix ?? ''}
            bind:value={() => num(p.key), (v) => (s[key(p.key)] = v)} />
        {/if}
      {/each}
      <Range label="Strength" bind:value={s.strength} min={0} max={100} suffix=" %" hint="Blend with the original: 100 % is the full effect." />
    </div>

    {#if out && file}
      {@const o = out}
      <div class="rounded-lg border border-primary/20 bg-tint p-4 grid gap-1" aria-live="polite">
        <p class="text-[13px] font-medium text-fg-2 break-all">{o.name}</p>
        <p class="text-2xl font-bold text-primary tabular">{o.w} × {o.h}<span class="ml-2 text-base font-semibold text-fg-2">· {fmtBytes(o.blob.size)}</span></p>
        <p class="text-[13px] text-fg-2">Full size{rendering ? ' · updating…' : ''}</p>
        <div class="mt-2"><button type="button" class="btn btn-primary btn-sm" onclick={() => downloadBlob(o.blob, o.name)}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download</button></div>
      </div>
    {:else if src}
      <div class="card p-5 text-fg-2" role="status">Making the full-size image…</div>
    {/if}
  </div>
</div>
