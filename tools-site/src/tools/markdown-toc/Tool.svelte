<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { headings, toc, insertToc, type TocOpts } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    md: `# Project handbook

## Getting started
### Install
### First run

## Daily work
### Code review
### Releases

## FAQ
## FAQ
`,
    min: '2', max: '3', marker: '-', indent: '2', output: 'toc',
  });

  const levels = [1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: `H${n}` }));
  const list = $derived(headings(s.md));
  const opts = $derived<TocOpts>({ min: Number(s.min), max: Number(s.max), marker: s.marker as TocOpts['marker'], indent: Number(s.indent) });
  const error = $derived(opts.min > opts.max ? 'The top level must be the same as or above the deepest level.' : '');
  const tocText = $derived(error ? '' : toc(list, opts));
  const used = $derived(list.filter((h) => h.level >= opts.min && h.level <= opts.max && h.text).length);
  const out = $derived(s.output === 'doc' && tocText ? insertToc(s.md, tocText) : tocText);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    <TextField label="Markdown" bind:value={s.md} rows={14} mono hint="Headings inside fenced code blocks are ignored." />
    <div class="grid grid-cols-2 gap-4">
      <Select label="Top level" bind:value={s.min} options={levels} />
      <Select label="Deepest level" bind:value={s.max} options={levels} />
    </div>
    {#if error}<p class="hint-error" role="status">{error}</p>{/if}
    <Segmented label="List style" bind:value={s.marker} options={[{ value: '-', label: '- Dash' }, { value: '*', label: '* Star' }, { value: '1.', label: '1. Numbered' }]} />
    <Segmented label="Indent" bind:value={s.indent} options={[{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }]} />
  </div>

  <div class="grid gap-3 min-w-0">
    <Segmented label="Output" bind:value={s.output} options={[{ value: 'toc', label: 'Table of contents' }, { value: 'doc', label: 'Document with TOC' }]} />
    <div class="card p-5 grid gap-3 min-w-0">
      <p class="text-[13px] text-fg-2" aria-live="polite">{used} of {list.length} heading{list.length === 1 ? '' : 's'} included</p>
      {#if error}
        <p class="text-sm text-fg-2" role="status">Fix the levels to see the table of contents.</p>
      {:else if !tocText}
        <p class="text-sm text-fg-2" role="status">{list.length ? 'No headings in the chosen levels.' : 'No headings found. Headings start with # or are underlined with === or ---.'}</p>
      {:else}
        <pre class="font-mono text-[13px] leading-relaxed bg-subtle rounded-md p-3 overflow-auto max-h-[65vh] whitespace-pre-wrap [overflow-wrap:anywhere]"
          role="region" aria-label="Table of contents output" tabindex="0">{out}</pre>
      {/if}
      <CopyButton text={out} label={s.output === 'doc' ? 'Copy document' : 'Copy TOC'} small />
      {#if s.output === 'doc'}<p class="text-[13px] text-fg-3">The TOC goes between <code class="font-mono">&lt;!-- toc --&gt;</code> and <code class="font-mono">&lt;!-- tocstop --&gt;</code> (replacing an older one), else after the first H1.</p>{/if}
    </div>
  </div>
</div>
