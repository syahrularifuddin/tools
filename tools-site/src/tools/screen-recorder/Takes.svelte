<script lang="ts">
  // Finished recordings: player, length, size, download, discard. Loaded after the first recording.
  import BlobMedia from '../../components/BlobMedia.svelte';
  import { downloadBlob } from '../../lib/download';
  import { fmtBytes } from '../../lib/files';
  import { iDownload, iX } from '../../lib/icons';
  import { fmtClock } from './logic';

  type Take = { id: number; blob: Blob; name: string; ms: number };
  let { takes, audio, ondiscard }: { takes: Take[]; audio: boolean; ondiscard: (id: number) => void } = $props();
</script>

{#each takes as t (t.id)}
  <div class="card p-4 grid gap-3 min-w-0">
    <BlobMedia blob={t.blob} kind={audio ? 'audio' : 'video'} label="Recording {t.name}" class="w-full max-h-96 rounded-md {audio ? '' : 'bg-black'}" />
    <div class="flex flex-wrap items-center gap-2 justify-between">
      <div class="min-w-0">
        <p class="text-sm font-medium break-all">{t.name}</p>
        <p class="text-[13px] text-fg-2 tabular">{fmtClock(t.ms)} · {fmtBytes(t.blob.size)}</p>
      </div>
      <div class="flex gap-2">
        <button type="button" class="btn btn-primary btn-sm" onclick={() => downloadBlob(t.blob, t.name)}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download</button>
        <button type="button" class="btn btn-icon btn-ghost btn-sm" aria-label="Discard recording {t.name}" onclick={() => ondiscard(t.id)}><span class="text-[18px] flex" aria-hidden="true">{@html iX}</span></button>
      </div>
    </div>
  </div>
{/each}
