<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { fmtBytes } from '../../lib/files';
  import { fmt } from '../../lib/num';
  import { ACCEPT, FORMAT_NAMES } from '../image-convert/formats';
  import { aspect, megapixels, shape, displayed, printSize } from './logic';

  let { initial = [] }: { initial?: File[] } = $props();
  type Row = { id: number; name: string; size: number; format: string; w: number; h: number; rotated: boolean } | { id: number; name: string; size: number; error: string };
  let rows = $state.raw<Row[]>([]);
  let busy = $state(0);
  let nextId = 1;

  /** Header first (no decoding, instant even for huge files); decode only when the header has no size. */
  async function measure(f: File): Promise<Row> {
    const id = nextId++;
    try {
      const head = new Uint8Array(await f.slice(0, 512 * 1024).arrayBuffer());
      const info = (await import('../image-convert/logic')).readHeader(head);
      if (!info) return { id, name: f.name, size: f.size, error: 'Not an image' };
      let { width: w, height: h } = info;
      let rotated = false;
      if (info.format === 'jpeg') {
        const { parseMetadata } = await import('../image-metadata/logic');
        const o = parseMetadata(head).orientation;
        if (w && h && o >= 5) { ({ w, h } = displayed(w, h, o)); rotated = true; }
      }
      if (!w || !h) { const src = await (await import('../image-convert/image')).openImage(f); w = src.width; h = src.height; src.close(); }
      return { id, name: f.name, size: f.size, format: FORMAT_NAMES[info.format], w, h, rotated };
    } catch (e) {
      return { id, name: f.name, size: f.size, error: e instanceof Error ? e.message : 'Could not be read' };
    }
  }
  async function add(files: File[]) {
    busy += files.length;
    for (const f of files) { const r = await measure(f); rows = [...rows, r]; busy--; }
  }

  add(initial);
  const first = $derived(rows[0]);
  const table = $derived(rows.map((r) => 'error' in r
    ? { name: r.name, format: '—', w: '—', h: '—', mp: '—', ratio: r.error, size: fmtBytes(r.size) }
    : { name: r.name, format: r.format, w: String(r.w), h: String(r.h), mp: fmt(megapixels(r.w, r.h), { max: 2 }), ratio: ratioText(r.w, r.h), size: fmtBytes(r.size) }));
  const csv = $derived(rows.map((r) => 'error' in r ? { name: r.name, format: '', w: '', h: '', mp: '', ratio: r.error, size: r.size } : { name: r.name, format: r.format, w: r.w, h: r.h, mp: megapixels(r.w, r.h), ratio: aspect(r.w, r.h).exact, size: r.size }));
  function ratioText(w: number, h: number) { const a = aspect(w, h); return a.nearest ? `${a.exact} (≈ ${a.nearest})` : a.exact; }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <FileDrop label="Images" multiple accept={ACCEPT} onfiles={add} hint="Sizes are read from the file header, so even huge images are instant." />
    {#if rows.length}<button type="button" class="btn btn-ghost btn-sm justify-self-start" onclick={() => (rows = [])}>Clear list</button>{/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !first}
      <div class="card p-5 text-fg-2" role="status">{busy ? 'Reading…' : 'Choose one or more images to see their width and height in pixels, aspect ratio, megapixels and print size.'}</div>
    {:else if 'error' in first}
      <div class="card p-5 text-fg-2" role="status">{first.name}: {first.error}</div>
    {:else}
      {@const a = aspect(first.w, first.h)}
      {@const p = printSize(first.w, first.h, 300)}
      <ResultCard tone="primary" label="{first.name}: width × height" value="{first.w} × {first.h} px"
        sub="{first.format} · {fmtBytes(first.size)}{first.rotated ? ' · as displayed (the camera stored it rotated)' : ''}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Aspect ratio" value={a.exact} sub={a.nearest ? `About ${a.nearest}` : shape(first.w, first.h)} />
        <ResultCard size="sm" label="Megapixels" value="{fmt(megapixels(first.w, first.h), { max: 2 })} MP" sub="{fmt(first.w * first.h)} pixels" />
        <ResultCard size="sm" label="Print at 300 dpi" value={p.cm} sub={p.inch} />
        <ResultCard size="sm" label="Print at 150 dpi" value={printSize(first.w, first.h, 150).cm} sub="Fine for posters seen from afar" />
      </div>
    {/if}
    {#if rows.length > 1}
      <DataTable caption="{rows.length} images" filename="image-dimensions.csv" rows={table} csvRows={csv} columns={[
        { key: 'name', label: 'File' }, { key: 'format', label: 'Format' }, { key: 'w', label: 'Width', align: 'right' }, { key: 'h', label: 'Height', align: 'right' },
        { key: 'mp', label: 'MP', align: 'right' }, { key: 'ratio', label: 'Ratio' }, { key: 'size', label: 'Size', align: 'right' },
      ]} />
    {/if}
  </div>
</div>
