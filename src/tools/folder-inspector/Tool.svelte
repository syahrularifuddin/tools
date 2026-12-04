<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import FolderPick from './FolderPick.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtBytes } from '../file-inspector/bytes';
  import { fmtInt, fmtPercent } from '../../lib/num';
  import { iTrash } from '../../lib/icons';
  import { groupSizes, largest, squarify, topGroups, type GroupBy, type Item } from './logic';

  // `files` (file-size-analyzer): picking files comes first and the default grouping is by extension.
  let { slug, files: filesMode = false }: { slug: string; files?: boolean } = $props();
  // svelte-ignore state_referenced_locally
  const s = toolState(slug, { by: filesMode ? 'ext' : 'folder' });

  let items = $state<Item[]>([]);
  const add = (f: File[]) => { items = [...items, ...f.map((x) => ({ path: x.webkitRelativePath || x.name, size: x.size }))]; };

  const total = $derived(items.reduce((t, i) => t + i.size, 0));
  const folders = $derived(new Set(items.map((i) => i.path.split('/').slice(0, -1).join('/')).filter(Boolean)).size);
  const groups = $derived(groupSizes(items, s.by as GroupBy));
  const tiles = $derived(topGroups(groups, 12));
  const rects = $derived(squarify(tiles.map((g) => g.bytes), 100, 60));
  const big = $derived(largest(items, 20));
  const TONES = ['bg-primary-soft', 'bg-success-soft', 'bg-warn-soft', 'bg-tint', 'bg-danger-soft', 'bg-subtle'];
  const share = (n: number) => (total ? fmtPercent(n / total, 1) : '0%');

  // Tables load on first use. (Not {#await}: it adds runtime to the shared core chunk on every page.)
  let DataTable = $state<typeof import('../../components/DataTable.svelte').default | null>(null);
  $effect(() => {
    if (items.length && !DataTable) import('../../components/DataTable.svelte').then((m) => (DataTable = m.default), () => {});
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    {#if filesMode}
      <FileDrop label="Files" multiple onfiles={add} hint="Select many files; each pick adds to the list." />
      <FolderPick onfiles={add} label="Add a folder" />
    {:else}
      <FolderPick onfiles={add} label="Choose a folder" />
      <FileDrop label="Files" multiple compact onfiles={add} hint="Or select files, if your browser can't pick folders." />
    {/if}
    <Segmented label="Group by" bind:value={s.by} options={[{ value: 'type', label: 'Type' }, { value: 'ext', label: 'Extension' }, { value: 'folder', label: 'Folder' }]} />
    {#if items.length}
      <button type="button" class="btn btn-ghost btn-sm w-fit" onclick={() => (items = [])}><span class="text-[15px] flex">{@html iTrash}</span>Clear</button>
    {/if}
    <p class="hint">Only names and sizes are read, never the contents.</p>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !items.length}
      <div class="card p-5 text-fg-2">
        {filesMode ? 'Select files' : 'Choose a folder'} to see what takes up the space: totals by type, extension or subfolder, a treemap and the largest files. Nothing leaves this tab.
      </div>
    {:else}
      <ResultCard tone="primary" label="Total size" value={fmtBytes(total)} copy={null}
        sub="{fmtInt(items.length)} {items.length === 1 ? 'file' : 'files'}{folders ? ` in ${fmtInt(folders)} ${folders === 1 ? 'folder' : 'folders'}` : ''} · {fmtInt(total)} bytes" />
      <div class="card p-4 grid gap-3">
        <p class="text-sm font-semibold">Treemap by {s.by === 'ext' ? 'extension' : s.by === 'type' ? 'type' : 'subfolder'}</p>
        <div class="relative w-full aspect-[5/3] rounded-md overflow-hidden" role="img"
          aria-label="Treemap: {tiles.slice(0, 5).map((g) => `${g.key} ${share(g.bytes)}`).join(', ')}">
          {#each tiles as g, k (g.key)}
            {@const r = rects[k]}
            {#if r.w * r.h > 0}
              <div class="absolute border-2 border-surface p-1.5 overflow-hidden text-fg {TONES[k % TONES.length]}" aria-hidden="true" title="{g.key}: {fmtBytes(g.bytes)}, {fmtInt(g.count)} files"
                style:left="{r.x}%" style:top="{(r.y / 60) * 100}%" style:width="{r.w}%" style:height="{(r.h / 60) * 100}%">
                {#if r.w > 9 && r.h > 5}
                  <p class="text-xs font-semibold leading-tight truncate">{g.key}</p>
                  <p class="text-[11px] leading-tight text-fg-2 truncate">{fmtBytes(g.bytes)}</p>
                {/if}
              </div>
            {/if}
          {/each}
        </div>
      </div>
      {#if DataTable}
        <DataTable caption="Size by {s.by === 'ext' ? 'extension' : s.by === 'type' ? 'type' : 'subfolder'}" filename="sizes.csv" maxHeight="20rem"
        columns={[{ key: 'key', label: s.by === 'ext' ? 'Extension' : s.by === 'type' ? 'Type' : 'Folder' }, { key: 'count', label: 'Files', align: 'right' }, { key: 'bytes', label: 'Size', align: 'right' }, { key: 'share', label: 'Share', align: 'right' }]}
        rows={groups.map((g) => ({ key: g.key, count: fmtInt(g.count), bytes: fmtBytes(g.bytes), share: share(g.bytes) }))}
        csvRows={groups.map((g) => ({ key: g.key, count: g.count, bytes: g.bytes, share: total ? g.bytes / total : 0 }))} />
        <DataTable caption="Largest files" filename="largest-files.csv" maxHeight="20rem"
        columns={[{ key: 'path', label: 'File' }, { key: 'size', label: 'Size', align: 'right' }, { key: 'share', label: 'Share', align: 'right' }]}
        rows={big.map((i) => ({ path: i.path, size: fmtBytes(i.size), share: share(i.size) }))}
        csvRows={big.map((i) => ({ path: i.path, size: i.size, share: total ? i.size / total : 0 }))} />
      {/if}
    {/if}
  </div>
</div>
