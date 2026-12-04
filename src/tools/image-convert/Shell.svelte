<script lang="ts">
  // First-load stand-in for a tool's view: a file picker and the empty state. The view (and all
  // its code) loads once a file is chosen and receives those files as `initial`.
  import FileDrop from '../../components/FileDrop.svelte';
  import type { Component } from 'svelte';
  import { ACCEPT } from './formats';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each tool's view has its own props
  type AnyView = Component<any>;
  let { label, empty, hint = '', multiple = false, load, view = {} }: {
    label: string; empty: string; hint?: string; multiple?: boolean;
    load: () => Promise<{ default: AnyView }>; view?: Record<string, unknown>;
  } = $props();
  let View = $state<AnyView | null>(null);
  let initial = $state.raw<File[]>([]);
  async function first(files: File[]) {
    initial = files;
    View = (await load()).default;
  }
</script>

{#if View}
  <View {...view} {initial} />
{:else}
  <div class="grid gap-4 min-w-0 max-w-2xl">
    <FileDrop {label} {multiple} accept={ACCEPT} {hint} onfiles={first} />
    <div class="card p-5 text-fg-2">{empty}</div>
  </div>
{/if}
