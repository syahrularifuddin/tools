<script lang="ts">
  // Up front: the two pickers (they stay mounted: a picker swapped out mid-upload would drop
  // its change event) and the empty state. The viewer loads once a file is chosen.
  import FileDrop from '../../components/FileDrop.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import type { Component } from 'svelte';
  import { ACCEPT } from '../image-convert/formats';

  let { slug }: { slug: string } = $props();
  // svelte-ignore state_referenced_locally
  const s = toolState(slug, { mode: 'slider', tolerance: 16 });
  let a = $state<File | null>(null);
  let b = $state<File | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the view's props are its own
  let View = $state<Component<any> | null>(null);
  async function pick(which: 'a' | 'b', files: File[]) {
    if (which === 'a') a = files[0]; else b = files[0];
    View ??= (await import('./View.svelte')).default;
  }
</script>

<div class="grid gap-4">
  <div class="grid gap-4 sm:grid-cols-2">
    <FileDrop label="First image" accept={ACCEPT} compact={!!a} hint={a ? a.name : 'The original, or “before”.'} onfiles={(f) => pick('a', f)} />
    <FileDrop label="Second image" accept={ACCEPT} compact={!!b} hint={b ? b.name : 'The changed version, or “after”.'} onfiles={(f) => pick('b', f)} />
  </div>
  {#if View}
    <View {a} {b} {s} />
  {:else}
    <div class="card p-5 text-fg-2">Choose two images to compare them with a sliding divider, side by side, or as a difference map that marks every changed pixel, with a similarity score. Both stay in this tab.</div>
  {/if}
</div>
