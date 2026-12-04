<script lang="ts">
  // Loads the tool with the first file; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug, focus = '' }: { slug: string; focus?: string } = $props();
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug, focus }} label={focus === 'count' ? 'PDF files' : 'PDF file'} multiple={focus === 'count'}
  empty={focus === 'count' ? 'Choose one or more PDFs to see how many pages each has and the total across all of them.' : 'Choose a PDF to inspect it: pages and sizes, version, fonts, colours, attachments, what takes up space, and its objects.'} />
