<script lang="ts">
  // Up-front stand-in for Batch.svelte: a file picker and the empty state. The list, preview,
  // download and ZIP code load only once files are chosen, keeping the first page load small.
  import FileDrop from '../../components/FileDrop.svelte';
  import type { Component, ComponentProps } from 'svelte';
  import type BatchType from './Batch.svelte';
  import { ACCEPT } from './formats';

  type Props = Omit<ComponentProps<typeof BatchType>, 'initial'>;
  let props: Props = $props();
  let Batch = $state<Component<ComponentProps<typeof BatchType>> | null>(null);
  let initial = $state.raw<File[]>([]);
  async function first(files: File[]) {
    initial = files;
    Batch = (await import('./Batch.svelte')).default;
  }
</script>

{#if Batch}
  <Batch {...props} {initial} />
{:else}
  <div class="grid gap-4 min-w-0">
    <FileDrop label={props.label ?? 'Images'} multiple={props.multiple ?? true} accept={ACCEPT} hint={props.hint ?? 'PNG, JPEG, WebP, GIF, BMP, AVIF or SVG.'} onfiles={first} />
    <div class="card p-5 text-fg-2">{props.empty}</div>
  </div>
{/if}
