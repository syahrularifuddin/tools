<script lang="ts">
  // Loads the tool with the first file; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug, mode = 'nup' }: { slug: string; mode?: string } = $props();
  const EMPTY: Record<string, string> = {
    nup: 'Choose a PDF to print several pages on one sheet: 2, 4, 6, 8, 9 or 16 per side.',
    booklet: 'Choose a PDF to lay it out as a folded booklet: print double-sided, fold in the middle, staple.',
    crop: 'Choose a PDF to trim its pages, by margins you set or by cutting away white space automatically.',
    resize: 'Choose a PDF to fit every page onto A4, Letter, A3, A5 or Legal paper.',
    margins: 'Choose a PDF to add white space around its pages, for binding or notes.',
    flatten: 'Choose a PDF with form fields to turn the filled-in values into ordinary page content.',
  };
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug, mode }} empty={EMPTY[mode] ?? EMPTY.nup} />
