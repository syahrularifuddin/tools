<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { fmtBytes, extOf } from './bytes';
  import { fmtInt, fmtPercent } from '../../lib/num';
  import type { FileType } from './logic';

  // `batch` (file-type-detector): many files, type table only.
  let { batch = false }: { slug: string; batch?: boolean } = $props();

  interface Info { file: File; type: FileType | null; hex: string; match: boolean | null }
  let infos = $state<Info[]>([]);
  let error = $state('');

  async function open(files: File[]) {
    error = '';
    try {
      // The signature table loads on first use, keeping it out of the page's up-front JS.
      const { HEAD_BYTES, detectType, extensionMatches, hexDump } = await import('./logic');
      infos = await Promise.all(files.map(async (file) => {
        const head = new Uint8Array(await file.slice(0, HEAD_BYTES).arrayBuffer());
        const type = detectType(head);
        return { file, type, hex: hexDump(head.subarray(0, 256)), match: extensionMatches(type, extOf(file.name)) };
      }));
    } catch {
      infos = [];
      error = 'Could not read that file. It may have been moved or is not readable by the browser.';
    }
  }

  const one = $derived(batch ? null : infos[0] ?? null);
  let hashes = $state<Record<string, string> | null>(null);
  let progress = $state(0);
  $effect(() => {
    const f = one?.file;
    hashes = null; progress = 0;
    if (!f) return;
    let live = true;
    import('../duplicate-files/hash').then(({ hashFile }) => hashFile(f, ['SHA-1', 'SHA-256'], (p) => { if (live) progress = p; }))
      .then((h) => { if (live) hashes = h; })
      .catch(() => { if (live) hashes = { 'SHA-1': 'Could not read the file', 'SHA-256': 'Could not read the file' }; });
    return () => { live = false; };
  });

  // The batch table loads on first use. (Not {#await}: it adds runtime to the shared core chunk on every page.)
  let DataTable = $state<typeof import('../../components/DataTable.svelte').default | null>(null);
  $effect(() => {
    if (batch && infos.length && !DataTable) import('../../components/DataTable.svelte').then((m) => (DataTable = m.default), () => {});
  });

  const date = (ms: number) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' }).format(ms);
  const matchText = (i: Info) => {
    const ext = extOf(i.file.name);
    if (!i.type) return 'Unknown type';
    if (i.match) return 'Matches';
    return ext ? `.${ext} doesn't match` : 'No extension';
  };
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    {#if batch}
      <FileDrop label="Files" multiple onfiles={open} hint="Any number of files. Only the first 4 KB of each is read." />
    {:else}
      <FileDrop label="File" onfiles={open} hint="Any type and size. Only the first 4 KB is read for the type." />
    {/if}
    <p class="hint">The type comes from the file's first bytes (its signature), not from its name, so a renamed or mislabelled file is caught.</p>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if !infos.length}
      <div class="card p-5 text-fg-2">
        {batch ? 'Choose files to see what they really are.' : 'Choose a file to see its real type, size, dates, checksums and first bytes.'}
        Files are read in this tab and never uploaded.
      </div>
    {:else if batch}
      {#if DataTable}
        <DataTable caption="Detected types" filename="file-types.csv"
        columns={[{ key: 'name', label: 'File' }, { key: 'type', label: 'Detected type' }, { key: 'mime', label: 'MIME type' }, { key: 'ext', label: 'Extension' }, { key: 'size', label: 'Size', align: 'right' }]}
        rows={infos.map((i) => ({ name: i.file.name, type: i.type?.label ?? 'Unknown (binary)', mime: i.type?.mime ?? '—', ext: matchText(i), size: fmtBytes(i.file.size) }))}
        csvRows={infos.map((i) => ({ name: i.file.name, type: i.type?.label ?? 'Unknown', mime: i.type?.mime ?? '', ext: matchText(i), size: i.file.size }))} />
      {/if}
    {:else if one}
      <ResultCard tone="primary" label="Detected type of {one.file.name}" value={one.type?.label ?? 'Unknown binary data'}
        sub={one.type ? `${one.type.mime}${one.type.exts[0] ? ` · usual extension .${one.type.exts[0]}` : ''}` : 'No known signature matched and the bytes are not text.'} />
      {#if one.match === false}
        <div class="rounded-lg border border-warn bg-warn-soft text-warn p-4 text-sm font-medium" role="status">
          {extOf(one.file.name) ? `The extension .${extOf(one.file.name)} doesn't match the content.` : 'The file has no extension.'}
          Expected {one.type?.exts.filter(Boolean).map((e) => `.${e}`).slice(0, 4).join(', ')}.
        </div>
      {/if}
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Size" value={fmtBytes(one.file.size)} sub="{fmtInt(one.file.size)} bytes" copy={String(one.file.size)} />
        <ResultCard size="sm" label="Last modified" value={date(one.file.lastModified)} copy={null} />
        <ResultCard size="sm" label="Extension" value={extOf(one.file.name) ? `.${extOf(one.file.name)}` : 'none'} copy={null} />
        <ResultCard size="sm" label="Browser's MIME guess" value={one.file.type || 'none'} sub="Based on the name only" copy={null} />
      </div>
      {#if hashes}
        <ResultCard size="sm" label="SHA-256" value={hashes['SHA-256']} />
        <ResultCard size="sm" label="SHA-1" value={hashes['SHA-1']} />
      {:else}
        <div class="card p-4 text-sm text-fg-2" role="status">Calculating checksums… {fmtPercent(progress, 0)}</div>
      {/if}
      <div class="card overflow-hidden">
        <p class="px-4 py-2.5 border-b border-line text-sm font-semibold">First {fmtInt(Math.min(256, one.file.size))} bytes</p>
        {#if one.hex}
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <pre class="p-4 overflow-x-auto text-xs leading-5 font-mono" tabindex="0" role="region" aria-label="Hex dump of the first bytes">{one.hex}</pre>
        {:else}
          <p class="p-4 text-sm text-fg-2">The file is empty.</p>
        {/if}
      </div>
    {/if}
  </div>
</div>
