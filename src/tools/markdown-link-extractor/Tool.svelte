<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { extractLinks, dedupe, KIND_LABEL, type Kind } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    md: `# Resources

Start with the [user guide](https://example.com/guide) and the [FAQ][faq].
![Architecture diagram](docs/architecture.png)

Questions? Write to <help@example.com> or see https://example.com/support.
Same guide again: [guide](https://example.com/guide)

[faq]: https://example.com/faq "Frequently asked questions"
`,
    kind: 'all', unique: true,
  });

  let fileError = $state('');
  const all = $derived(extractLinks(s.md));
  const shown = $derived.by(() => {
    const list = s.kind === 'all' ? all : all.filter((f) => f.kind === s.kind);
    return s.unique ? dedupe(list) : list;
  });
  const rows = $derived(shown.map((f) => ({ kind: KIND_LABEL[f.kind], text: f.text || '—', url: f.url, line: f.line })));
  const counts = $derived(all.reduce((m, f) => m.set(f.kind, (m.get(f.kind) ?? 0) + 1), new Map<Kind, number>()));
  const summary = $derived([...counts].map(([k, n]) => `${n} ${KIND_LABEL[k].toLowerCase()}${n === 1 ? '' : 's'}`).join(' · '));

  async function open(files: File[]) {
    const f = files[0];
    const { readText, fmtBytes } = await import('../../lib/files');
    fileError = f.size > 5_000_000 ? `${f.name} is ${fmtBytes(f.size)}. Open a file under 5 MB.` : '';
    if (!fileError) s.md = await readText(f);
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    <TextField label="Markdown" bind:value={s.md} rows={14} mono hint="Links inside code blocks and inline code are skipped." />
    <FileDrop label="Markdown file" accept=".md,.markdown,.mdown,.txt,text/markdown,text/plain" onfiles={open} compact />
    {#if fileError}<p class="hint-error" role="status">{fileError}</p>{/if}
    <Select label="Show" bind:value={s.kind} options={[{ value: 'all', label: 'All links' }, ...Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label: `${label}s` }))]} />
    <Toggle label="Remove duplicate URLs" bind:checked={s.unique} />
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-3">
      <p class="text-2xl font-bold tabular text-primary" aria-live="polite">{shown.length} URL{shown.length === 1 ? '' : 's'}</p>
      <p class="text-[13px] text-fg-2">{all.length ? `Found ${summary}.` : 'No links found yet. Paste Markdown with [text](url) links, images, <autolinks> or plain URLs.'}</p>
      <div><CopyButton text={shown.map((f) => f.url).join('\n')} label="Copy URLs" small /></div>
    </div>
    {#if rows.length}
      <DataTable caption="Links" filename="markdown-links.csv" rows={rows}
        columns={[{ key: 'kind', label: 'Type' }, { key: 'text', label: 'Text' }, { key: 'url', label: 'URL' }, { key: 'line', label: 'Line', align: 'right' }]} />
    {/if}
  </div>
</div>
