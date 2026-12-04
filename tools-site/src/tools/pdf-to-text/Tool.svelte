<script lang="ts">
  // Loads the tool with the first file; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug, output = 'text' }: { slug: string; output?: 'text' | 'html' | 'count' } = $props();
  const EMPTY = {
    text: 'Choose a PDF to pull out its text, page by page, with lines and paragraphs rebuilt. Copy it or save it as a .txt file.',
    html: 'Choose a PDF to turn its text into clean HTML: headings, paragraphs and one section per page, ready to copy or save.',
    count: 'Choose a PDF to count its words and characters, page by page, with an estimated reading time.',
  };
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug, output }} empty={EMPTY[output]} />
