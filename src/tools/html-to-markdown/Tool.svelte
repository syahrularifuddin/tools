<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { downloadText } from '../../lib/download';
  import { readText, fmtBytes, baseName } from '../../lib/files';
  import { iDownload } from '../../lib/icons';
  import { htmlToMarkdown, MAX_CHARS, type Opts } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    html: `<h1>Weekly update</h1>
<p>We shipped the <strong>new search</strong> and fixed <em>three</em> bugs. Details on the <a href="https://example.com/changelog">changelog</a>.</p>
<ul>
  <li>Faster results</li>
  <li><del>Beta label</del> removed</li>
</ul>
<table>
  <tr><th>Team</th><th>Done</th></tr>
  <tr><td>Web</td><td>12</td></tr>
</table>
<pre><code class="language-sh">npm run build</code></pre>`,
    heading: 'atx', bullet: '-', code: 'fenced', em: '_', strong: '**',
  });

  let md = $state('');
  let error = $state('');
  let fileName = $state('');
  let seq = 0;

  $effect(() => {
    const html = s.html;
    const o = { heading: s.heading, bullet: s.bullet, code: s.code, em: s.em, strong: s.strong } as Opts;
    const n = ++seq;
    if (html.length > MAX_CHARS) { error = 'This HTML is over 5 million characters. Convert a smaller part.'; md = ''; return; }
    htmlToMarkdown(html, o).then(
      (r) => { if (n === seq) { md = r; error = ''; } },
      () => { if (n === seq) error = 'The converter failed to load. Reload the page and try again.'; },
    );
  });

  async function open(files: File[]) {
    const f = files[0];
    if (f.size > MAX_CHARS) { error = `${f.name} is ${fmtBytes(f.size)}. Open an HTML file under 5 MB.`; return; }
    s.html = await readText(f);
    fileName = f.name;
  }
</script>

<div class="grid gap-6 lg:grid-cols-2 lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    <FileDrop label="HTML file" accept=".html,.htm,.xhtml,text/html" onfiles={open} compact />
    <TextField label="HTML" bind:value={s.html} rows={12} mono hint={fileName ? `From ${fileName}` : 'Paste HTML or open a file. Scripts and styles are dropped.'} />
    <details class="group" open>
      <summary class="cursor-pointer text-sm font-semibold min-h-11 flex items-center">Markdown style</summary>
      <div class="grid gap-4 pt-1">
        <Segmented label="Headings" bind:value={s.heading} options={[{ value: 'atx', label: '# Hash' }, { value: 'setext', label: 'Underlined' }]} />
        <Segmented label="Bullets" bind:value={s.bullet} options={['-', '*', '+']} />
        <Segmented label="Code blocks" bind:value={s.code} options={[{ value: 'fenced', label: 'Fenced ```' }, { value: 'indented', label: 'Indented' }]} />
        <div class="grid gap-4 sm:grid-cols-2">
          <Segmented label="Italic" bind:value={s.em} options={[{ value: '_', label: '_text_' }, { value: '*', label: '*text*' }]} />
          <Segmented label="Bold" bind:value={s.strong} options={[{ value: '**', label: '**text**' }, { value: '__', label: '__text__' }]} />
        </div>
      </div>
    </details>
  </div>

  <div class="card p-5 grid gap-3 min-w-0">
    <p class="label">Markdown</p>
    {#if error}
      <p class="hint-error" role="status">{error}</p>
    {:else if !s.html.trim()}
      <p class="text-sm text-fg-2" role="status">Paste some HTML to convert.</p>
    {:else}
      <pre class="font-mono text-[13px] leading-relaxed bg-subtle rounded-md p-3 overflow-auto max-h-[70vh] whitespace-pre-wrap [overflow-wrap:anywhere]"
        role="region" aria-label="Markdown output" aria-live="polite" tabindex="0">{md || ' '}</pre>
      {#if !md}<p class="text-[13px] text-fg-3">No text content found in this HTML.</p>{/if}
    {/if}
    <div class="flex flex-wrap gap-2">
      <CopyButton text={md} label="Copy Markdown" small />
      <button type="button" class="btn btn-primary btn-sm" disabled={!md}
        onclick={() => downloadText(`${md}\n`, `${fileName ? baseName(fileName) : 'converted'}.md`, 'text/markdown')}>
        <span class="text-[15px] flex">{@html iDownload}</span>Download .md
      </button>
    </div>
  </div>
</div>
