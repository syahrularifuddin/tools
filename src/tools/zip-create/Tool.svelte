<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import FolderPick from '../folder-inspector/FolderPick.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtBytes } from '../file-inspector/bytes';
  import { fmtInt, fmtPercent } from '../../lib/num';
  import { iDownload, iTrash, iX } from '../../lib/icons';
  import { latestWorker } from '../../lib/worker';
  import { LEVELS, MAX_INPUT, cleanPath, uniquePaths, type ZipCreateReq } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { name: 'archive', level: '6' });

  const run = latestWorker<ZipCreateReq, Uint8Array>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

  let items = $state<{ id: number; path: string; file: File }[]>([]);
  let nextId = 0;
  const add = (files: File[]) => { items = [...items, ...files.map((file) => ({ id: nextId++, path: file.webkitRelativePath || file.name, file }))]; };

  const paths = $derived(uniquePaths(items.map((i) => i.path)));
  const total = $derived(items.reduce((t, i) => t + i.file.size, 0));
  const zipName = $derived(`${cleanPath(s.name.trim() || 'archive').split('/').pop()!.replace(/\.zip$/i, '')}.zip`);

  let out = $state<Blob | null>(null);
  let busy = $state(false);
  let error = $state('');
  // A result is kept only if no newer job (or cleared list) came after it.
  let gen = 0;
  $effect(() => {
    const req: ZipCreateReq = { items: items.map((i, k) => ({ path: paths[k], file: i.file })), level: Number(s.level) || 0 };
    out = null; error = ''; busy = false;
    const my = ++gen;
    if (!req.items.length) return;
    if (total > MAX_INPUT) { error = `That's ${fmtBytes(total)} of files; the limit is ${fmtBytes(MAX_INPUT)} at once because everything is held in memory.`; return; }
    busy = true;
    run(req).then((z) => { if (my === gen) { out = new Blob([z as Uint8Array<ArrayBuffer>], { type: 'application/zip' }); busy = false; } })
      .catch((e: Error) => { if (my === gen && e.message !== 'superseded') { busy = false; error = 'Could not read one of the files. It may have been moved or changed.'; } });
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <FileDrop label="Files" multiple onfiles={add} hint="Add as many as you like; each pick adds to the list." />
    <FolderPick onfiles={add} label="Add a folder" />
    <TextField label="Archive name" bind:value={s.name} placeholder="archive" />
    <Select label="Compression" bind:value={s.level} options={LEVELS} />
    <p class="hint">Photos, videos and existing archives are already compressed; "None" is fastest for them.</p>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !items.length}
      <div class="card p-5 text-fg-2">Add files or a whole folder to pack them into one ZIP. Folder structure is kept. Everything happens in this tab; nothing is uploaded.</div>
    {:else}
      {#if error}
        <div class="card p-5 text-fg-2" role="status">{error}</div>
      {:else}
        <ResultCard tone="primary" label={zipName} value={out ? fmtBytes(out.size) : 'Packing…'} copy={null}
          sub="{fmtInt(items.length)} {items.length === 1 ? 'file' : 'files'}, {fmtBytes(total)}{out && total ? ` · ${out.size < total ? `${fmtPercent(1 - out.size / total, 0)} smaller` : 'not smaller than the originals'}` : ''}">
          <button type="button" class="btn btn-primary mt-3" disabled={!out || busy} onclick={async () => out && (await import('../../lib/download')).downloadBlob(out, zipName)}>
            <span class="text-[18px] flex">{@html iDownload}</span>Download ZIP
          </button>
        </ResultCard>
      {/if}
      <div class="card overflow-hidden">
        <div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
          <p class="text-sm font-semibold">In the archive</p>
          <button type="button" class="btn btn-ghost btn-sm" onclick={() => (items = [])}><span class="text-[15px] flex">{@html iTrash}</span>Clear</button>
        </div>
        <ul class="max-h-[28rem] overflow-auto text-sm" aria-label="Files in the archive">
          {#each items as it, k (it.id)}
            <li class="flex items-center gap-3 px-4 min-h-10 border-t border-line first:border-t-0">
              <span class="flex-1 min-w-0 break-all py-2">{paths[k]}</span>
              <span class="shrink-0 text-fg-3 text-[13px] tabular">{fmtBytes(it.file.size)}</span>
              <button type="button" class="btn btn-ghost btn-sm !px-2 shrink-0" aria-label="Remove {paths[k]}" onclick={() => (items = items.filter((x) => x.id !== it.id))}>
                <span class="text-[15px] flex">{@html iX}</span>
              </button>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </div>
</div>
