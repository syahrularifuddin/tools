<script lang="ts">
  import { onMount } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Select from '../../components/Select.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import BlobImg from '../../components/BlobImg.svelte';
  import Output from '../pdf-organizer/Output.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { baseName, fmtBytes } from '../../lib/files';
  import { iTrash } from '../../lib/icons';
  import { openImage } from '../image-convert/image';
  import { move } from '../pdf-organizer/logic';
  import { keepMoveFocus } from '../../lib/move-focus';
  import type { OutPdf } from '../pdf-organizer/logic';
  import { byName, mmToPt, validate, type Fit, type Orientation, type PageChoice } from './logic';
  import { imagesToPdf } from './make';

  let { slug, initial = [] }: { slug: string; initial?: File[] } = $props();
  const s = toolState(slug, { page: 'a4', orientation: 'auto', fit: 'contain', margin: '10' }, () => { out = null; });

  type Item = { id: number; file: File; w: number; h: number; error: string };
  let items = $state.raw<Item[]>([]);
  let nextId = 1;
  let reading = $state(0);
  let out = $state.raw<{ file: OutPdf; key: string } | null>(null);
  let progress = $state<{ done: number; total: number } | null>(null);
  let error = $state('');

  const good = $derived(items.filter((i) => !i.error));
  const margin = $derived(parseNum(s.margin));
  const invalid = $derived(validate({ margin, page: s.page as PageChoice }));
  const key = $derived(JSON.stringify([s.page, s.orientation, s.fit, s.margin, good.map((i) => i.id)]));

  async function add(files: File[]) {
    out = null; error = '';
    reading += files.length;
    for (const file of files) {
      const it: Item = { id: nextId++, file, w: 0, h: 0, error: '' };
      try {
        const src = await openImage(file);
        it.w = src.width; it.h = src.height;
        src.close();
      } catch (e) {
        it.error = e instanceof Error ? e.message : 'This image could not be read.';
      }
      items = [...items, it];
      reading--;
    }
  }
  onMount(() => { if (initial.length) add(initial); });

  let moved = $state('');
  const shift = (e: Event, i: number, d: number) => {
    items = move(items, i, i + d);
    moved = `Moved ${items[i + d].file.name} to position ${i + d + 1}`;
    keepMoveFocus(e, d < 0);
  };
  const remove = (id: number) => { items = items.filter((i) => i.id !== id); };

  async function create() {
    if (!good.length || invalid) return;
    const list = good, k = key;
    error = ''; out = null;
    progress = { done: 0, total: list.length };
    try {
      const r = await imagesToPdf(list.map((i) => i.file),
        { page: s.page as PageChoice, orientation: s.orientation as Orientation, fit: s.fit as Fit, margin: mmToPt(margin) },
        (done) => (progress = { done, total: list.length }));
      const name = list.length === 1 ? `${baseName(list[0].file.name)}.pdf` : 'images.pdf';
      out = { file: { name, blob: new Blob([r.bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }), pages: r.pages }, key: k };
    } catch (e) {
      error = e instanceof Error ? e.message : 'The document could not be made.';
    } finally {
      progress = null;
    }
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <FileDrop label="Add images" multiple accept="image/*,.heic,.heif,.svg" onfiles={add} compact hint="Added to the end of the list." />
    <Select label="Page size" bind:value={s.page} options={[
      { value: 'fit', label: 'Fit to image' }, { value: 'a4', label: 'A4' }, { value: 'letter', label: 'Letter' },
      { value: 'a5', label: 'A5' }, { value: 'legal', label: 'Legal' },
    ]} />
    {#if s.page !== 'fit'}
      <Segmented label="Orientation" bind:value={s.orientation} options={[{ value: 'auto', label: 'Auto' }, { value: 'portrait', label: 'Portrait' }, { value: 'landscape', label: 'Landscape' }]} />
      <Segmented label="Image size" bind:value={s.fit} options={[{ value: 'contain', label: 'Fit' }, { value: 'cover', label: 'Fill page' }, { value: 'original', label: 'Original size' }]} />
    {/if}
    <NumberInput label="Margins" bind:value={s.margin} min={0} max={100} suffix="mm" />
    <button type="button" class="btn btn-primary justify-self-start" disabled={!good.length || !!invalid || !!progress || reading > 0} onclick={create}>Create document</button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if progress}
      <div class="card p-5 grid gap-2" role="status">
        <p class="text-sm">Adding image {Math.min(progress.done + 1, progress.total)} of {progress.total}…</p>
        <progress class="w-full accent-primary" max={progress.total} value={progress.done} aria-label="Progress"></progress>
      </div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="alert">{error}</div>
    {:else if out}
      <Output files={[out.file]} stale={out.key !== key ? 'Press Create document again to apply them.' : ''} />
    {/if}

    <div class="card">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <p class="text-sm font-medium" aria-live="polite">{items.length} image{items.length === 1 ? '' : 's'}{reading ? ` · reading ${reading}…` : ''}</p>
        <button type="button" class="btn btn-ghost btn-sm" disabled={items.length < 2} onclick={() => (items = byName(items.map((i) => ({ ...i, name: i.file.name }))))}>Sort by name</button>
      </div>
      {#if items.length}
        <p class="sr-only" aria-live="polite">{moved}</p>
        <ol class="divide-y divide-line">
          {#each items as it, i (it.id)}
            <li class="flex items-center gap-3 px-4 py-2.5">
              <span class="w-6 shrink-0 text-right text-xs text-fg-3 tabular">{i + 1}</span>
              {#if !it.error}
                <BlobImg blob={it.file} alt="" class="h-12 w-12 shrink-0 rounded-sm border border-line bg-white object-contain" />
              {/if}
              <div class="min-w-0 flex-1 text-sm">
                <p class="font-medium break-all">{it.file.name}</p>
                {#if it.error}<p class="text-xs text-danger">{it.error} It will be skipped.</p>
                {:else}<p class="text-xs text-fg-3 tabular">{it.w} × {it.h} px · {fmtBytes(it.file.size)}</p>{/if}
              </div>
              <div class="flex shrink-0">
                <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Move {it.file.name} up" disabled={i === 0} onclick={(e) => shift(e, i, -1)}>
                  <span aria-hidden="true">↑</span>
                </button>
                <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Move {it.file.name} down" disabled={i === items.length - 1} onclick={(e) => shift(e, i, 1)}>
                  <span aria-hidden="true">↓</span>
                </button>
                <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Remove {it.file.name}" onclick={() => remove(it.id)}>
                  <span class="text-[16px] flex">{@html iTrash}</span>
                </button>
              </div>
            </li>
          {/each}
        </ol>
      {:else}
        <p class="px-4 py-5 text-sm text-fg-2">{reading ? 'Reading images…' : 'No images yet. Add some above; each becomes one page.'}</p>
      {/if}
    </div>
  </div>
</div>
