<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { downloadText } from '../../lib/download';
  import { readText, fmtBytes, baseName } from '../../lib/files';
  import { iDownload } from '../../lib/icons';
  import { formatMarkdown, type FmtOpts } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    md: `Release checklist
=================
Before you ship, check __every__ item below.
Ask in *#releases* if unsure.
##Steps ##
1) Bump the version
1) Update the changelog
1) Tag the release
* Notes go in \`CHANGELOG.md\`
+ Screenshots go in the wiki
***


~~~bash
npm run build
~~~
`,
    bullet: '-', ordered: 'sequential', em: '_', strong: '**', fence: '```',
  });

  let fileName = $state('');
  let fileError = $state('');
  const opts = $derived<FmtOpts>({ bullet: s.bullet, ordered: s.ordered, em: s.em, strong: s.strong, fence: s.fence } as FmtOpts);
  const out = $derived(formatMarkdown(s.md, opts));
  const changed = $derived.by(() => {
    const a = s.md.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n'), b = out.replace(/\n$/, '').split('\n');
    let n = 0;
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) n++;
    return n;
  });

  async function open(files: File[]) {
    const f = files[0];
    fileError = f.size > 5_000_000 ? `${f.name} is ${fmtBytes(f.size)}. Open a file under 5 MB.` : '';
    if (fileError) return;
    s.md = await readText(f);
    fileName = f.name;
  }
</script>

<div class="grid gap-6 lg:grid-cols-2 lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    <TextField label="Markdown" bind:value={s.md} rows={14} mono />
    <FileDrop label="Markdown file" accept=".md,.markdown,.mdown,.txt,text/markdown,text/plain" onfiles={open} compact />
    {#if fileError}<p class="hint-error" role="status">{fileError}</p>{/if}
    <details class="group" open>
      <summary class="cursor-pointer text-sm font-semibold min-h-11 flex items-center">Style</summary>
      <div class="grid gap-4 pt-1">
        <div class="grid gap-4 sm:grid-cols-2">
          <Segmented label="Bullet marker" bind:value={s.bullet} options={['-', '*', '+']} />
          <Segmented label="Code fence" bind:value={s.fence} options={['```', '~~~']} />
          <Segmented label="Italic" bind:value={s.em} options={[{ value: '_', label: '_text_' }, { value: '*', label: '*text*' }]} />
          <Segmented label="Bold" bind:value={s.strong} options={[{ value: '**', label: '**text**' }, { value: '__', label: '__text__' }]} />
        </div>
        <Segmented label="Numbered lists" bind:value={s.ordered} options={[{ value: 'sequential', label: '1. 2. 3.' }, { value: 'ones', label: '1. 1. 1.' }]} />
      </div>
    </details>
  </div>

  <div class="card p-5 grid gap-3 min-w-0">
    <div class="flex flex-wrap items-baseline justify-between gap-2">
      <p class="label mb-0">Formatted Markdown</p>
      <p class="text-[13px] text-fg-2" aria-live="polite">{!s.md.trim() ? '' : changed ? `${changed} line${changed === 1 ? '' : 's'} changed` : 'Already formatted'}</p>
    </div>
    {#if out}
      <pre class="font-mono text-[13px] leading-relaxed bg-subtle rounded-md p-3 overflow-auto max-h-[70vh] whitespace-pre-wrap [overflow-wrap:anywhere]"
        role="region" aria-label="Formatted Markdown output" tabindex="0">{out}</pre>
    {:else}
      <p class="text-sm text-fg-2" role="status">Paste Markdown or open a file to format it.</p>
    {/if}
    <div class="flex flex-wrap gap-2">
      <CopyButton text={out} label="Copy Markdown" small />
      <button type="button" class="btn btn-primary btn-sm" disabled={!out}
        onclick={() => downloadText(out, `${fileName ? baseName(fileName) : 'formatted'}.md`, 'text/markdown')}>
        <span class="text-[15px] flex">{@html iDownload}</span>Download .md
      </button>
    </div>
  </div>
</div>
