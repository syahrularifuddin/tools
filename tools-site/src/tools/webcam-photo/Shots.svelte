<script lang="ts">
  // Photos taken in this session: thumbnails, size, download one or all (ZIP), remove. Loaded with the first photo.
  import BlobImg from '../../components/BlobImg.svelte';
  import { downloadBlob } from '../../lib/download';
  import { downloadFiles, fmtBytes } from '../../lib/files';
  import { iDownload, iX } from '../../lib/icons';

  type Shot = { id: number; blob: Blob; name: string; w: number; h: number };
  let { shots, onremove }: { shots: Shot[]; onremove: (id: number) => void } = $props();
</script>

<div class="card min-w-0">
  <div class="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-line">
    <p class="text-sm font-semibold">{shots.length} {shots.length === 1 ? 'photo' : 'photos'}</p>
    {#if shots.length > 1}
      <button type="button" class="btn btn-secondary btn-sm" onclick={() => downloadFiles(shots.map((x) => ({ name: x.name, data: x.blob })), 'webcam-photos.zip')}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download all (ZIP)</button>
    {/if}
  </div>
  <ul class="grid gap-3 p-4">
    {#each shots as p (p.id)}
      <li class="grid grid-cols-[6rem_minmax(0,1fr)_auto] items-center gap-3">
        <BlobImg blob={p.blob} alt="Photo {p.name}" class="w-24 h-auto rounded-md bg-subtle" />
        <div class="min-w-0">
          <p class="text-sm font-medium truncate">{p.name}</p>
          <p class="text-xs text-fg-2 tabular">{p.w} × {p.h} · {fmtBytes(p.blob.size)}</p>
        </div>
        <div class="flex gap-1">
          <button type="button" class="btn btn-icon btn-ghost btn-sm" aria-label="Download {p.name}" onclick={() => downloadBlob(p.blob, p.name)}><span class="text-[18px] flex" aria-hidden="true">{@html iDownload}</span></button>
          <button type="button" class="btn btn-icon btn-ghost btn-sm" aria-label="Remove {p.name}" onclick={() => onremove(p.id)}><span class="text-[18px] flex" aria-hidden="true">{@html iX}</span></button>
        </div>
      </li>
    {/each}
  </ul>
</div>
