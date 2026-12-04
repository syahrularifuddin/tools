<script lang="ts">
  // Loads the tool with the first images; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug }: { slug: string } = $props();
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug }} label="Images" multiple accept="image/*,.heic,.heif,.svg"
  hint="JPEG, PNG, WebP, GIF, BMP, SVG; up to 50 megapixels each."
  empty="Choose one or more images. Each becomes a page of one PDF, in the order you set, on the page size and with the margins you pick. Nothing is uploaded." />
