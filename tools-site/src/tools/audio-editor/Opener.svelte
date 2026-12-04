<script lang="ts">
  // File picker for the single-file audio tools: decodes in memory, shows progress and a readable error.
  import FileDrop from '../../components/FileDrop.svelte';
  import { onMount } from 'svelte';
  import { fmtBytes } from '../../lib/files';
  import { decodeFile } from './decode';
  import { ACCEPT, HINT, type Audio } from './audio';

  // `initial`: files chosen in the page's first-load picker (Lazy.svelte), opened on mount.
  let { onopen, initial = [], label = 'Audio file', hint = HINT }: {
    onopen: (audio: Audio, file: File) => void; initial?: File[]; label?: string; hint?: string;
  } = $props();

  let file = $state<File | null>(null);
  let busy = $state(false);
  let error = $state('');
  let job = 0;

  async function open(files: File[]) {
    const f = files[0];
    if (!f) return;
    const me = ++job;
    busy = true; error = '';
    try {
      const a = await decodeFile(f);
      if (me !== job) return;
      file = f;
      onopen(a, f);
    } catch (e) {
      if (me === job) error = e instanceof Error ? e.message : 'This file could not be opened.';
    } finally {
      if (me === job) busy = false;
    }
  }
  onMount(() => { if (initial.length) void open(initial); });
</script>

<div class="grid gap-2 min-w-0">
  <FileDrop {label} accept={ACCEPT} onfiles={open} {hint} compact={!!file} />
  <p class="text-[13px] min-h-5 truncate {error ? 'text-danger' : 'text-fg-2'}" aria-live="polite">
    {#if busy}Decoding…{:else if error}{error}{:else if file}{file.name} · {fmtBytes(file.size)}{/if}
  </p>
</div>
