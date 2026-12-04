<script lang="ts" generics="P extends Record<string, unknown>">
  // Up-front stand-in for the audio file tools: the file picker and the empty state. The tool
  // (decoder, waveform, DSP, WAV writer) loads once a file is chosen and opens it as `initial`.
  import type { Component } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import { ACCEPT, HINT } from './audio';

  let { load, props, empty, label = 'Audio file', multiple = false, hint = HINT }: {
    load: () => Promise<{ default: Component<P & { initial: File[] }> }>; props: P;
    empty: string; label?: string; multiple?: boolean; hint?: string;
  } = $props();
  let View = $state.raw<Component<P & { initial: File[] }> | null>(null);
  let initial = $state.raw<File[]>([]);
  let error = $state('');
  async function first(files: File[]) {
    initial = files; error = '';
    try { View = (await load()).default; } catch { error = 'Part of this tool failed to load. Reload the page and try again.'; }
  }
</script>

{#if View}
  <View {...props} {initial} />
{:else}
  <div class="card p-5 grid gap-4 min-w-0">
    <div class="grid gap-2 min-w-0">
      <FileDrop {label} {multiple} accept={ACCEPT} {hint} onfiles={first} />
      <p class="text-[13px] min-h-5 truncate {error ? 'text-danger' : 'text-fg-2'}" aria-live="polite">{error || (initial.length ? 'Decoding…' : '')}</p>
    </div>
    <p class="text-sm text-fg-2">{empty}</p>
  </div>
{/if}
