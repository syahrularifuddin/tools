<script lang="ts">
  // Loads the tool with the first file; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug, format = 'png' }: { slug: string; format?: string } = $props();
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug, format }}
  empty={`Choose a PDF. Each page is drawn in your browser and saved as ${format === 'jpeg' ? 'a JPEG' : format === 'webp' ? 'a WebP' : 'a PNG'} image; nothing is uploaded.`} />
