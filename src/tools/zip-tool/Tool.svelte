<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { fmtBytes, baseName } from '../file-inspector/bytes';
  import { fmtInt, fmtPercent } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import { latestWorker } from '../../lib/worker';
  import type { Entry, Row, ZipReq, ZipRes } from './logic';

  // `browse` (zip-browser): click to preview, no checkboxes; the first previewable file opens by itself.
  let { browse = false }: { slug: string; browse?: boolean } = $props();

  const run = latestWorker<ZipReq, ZipRes>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
  const MAX_ROWS = 3000;

  let zip = $state<File | null>(null);
  let entries = $state<Entry[]>([]);
  let error = $state('');
  let busy = $state(false);
  let checked = $state<Record<string, boolean>>({});
  let preview = $state<{ name: string; kind: 'text' | 'image' | null; text?: string; blob?: Blob; note?: string } | null>(null);

  // Logic loads with the first archive, keeping it out of the page's up-front JS.
  let L = $state.raw<typeof import('./logic') | null>(null);
  // Loaded with the first image preview. (Not {#await}: it adds runtime to the shared core chunk on every page.)
  let BlobImg = $state.raw<typeof import('../../components/BlobImg.svelte').default | null>(null);
  const rows = $derived(L ? L.treeRows(entries) : []);
  const sum = $derived(L ? L.summarize(entries) : { files: 0, folders: 0, packed: 0, unpacked: 0, unsafe: 0 });
  const fileEntries = $derived(L ? entries.filter((e) => !L!.isDir(e.name)) : []);
  const selected = $derived(fileEntries.filter((e) => checked[e.name]));

  async function open(files: File[]) {
    const f = files[0];
    zip = f; entries = []; checked = {}; preview = null; error = '';
    L ??= await import('./logic');
    const { MAX_ZIP } = L;
    if (f.size > MAX_ZIP) { error = `This archive is ${fmtBytes(f.size)}; the limit here is ${fmtBytes(MAX_ZIP)}.`; return; }
    busy = true;
    try {
      entries = (await run({ op: 'list', file: f })).entries ?? [];
      if (browse) {
        const first = rows.filter((r) => r.entry && L!.previewKind(r.entry.name)).sort((a, b) => a.depth - b.depth)[0]; // top level first
        if (first?.entry) await show(first.entry);
      }
    } catch (e) {
      if ((e as Error).message !== 'superseded') error = (e as Error).message;
    } finally { busy = false; }
  }

  async function unpack(list: Entry[]): Promise<{ name: string; data: Uint8Array }[]> {
    const err = L!.extractError(list);
    if (err) throw new Error(err);
    return (await run({ op: 'extract', file: zip!, names: list.map((e) => e.name) })).files ?? [];
  }

  async function show(e: Entry) {
    const kind = L!.previewKind(e.name);
    preview = { name: e.name, kind, note: 'Opening…' };
    if (e.originalSize > L!.MAX_PREVIEW) { preview = { name: e.name, kind: null, note: `Too big to preview (${fmtBytes(e.originalSize)}). Download it instead.` }; return; }
    try {
      const [f] = await unpack([e]);
      if (!f) throw new Error('This entry could not be found in the archive.');
      if (kind === 'image') {
        BlobImg ??= (await import('../../components/BlobImg.svelte')).default;
        preview = { name: e.name, kind, blob: new Blob([f.data as Uint8Array<ArrayBuffer>], { type: L!.imageMime(e.name) }) };
      } else if (kind === 'text') {
        const cut = f.data.length > 200_000;
        preview = { name: e.name, kind, text: new TextDecoder().decode(f.data.subarray(0, 200_000)) + (cut ? '\n…' : ''), note: cut ? 'Showing the first 200 KB.' : '' };
      } else preview = { name: e.name, kind: null, note: `No preview for this type (${fmtBytes(f.data.length)}). Download it to open it.` };
    } catch (err) {
      if ((err as Error).message !== 'superseded') preview = { name: e.name, kind: null, note: (err as Error).message };
    }
  }

  async function download(list: Entry[]) {
    error = ''; busy = true;
    try {
      const files = await unpack(list);
      const { downloadFiles } = await import('../../lib/files');
      // Basenames only: names like "../../x" or "C:\x" never reach the file system.
      await downloadFiles(files.map((f) => ({ name: L!.safeBaseName(f.name), data: f.data })), `${baseName(zip!.name)}-files.zip`);
    } catch (e) {
      if ((e as Error).message !== 'superseded') error = (e as Error).message;
    } finally { busy = false; }
  }

  function toggleAll(on: boolean) { checked = on ? Object.fromEntries(fileEntries.map((e) => [e.name, true])) : {}; }
  const savePreview = async (p: NonNullable<typeof preview>) => {
    const e = entries.find((x) => x.name === p.name);
    if (p.blob) (await import('../../lib/download')).downloadBlob(p.blob, L!.safeBaseName(p.name)); else if (e) download([e]);
  };
  const pad = (r: Row) => `${0.25 + r.depth * 1.1}rem`;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <FileDrop label="ZIP file" accept=".zip,.jar,.apk,.epub,.docx,.xlsx,.pptx,.odt,.ods,.odp,application/zip" onfiles={open}
        hint="ZIP, and ZIP-based files such as DOCX, XLSX, EPUB, JAR or APK." />
      {#if zip && entries.length}
        <div class="grid grid-cols-2 gap-3">
          <ResultCard size="sm" label="Contents" value="{fmtInt(sum.files)} {sum.files === 1 ? 'file' : 'files'}" sub="{fmtInt(sum.folders)} {sum.folders === 1 ? 'folder' : 'folders'}" copy={null} />
          <ResultCard size="sm" label="Unpacked size" value={fmtBytes(sum.unpacked)} sub="{fmtBytes(sum.packed)} packed{sum.unpacked ? ` · ${fmtPercent(1 - sum.packed / sum.unpacked, 0)} saved` : ''}" copy={null} />
        </div>
        {#if sum.unsafe}
          <div class="rounded-lg border border-warn bg-warn-soft text-warn p-4 text-sm" role="status">
            {fmtInt(sum.unsafe)} {sum.unsafe === 1 ? 'entry has a path' : 'entries have paths'} that would write outside the destination folder (marked "unsafe path"). Downloads here use the file name only, so they are harmless, but be careful with other unzip tools.
          </div>
        {/if}
        <div class="flex flex-wrap gap-2">
          {#if !browse}
            <button type="button" class="btn btn-primary btn-sm" disabled={!selected.length || busy} onclick={() => download(selected)}>
              <span class="text-[15px] flex">{@html iDownload}</span>Download selected ({fmtInt(selected.length)})
            </button>
          {/if}
          <button type="button" class="btn {browse ? 'btn-primary' : 'btn-secondary'} btn-sm" disabled={!fileEntries.length || busy} onclick={() => download(fileEntries)}>
            <span class="text-[15px] flex">{@html iDownload}</span>Download all files
          </button>
        </div>
        <p class="hint">Several files download together as one ZIP of their file names (no folders).</p>
      {/if}
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
    {#if !zip}
      <div class="card p-5 text-fg-2">Choose a ZIP archive to see what's inside, preview text and images, and save the files you need. The archive is opened in this tab and never uploaded.</div>
    {:else if busy && !entries.length}
      <div class="card p-5 text-fg-2" role="status">Reading {zip.name}…</div>
    {:else if entries.length}
      {#if preview}
        <div class="card overflow-hidden">
          <div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
            <p class="text-sm font-semibold break-all min-w-0">{preview.name}</p>
            <button type="button" class="btn btn-ghost btn-sm shrink-0" onclick={() => savePreview(preview!)}><span class="text-[15px] flex">{@html iDownload}</span>Save</button>
          </div>
          <div aria-live="polite">
            {#if preview.text !== undefined}
              <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
              <pre class="p-4 max-h-96 overflow-auto text-xs leading-5 font-mono whitespace-pre-wrap break-words" tabindex="0" role="region" aria-label="Contents of {preview.name}">{preview.text}</pre>
            {:else if preview.blob}
              <div class="p-4 bg-subtle flex justify-center">{#if BlobImg}<BlobImg blob={preview.blob} alt={preview.name} class="max-h-80 max-w-full object-contain" />{/if}</div>
            {/if}
            {#if preview.note}<p class="px-4 py-3 text-sm text-fg-2">{preview.note}</p>{/if}
          </div>
        </div>
      {/if}
      <div class="card overflow-hidden">
        <div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
          <p class="text-sm font-semibold">Contents of {zip.name}</p>
          {#if !browse}
            <label class="flex items-center gap-2 min-h-10 -my-2.5 text-[13px] text-fg-2 cursor-pointer">
              <input type="checkbox" class="size-4 accent-[var(--color-primary)]" checked={selected.length === fileEntries.length && fileEntries.length > 0} onchange={(e) => toggleAll(e.currentTarget.checked)} />
              Select all
            </label>
          {/if}
        </div>
        <ul class="max-h-[32rem] overflow-auto text-sm" aria-label="Files in the archive">
          {#each rows.slice(0, MAX_ROWS) as r (r.path)}
            <li class="flex items-center gap-2 border-t border-line first:border-t-0 pr-3 min-h-10" style:padding-left={pad(r)}>
              {#if r.dir}
                <span class="text-fg-3 text-[15px] flex px-1" aria-hidden="true"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg></span>
                <span class="font-medium break-all py-2">{r.label}/</span>
              {:else if r.entry}
                {@const en = r.entry}
                {#if !browse}
                  <label class="flex items-center justify-center size-10 -ml-1 -mr-2 shrink-0 cursor-pointer">
                    <input type="checkbox" class="size-4 accent-[var(--color-primary)]" aria-label="Select {en.name}" bind:checked={checked[en.name]} />
                  </label>
                {/if}
                <button type="button" class="min-w-0 flex-1 text-left break-all py-2 hover:text-primary {preview?.name === en.name ? 'text-primary font-medium' : ''}"
                  aria-label="Preview {r.label}" onclick={() => show(en)}>{r.label}</button>
                {#if r.unsafe}<span class="badge shrink-0 text-warn">unsafe path</span>{/if}
                <span class="shrink-0 text-fg-3 text-[13px] tabular">{fmtBytes(en.originalSize)}</span>
              {/if}
            </li>
          {/each}
        </ul>
        {#if rows.length > MAX_ROWS}<p class="px-4 py-2 border-t border-line text-[13px] text-fg-3">Showing the first {fmtInt(MAX_ROWS)} of {fmtInt(rows.length)} entries. "Download all files" still includes every file.</p>{/if}
      </div>
    {:else if !error}
      <div class="card p-5 text-fg-2" role="status">This archive is empty.</div>
    {/if}
  </div>
</div>
