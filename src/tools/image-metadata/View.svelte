<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { fmtBytes, baseName } from '../../lib/files';
  import Preview from '../image-convert/Preview.svelte';
  import { ACCEPT, FORMAT_NAMES } from '../image-convert/formats';
  import type { Metadata } from './logic';

  let { focus = '', initial = [] }: { focus?: string; initial?: File[] } = $props();
  type View = { md: Metadata; summary: { name: string; value: string }[]; gps: { pair: string; dms: string } | null; dims: string };

  let file = $state<File | null>(null);
  let view = $state.raw<View | null>(null);
  let error = $state('');

  async function open(files: File[]) {
    const f = files[0];
    file = f; view = null; error = '';
    try {
      const [bytes, lib, { readHeader }] = [new Uint8Array(await f.arrayBuffer()), await import('./logic'), await import('../image-convert/logic')];
      if (file !== f) return;
      const md = lib.parseMetadata(bytes);
      if (!md.format) { error = 'This is not an image file this tool can read.'; return; }
      const h = readHeader(bytes.subarray(0, 512 * 1024));
      const swap = md.orientation >= 5;
      const dims = h?.width && h.height ? (swap ? `${h.height} × ${h.width}` : `${h.width} × ${h.height}`) : '';
      view = { md, summary: lib.summary(md), gps: md.gps ? lib.formatGps(md.gps) : null, dims };
    } catch { if (file === f) error = 'This file could not be read.'; }
  }
  if (initial.length) open(initial);
  const tagRows = $derived(view ? view.md.tags.map((t) => ({ group: t.group, name: t.name, value: t.value })) : []);
  const otherRows = $derived(view ? [
    ...view.md.xmpProps.map((p) => ({ group: 'XMP', name: p.name, value: p.value })),
    ...view.md.iptc.map((p) => ({ group: 'IPTC', name: p.name, value: p.value })),
    ...view.md.text.map((p) => ({ group: 'File', name: p.name, value: p.value })),
  ] : []);
  const cols = [{ key: 'group', label: 'Group' }, { key: 'name', label: 'Field' }, { key: 'value', label: 'Value' }];
  const fmtName = $derived(view?.md.format ? FORMAT_NAMES[view.md.format] : '');
  const empty = $derived(view && !view.md.tags.length && !otherRows.length && !view.md.xmp);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <FileDrop label="Photo" accept={ACCEPT} onfiles={open} hint="JPEG, PNG or WebP. HEIC, AVIF and GIF open but their metadata isn't read." />
    {#if file && !error}
      <div class="card p-4 grid gap-3 min-w-0">
        <div class="rounded-md bg-subtle grid place-items-center min-h-32 p-2 overflow-hidden">
          <Preview blob={file} label="Preview of {file.name}" class="max-h-72 max-w-full w-auto h-auto" />
        </div>
        <p class="text-sm text-fg-2 break-all"><strong class="text-fg">{file.name}</strong> · {fmtBytes(file.size)}{fmtName ? ` · ${fmtName}` : ''}{view?.dims ? ` · ${view.dims} px` : ''}</p>
      </div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !file}
      <div class="card p-5 text-fg-2">{focus === 'privacy'
        ? 'Choose a photo to check what it reveals before you share it: the exact place it was taken (GPS), the date and time, and the phone or camera, sometimes with its serial number. The file is read in this tab only.'
        : 'Choose a photo to see what it says about itself: camera and lens, when it was taken, exposure settings and, often, exactly where. The file is read in this tab only.'}</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if !view}
      <div class="card p-5 text-fg-2" role="status">Reading…</div>
    {:else}
      {#if view.gps}
        <ResultCard tone="primary" label="Location (GPS) stored in this photo" value={view.gps.pair}
          sub="{view.gps.dms}{view.md.gps?.alt != null ? ` · altitude ${Math.round(view.md.gps.alt)} m` : ''}">
          <p class="mt-2 text-[13px] text-fg-2">Anyone you send the original file to can see this. <a class="text-primary underline" href="/remove-metadata/">Remove metadata</a> before sharing.</p>
        </ResultCard>
      {:else}
        <div class="card p-4 text-sm text-fg-2" role="status">No GPS location in this file.</div>
      {/if}
      {#if view.summary.length}
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {#each view.summary as r (r.name)}<ResultCard size="sm" label={r.name} value={r.value} />{/each}
        </div>
      {/if}
      {#if empty}
        <div class="card p-5 text-fg-2">No camera metadata (EXIF, XMP, IPTC or text) found in this file.</div>
      {/if}
      {#if tagRows.length}
        <DataTable caption="EXIF ({tagRows.length} fields)" columns={cols} rows={tagRows} filename="{baseName(file.name)}-exif.csv" />
      {/if}
      {#if otherRows.length}
        <DataTable caption="XMP, IPTC and file text" columns={cols} rows={otherRows} filename="{baseName(file.name)}-metadata.csv" />
      {/if}
      {#if view.md.segments.length}
        <div class="card p-4 grid gap-2">
          <p class="text-sm font-semibold">Where it's stored</p>
          <ul class="grid gap-1 text-sm text-fg-2">
            {#each view.md.segments as s (s.offset)}<li class="flex justify-between gap-3"><span>{s.label}</span><span class="tabular shrink-0">{fmtBytes(s.length)}</span></li>{/each}
          </ul>
        </div>
      {/if}
      {#if view.md.xmp}
        <details class="card p-4">
          <summary class="cursor-pointer text-sm font-semibold">Raw XMP</summary>
          <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
          <pre class="mt-3 max-h-80 overflow-auto text-xs whitespace-pre-wrap break-all" tabindex="0">{view.md.xmp}</pre>
        </details>
      {/if}
    {/if}
  </div>
</div>
