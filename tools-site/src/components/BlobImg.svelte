<script lang="ts">
  // Shows an in-memory image (Blob/File) without a network request. The object URL is revoked on change and unmount.
  import { setLocalSrc } from '../lib/media';
  let { blob, alt, class: cls = '' }: { blob: Blob | null; alt: string; class?: string } = $props();
  let img: HTMLImageElement;
  $effect(() => {
    if (!blob) { setLocalSrc(img, null); return; }
    const url = URL.createObjectURL(blob);
    setLocalSrc(img, url);
    return () => URL.revokeObjectURL(url);
  });
</script>

<img bind:this={img} {alt} class={cls} />
