<script lang="ts" generics="P extends Record<string, unknown>">
  // Up-front stand-in for the video tools: a file picker and the empty state. The editor (players,
  // container reader, encoders) loads only once a file is chosen, keeping the first page load small.
  import type { Component } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import { VIDEO_ACCEPT, VIDEO_HINT } from './common';

  let { load, props, title, empty, side, label = 'Video', accept = VIDEO_ACCEPT, hint = VIDEO_HINT }: {
    load: () => Promise<{ default: Component<P & { initial: File[] }> }>; props: P;
    title: string; empty: string; side: string; label?: string; accept?: string; hint?: string;
  } = $props();
  let Editor = $state.raw<Component<P & { initial: File[] }> | null>(null);
  let initial = $state.raw<File[]>([]);
  let error = $state('');
  async function first(files: File[]) {
    initial = files;
    try { Editor = (await load()).default; } catch { error = 'Part of this tool failed to load. Reload the page and try again.'; }
  }
</script>

{#if Editor}
  <Editor {...props} {initial} />
{:else}
  <div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
    <div class="grid gap-4 min-w-0">
      <FileDrop {label} {accept} {hint} onfiles={first} />
      <div class="card p-5 text-sm text-fg-2" role="status">
        {#if error}<p class="text-danger">{error}</p>
        {:else if initial.length}<p>Opening {initial[0].name}…</p>
        {:else}<p class="font-semibold text-fg mb-1">{title}</p><p>{empty}</p>{/if}
      </div>
    </div>
    <div class="card p-5 text-sm text-fg-2">{side}</div>
  </div>
{/if}
