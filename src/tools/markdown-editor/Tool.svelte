<script lang="ts">
  import { tick } from 'svelte';
  import Field from '../../components/Field.svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { debounced } from '../json-studio/debounce.svelte';
  import { iDownload } from '../../lib/icons';
  import iBold from 'lucide-static/icons/bold.svg?raw';
  import iItalic from 'lucide-static/icons/italic.svg?raw';
  import iHeading from 'lucide-static/icons/heading.svg?raw';
  import iLink from 'lucide-static/icons/link.svg?raw';
  import iList from 'lucide-static/icons/list.svg?raw';
  import iListOrdered from 'lucide-static/icons/list-ordered.svg?raw';
  import iQuote from 'lucide-static/icons/text-quote.svg?raw';
  import iCode from 'lucide-static/icons/code.svg?raw';
  import iCodeBlock from 'lucide-static/icons/square-code.svg?raw';
  import { demoteHeadings, textStats, firstHeading, fileStem, MAX_CHARS } from './logic';
  import type { Action } from './actions';

  // `mode`: editor (markdown-editor), preview (markdown-preview: open a file), html (markdown-to-html).
  let { slug, mode = 'editor' }: { slug: string; mode?: 'editor' | 'preview' | 'html' } = $props();

  const DEFAULTS = {
    editor: `# Trip notes

Write **Markdown** on the left and the preview updates as you type. Select text and use the toolbar, or press Ctrl/⌘ + B and Ctrl/⌘ + I.

## Packing list

- [x] Passport
- [ ] Charger
- Snacks for the _long_ train ride

## Budget

| Item | Cost |
| --- | ---: |
| Train | 45 |
| Hotel | 120 |

> Everything stays in this tab. Nothing is uploaded.

\`\`\`js
const total = 45 + 120;
\`\`\`
`,
    preview: `# Markdown preview

Open a \`.md\` file above to read it here, rendered with tables, task lists and code blocks.

Remote images are **not loaded**, so a file can't make this page contact another server.
`,
    html: `# Hello

Some **bold** text, a [link](https://example.com) and a list:

1. One
2. Two
`,
  };

  const s = toolState(slug, { md: DEFAULTS[mode], view: 'html', full: false });
  // Render and count at once for short documents, after a typing pause for long ones.
  const mdView = debounced(() => s.md, 20_000, 150);

  let ta = $state<HTMLTextAreaElement>();
  let html = $state('');
  let error = $state('');
  let fileName = $state('');
  let fileError = $state('');
  let seq = 0;
  let htmlDocument = $state.raw<typeof import('./document').htmlDocument>();

  $effect(() => {
    const md = mdView.value;
    const n = ++seq;
    if (md.length > MAX_CHARS) { error = 'This document is over 2 million characters. Split it into smaller files.'; html = ''; return; }
    // The renderer (and marked + DOMPurify behind it) and the HTML file wrapper load on first use.
    Promise.all([import('./render'), import('./document')]).then(([m, d]) => { htmlDocument = d.htmlDocument; return m.renderMarkdown(md); }).then(
      (h) => { if (n === seq) { html = h; error = ''; } },
      () => { if (n === seq) error = 'The Markdown renderer failed to load. Reload the page and try again.'; },
    );
  });

  const shown = $derived(demoteHeadings(html));
  const stats = $derived(textStats(mdView.value));
  const title = $derived(firstHeading(mdView.value));
  const stem = $derived(fileStem(mdView.value));
  const doc = $derived(htmlDocument ? htmlDocument(html, title) : '');
  const out = $derived(s.full ? doc : html.trim());
  // Download code loads on click.
  const downloadText = (text: string, name: string, type: string) => void import('../../lib/download').then((m) => m.downloadText(text, name, type));
  const plural = (n: number, w: string) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;

  async function act(a: Action) {
    if (!ta) return;
    const { applyAction } = await import('./actions');
    const r = applyAction({ text: s.md, start: ta.selectionStart, end: ta.selectionEnd }, a);
    s.md = r.text;
    await tick();
    ta.focus();
    ta.setSelectionRange(r.start, r.end);
  }

  function keys(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const a = ({ b: 'bold', i: 'italic', k: 'link' } as Record<string, Action>)[e.key.toLowerCase()];
    if (a) { e.preventDefault(); act(a); }
  }

  async function open(files: File[]) {
    const f = files[0];
    fileError = '';
    const { readText, fmtBytes } = await import('../../lib/files');
    if (f.size > 5_000_000) { fileError = `${f.name} is ${fmtBytes(f.size)}. Open a Markdown file under 5 MB.`; return; }
    s.md = await readText(f);
    fileName = `${f.name} · ${fmtBytes(f.size)}`;
  }

  const tools: { a: Action; label: string; icon: string }[] = [
    { a: 'bold', label: 'Bold', icon: iBold }, { a: 'italic', label: 'Italic', icon: iItalic },
    { a: 'heading', label: 'Heading', icon: iHeading }, { a: 'link', label: 'Link', icon: iLink },
    { a: 'bullet', label: 'Bulleted list', icon: iList }, { a: 'numbered', label: 'Numbered list', icon: iListOrdered },
    { a: 'quote', label: 'Quote', icon: iQuote }, { a: 'code', label: 'Inline code', icon: iCode },
    { a: 'codeblock', label: 'Code block', icon: iCodeBlock },
  ];
