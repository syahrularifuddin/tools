<script lang="ts">
  // Loads the tool with the first file (or on "Type or paste"); see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  type Source = 'html' | 'markdown' | 'docx';
  let { slug, source = 'html' }: { slug: string; source?: Source } = $props();
  const LABEL: Record<Source, string> = { html: 'HTML file', markdown: 'Markdown file', docx: 'Word document' };
  const ACCEPT: Record<Source, string> = {
    html: '.html,.htm,text/html,.md,.markdown,.txt',
    markdown: '.md,.markdown,.txt,text/markdown,text/plain,.html,.htm',
    docx: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  };
  const EMPTY: Record<Source, string> = {
    html: 'Open an HTML file or type HTML. It is cleaned, laid out with standard PDF fonts and saved as a PDF in this tab.',
    markdown: 'Open a Markdown file or type Markdown. Headings, lists, quotes and code are laid out as a PDF in this tab.',
    docx: 'Choose a Word (.docx) document. Its text, headings and lists are laid out as a PDF here; nothing is uploaded.',
  };
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug, source }} label={LABEL[source]} accept={ACCEPT[source]}
  hint={source === 'docx' ? 'Word .docx' : ''} start={source === 'docx' ? '' : 'Type or paste instead'} empty={EMPTY[source]} />
