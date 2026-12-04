<script lang="ts">
  // Plays an in-memory video or audio Blob with native controls. No network request; URL revoked on change.
  import { setLocalSrc } from '../lib/media';
  let { blob, kind = 'video', label, class: cls = '', el = $bindable() }: {
    blob: Blob | null; kind?: 'video' | 'audio'; label: string; class?: string; el?: HTMLMediaElement;
  } = $props();
  $effect(() => {
    if (!el) return;
    if (!blob) { setLocalSrc(el, null); return; }
    const url = URL.createObjectURL(blob);
    setLocalSrc(el, url);
    return () => URL.revokeObjectURL(url);
  });
</script>

{#if kind === 'video'}
  <video bind:this={el} controls playsinline aria-label={label} class={cls}></video>
{:else}
  <audio bind:this={el} controls aria-label={label} class={cls}></audio>
{/if}