</script>

{#snippet source(rows: number)}
  <Field label="Markdown">
    {#snippet children({ id, describedby })}
      <textarea {id} bind:this={ta} bind:value={s.md} {rows} class="input font-mono text-sm leading-relaxed resize-y"
        aria-describedby={describedby} spellcheck="false" onkeydown={keys}></textarea>
    {/snippet}
  </Field>
{/snippet}

{#snippet preview(cls: string)}
  {#if error}
    <p class="hint-error" role="status">{error}</p>
  {:else if !s.md.trim()}
    <p class="text-sm text-fg-2">Nothing to preview yet.</p>
  {:else}
    <!-- eslint-disable-next-line no-restricted-syntax -- output of render.ts: DOMPurify, local images only -->
    <div class="md-body overflow-auto {cls}" role="region" aria-label="Rendered preview" tabindex="0">{@html shown}</div>
  {/if}
{/snippet}

{#snippet counts()}
  <p class="text-[13px] text-fg-2" aria-live="polite">{plural(stats.words, 'word')} · {plural(stats.chars, 'character')} · {stats.minutes ? `${stats.minutes} min read` : 'no reading time'}</p>
{/snippet}

{#snippet downloadHtml(primary: boolean)}
  <button type="button" class="btn {primary ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick={() => downloadText(doc, `${stem}.html`, 'text/html')} disabled={!html}>
    <span class="text-[15px] flex">{@html iDownload}</span>Download .html
  </button>
{/snippet}

{#if mode === 'editor'}
  <div class="grid gap-6 lg:grid-cols-2 lg:items-start">
    <div class="card p-5 grid gap-3 min-w-0">
      <div role="group" aria-label="Formatting" class="flex flex-wrap gap-1 -mx-1">
        {#each tools as t (t.a)}
          <button type="button" class="btn btn-ghost btn-sm w-9 pointer-coarse:w-11 px-0" aria-label={t.label} title={t.label} onclick={() => act(t.a)}>
            <!-- eslint-disable-next-line no-restricted-syntax -- bundled lucide icon string from the tools list -->
            <span class="text-[16px] flex">{@html t.icon}</span>
          </button>
        {/each}
      </div>
      {@render source(18)}
      {@render counts()}
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn btn-primary btn-sm" onclick={() => downloadText(s.md, `${stem}.md`, 'text/markdown')} disabled={!s.md}>
          <span class="text-[15px] flex">{@html iDownload}</span>Download .md
        </button>
        {@render downloadHtml(false)}
      </div>
    </div>
    <div class="card p-5 grid gap-3 min-w-0 lg:sticky lg:top-20">
      <p class="label">Preview</p>
      {@render preview('lg:max-h-[75vh]')}
    </div>
  </div>
{:else if mode === 'preview'}
  <div class="grid gap-6">
    <div class="card p-5 grid gap-3">
      <FileDrop label="Markdown file" accept=".md,.markdown,.mdown,.txt,text/markdown,text/plain" onfiles={open} compact hint="Markdown or plain text, up to 5 MB." />
      {#if fileError}<p class="hint-error" role="status">{fileError}</p>{:else if fileName}<p class="text-[13px] text-fg-2" role="status">Showing {fileName}</p>{/if}
      <details class="group">
        <summary class="cursor-pointer text-sm font-medium min-h-11 flex items-center">Edit source</summary>
        <div class="grid gap-3 pt-2">{@render source(12)}</div>
      </details>
    </div>
    <div class="card p-5 sm:p-8 grid gap-4 min-w-0">
      <div class="flex flex-wrap items-center justify-between gap-3">
        {@render counts()}
        {@render downloadHtml(false)}
      </div>
      {@render preview('max-w-3xl')}
    </div>
  </div>
{:else}
  <div class="grid gap-6 lg:grid-cols-2 lg:items-start">
    <div class="card p-5 grid gap-3 min-w-0">
      {@render source(16)}
      {@render counts()}
      <Toggle label="Full HTML document" bind:checked={s.full} hint="Adds doctype, head, title and basic styles." />
    </div>
    <div class="grid gap-3 min-w-0">
      <Tabs id="md-out" label="Output" bind:value={s.view} options={[{ value: 'html', label: 'HTML' }, { value: 'preview', label: 'Preview' }]} />
      <div class="card p-5 grid gap-3 min-w-0" role="tabpanel" id="md-out-panel" aria-labelledby="md-out-{s.view}">
        {#if s.view === 'html'}
          {#if error}
            <p class="hint-error" role="status">{error}</p>
          {:else}
            <pre class="font-mono text-[13px] leading-relaxed bg-subtle rounded-md p-3 overflow-auto max-h-[60vh] whitespace-pre-wrap [overflow-wrap:anywhere]" role="region" aria-label="HTML output" tabindex="0">{out}</pre>
          {/if}
        {:else}
          {@render preview('max-h-[60vh]')}
        {/if}
        <div class="flex flex-wrap gap-2">
          <CopyButton text={out} label="Copy HTML" small />
          <button type="button" class="btn btn-primary btn-sm" onclick={() => downloadText(doc, `${stem}.html`, 'text/html')} disabled={!html}>
            <span class="text-[15px] flex">{@html iDownload}</span>Download .html
          </button>
        </div>
        <p class="text-[13px] text-fg-3">Sanitised: scripts, styles, forms and remote images are removed.</p>
      </div>
    </div>
  </div>
{/if}

<style>
  .md-body { contain: paint; line-height: 1.65; overflow-wrap: anywhere; font-size: 15px; }
  .md-body > :global(:first-child) { margin-top: 0; }
  /* Headings are shifted down one level (the page owns the h1): h2 here is a Markdown "#". */
  .md-body :global(:is(h2, h3, h4, h5, h6)) { font-weight: 700; line-height: 1.25; letter-spacing: -0.01em; margin: 1.4em 0 0.5em; }
  .md-body :global(h2) { font-size: 1.75rem; }
  .md-body :global(h3) { font-size: 1.35rem; padding-bottom: 0.25em; border-bottom: 1px solid var(--color-line); }
  .md-body :global(h4) { font-size: 1.15rem; }
  .md-body :global(:is(h5, h6)) { font-size: 1rem; }
  .md-body :global(:is(p, ul, ol, blockquote, pre, table)) { margin: 0.75em 0; }
  .md-body :global(ul) { list-style: disc; padding-left: 1.5em; }
  .md-body :global(ol) { list-style: decimal; padding-left: 1.5em; }
  .md-body :global(li > :is(ul, ol)) { margin: 0.25em 0; }
  .md-body :global(li:has(> input[type='checkbox'])) { list-style: none; margin-left: -1.3em; }
  .md-body :global(input[type='checkbox']) { margin-right: 0.4em; vertical-align: -1px; accent-color: var(--color-primary); }
  .md-body :global(a) { color: var(--color-primary); text-decoration: underline; text-underline-offset: 2px; }
  .md-body :global(blockquote) { padding-left: 1em; border-left: 3px solid var(--color-line-strong); color: var(--color-fg-2); }
  .md-body :global(code) { font-family: var(--font-mono); font-size: 0.88em; background: var(--color-subtle); padding: 0.1em 0.35em; border-radius: var(--radius-xs); }
  .md-body :global(pre) { background: var(--color-subtle); padding: 0.9em 1em; border-radius: var(--radius-md); overflow-x: auto; }
  .md-body :global(pre code) { background: none; padding: 0; font-size: 13px; overflow-wrap: normal; }
  .md-body :global(table) { display: block; overflow-x: auto; max-width: 100%; border-collapse: collapse; font-size: 14px; }
  .md-body :global(:is(th, td)) { border: 1px solid var(--color-line); padding: 0.35em 0.7em; }
  .md-body :global(th) { background: var(--color-subtle); font-weight: 600; }
  .md-body :global(hr) { border: 0; border-top: 1px solid var(--color-line); margin: 1.5em 0; }
  .md-body :global(img) { max-width: 100%; }
  .md-body :global(img:not([src])) { display: inline-block; font-size: 13px; color: var(--color-fg-3); }
</style>
