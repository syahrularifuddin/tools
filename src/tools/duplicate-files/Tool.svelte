<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import FolderPick from '../folder-inspector/FolderPick.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtBytes } from '../file-inspector/bytes';
  import { fmtInt, fmtPercent } from '../../lib/num';
  import { iTrash } from '../../lib/icons';
  import { hashGroups, sizeGroups, wastedBytes } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { skipEmpty: true });

  let files = $state<File[]>([]);
  const add = (f: File[]) => { files = [...files, ...f]; };
  const pathOf = (f: File) => f.webkitRelativePath || f.name;

  // Hash only the files that share a size with another file, one at a time. Hashes are remembered per
  // File, so adding more files only reads the new ones.
  const known = new WeakMap<File, string>();
  let hashes = $state<(string | undefined)[]>([]);
  let done = $state(0);
  let error = $state('');
  const sizes = $derived(files.map((f) => (s.skipEmpty && f.size === 0 ? -1 : f.size)));
  const candidates = $derived(sizeGroups(sizes).filter((g) => sizes[g[0]] >= 0));
  const need = $derived(candidates.flat());
  const needBytes = $derived(need.reduce((t, i) => t + files[i].size, 0));
  $effect(() => {
    const list = files, todo = need;
    hashes = []; done = 0; error = '';
    let live = true;
    (async () => {
      const h: (string | undefined)[] = [];
      const { sha256 } = await import('./hash');
      for (const i of todo) {
        if (!live) return;
        const f = list[i], base = done;
        h[i] = known.get(f) ?? await sha256(f, (p) => { if (live) done = base + p * f.size; });
        known.set(f, h[i]);
        done = base + f.size;
      }
      if (live) hashes = h;
    })().catch(() => { if (live) error = 'Could not read one of the files. It may have been moved or changed.'; });
    return () => { live = false; };
  });

  const finished = $derived(need.every((i) => hashes[i] !== undefined));
  const groups = $derived(finished ? hashGroups(candidates, hashes) : []);
  const wasted = $derived(wastedBytes(groups, files.map((f) => f.size)));
  const dupCount = $derived(groups.reduce((t, g) => t + g.length - 1, 0));

  // The table loads on first use. (Not {#await}: it adds runtime to the shared core chunk on every page.)
  let DataTable = $state<typeof import('../../components/DataTable.svelte').default | null>(null);
  $effect(() => {
    if (groups.length && !DataTable) import('../../components/DataTable.svelte').then((m) => (DataTable = m.default), () => {});
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <FileDrop label="Files" multiple onfiles={add} hint="Pick many files at once; each pick adds to the list." />
    <FolderPick onfiles={add} label="Add a folder" />
    <Toggle label="Ignore empty files" bind:checked={s.skipEmpty} hint="Empty files are all identical, which is rarely useful." />
    {#if files.length}
      <button type="button" class="btn btn-ghost btn-sm w-fit" onclick={() => (files = [])}><span class="text-[15px] flex">{@html iTrash}</span>Clear {fmtInt(files.length)} files</button>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !files.length}
      <div class="card p-5 text-fg-2">Add files or a folder to find exact duplicates. Files are compared by size first, and only same-size files are read and hashed. Everything stays in this tab.</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if !finished}
      <div class="card p-5 grid gap-2" role="status">
        <p class="text-sm">Hashing {fmtInt(need.length)} same-size files ({fmtBytes(needBytes)})… {fmtPercent(needBytes ? done / needBytes : 1, 0)}</p>
        <div class="h-2 rounded-full bg-subtle overflow-hidden"><div class="h-full bg-primary" style:width="{needBytes ? (done / needBytes) * 100 : 100}%"></div></div>
      </div>
    {:else}
      <ResultCard tone="primary" label="Duplicates found" copy={null}
        value={groups.length ? `${fmtInt(dupCount)} extra ${dupCount === 1 ? 'copy' : 'copies'}` : 'No duplicates'}
        sub={groups.length ? `${fmtInt(groups.length)} ${groups.length === 1 ? 'group' : 'groups'} · ${fmtBytes(wasted)} could be freed` : `None of the ${fmtInt(files.length)} files have identical contents.`} />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Files checked" value={fmtInt(files.length)} sub={fmtBytes(files.reduce((t, f) => t + f.size, 0))} copy={null} />
        <ResultCard size="sm" label="Files hashed" value={fmtInt(need.length)} sub="Only same-size files are read" copy={null} />
      </div>
      {#each groups as g, k (g.join())}
        <div class="card overflow-hidden">
          <div class="px-4 py-2.5 border-b border-line flex flex-wrap items-baseline justify-between gap-x-3">
            <p class="text-sm font-semibold">Group {k + 1}: {fmtInt(g.length)} copies of {fmtBytes(files[g[0]].size)}</p>
            <p class="text-xs font-mono text-fg-3 break-all">SHA-256 {hashes[g[0]]?.slice(0, 16)}…</p>
          </div>
          <ul class="text-sm">
            {#each g as i (i)}<li class="px-4 py-2 border-t border-line first:border-t-0 break-all">{pathOf(files[i])}</li>{/each}
          </ul>
        </div>
      {/each}
      {#if groups.length && DataTable}
          <DataTable caption="All duplicates" filename="duplicates.csv" maxHeight="16rem"
          columns={[{ key: 'group', label: 'Group', align: 'right' }, { key: 'path', label: 'File' }, { key: 'size', label: 'Size', align: 'right' }, { key: 'hash', label: 'SHA-256' }]}
          rows={groups.flatMap((g, k) => g.map((i) => ({ group: k + 1, path: pathOf(files[i]), size: fmtBytes(files[i].size), hash: hashes[i] ?? '' })))}
          csvRows={groups.flatMap((g, k) => g.map((i) => ({ group: k + 1, path: pathOf(files[i]), size: files[i].size, hash: hashes[i] ?? '' })))} />
      {/if}
    {/if}
  </div>
</div>
