<script lang="ts">
  // Loads the tool with the first file; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug, kind = 'watermark' }: { slug: string; kind?: string } = $props();
  const EMPTY: Record<string, string> = {
    watermark: 'Choose a PDF to stamp text such as CONFIDENTIAL or DRAFT across its pages, at the size, angle and opacity you pick.',
    'page-numbers': 'Choose a PDF to number its pages, for example "Page 3 of 12", in the corner or centre you pick.',
    'header-footer': 'Choose a PDF to add a header and a footer line to its pages, with the file name, page numbers or your own text.',
    date: 'Choose a PDF to stamp a date on its pages, in the format and position you pick.',
    bates: 'Choose a PDF to add Bates numbers (a prefix and a running, zero-padded number) to every page.',
  };
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug, kind }} empty={`${EMPTY[kind] ?? EMPTY.watermark} The file never leaves this tab.`} />
