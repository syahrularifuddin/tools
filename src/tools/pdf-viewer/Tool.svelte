<script lang="ts">
  // Loads the tool with the first file; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from './LazyPdf.svelte';
  let { slug, present = false }: { slug: string; present?: boolean } = $props();
</script>

<LazyPdf load={() => (present ? import('./Present.svelte') : import('./Viewer.svelte'))} props={{ slug }} label={present ? 'Slides (PDF)' : 'PDF file'}
  empty={present ? 'Choose a PDF to show it as slides, one page at a time. Go full screen and use the arrow keys or Space to move on.' : 'Choose a PDF to read it here: zoom, page thumbnails, text search and keyboard shortcuts. It opens in this tab only.'} />
