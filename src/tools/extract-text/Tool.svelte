<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { downloadText } from '../../lib/download';
  import { fmt } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import { extract, kinds } from './logic';

  // `kind` set = preset page (e.g. extract-emails) locked to one kind.
  let { slug, kind: fixed = '' }: { slug: string; kind?: string } = $props();
  const s = toolState(slug, {
    text: 'Launch notes #release #Halo: questions to ana@example.com or @halo_team.\nDocs at https://example.com/docs (see www.example.org/faq). Support: +62 812-3456-7890.\nWe shipped 12 tools, 3.5x faster, and fixed 1,024 bugs. Write to ana@example.com again! #release',
    kind: 'urls', unique: true, sort: false,
  });
  const kind = $derived(kinds.find((k) => k.id === (fixed || s.kind)) ?? kinds[0]);
  const r = $derived(extract(s.text, kind.id, { unique: s.unique, sort: s.sort }));
  const joined = $derived(r.items.join('\n'));
  const SHOW = 1000; // a CopyButton per row: rendering 100k+ rows freezes the page
  const noun = (n: number) => (n === 1 ? kind.one : kind.label.toLowerCase().replace(/^url/, 'URL'));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Text" bind:value={s.text} rows={10} placeholder="Paste text, HTML, a chat log…" />
    {#if !fixed}
      <Select label="Extract" bind:value={s.kind} options={kinds.map((k) => ({ value: k.id, label: k.label }))} />
    {/if}
    <div class="grid">
      <Toggle label="Remove duplicates" bind:checked={s.unique} />
      <Toggle label="Sort" bind:checked={s.sort} hint={kind.id === 'numbers' ? 'Smallest first' : 'A to Z'} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    <ResultCard label="Found" tone="primary" copy={null}
      value="{fmt(r.items.length)} {noun(r.items.length)}"
      sub={s.unique && r.found > r.items.length ? `${fmt(r.found - r.items.length)} ${r.found - r.items.length === 1 ? 'duplicate' : 'duplicates'} removed` : ''} />
    {#if r.items.length}
      <section class="card" aria-labelledby="extract-h">
        <div class="flex flex-wrap items-center gap-2 px-4 py-2.5 border-b border-line">
          <h2 id="extract-h" class="text-sm font-semibold flex-1">{kind.label}</h2>
          <CopyButton text={joined} small label="Copy all" />
          <button type="button" class="btn btn-ghost btn-sm" onclick={() => downloadText(joined, `${kind.id}.txt`)}><span class="text-[15px] flex">{@html iDownload}</span><span>Download</span></button>
        </div>
        <div class="max-h-[28rem] overflow-auto" tabindex="0" role="region" aria-label="{kind.label} found">
        <ol class="divide-y divide-line text-sm">
          {#each r.items.slice(0, SHOW) as item, i (i)}
            <li class="flex items-center gap-3 px-4 py-1.5">
              <span class="w-8 shrink-0 text-fg-3 tabular text-right">{i + 1}</span>
              <span class="flex-1 min-w-0 font-mono [overflow-wrap:anywhere]">{item}</span>
              <CopyButton text={item} iconOnly label="Copy {item}" />
            </li>
          {/each}
        </ol>
        {#if r.items.length > SHOW}<p class="px-4 py-2.5 border-t border-line text-sm text-fg-2">{fmt(r.items.length - SHOW)} more not shown. Use Copy all or Download to get every one.</p>{/if}
        </div>
      </section>
    {:else}
      <div class="card p-5 text-fg-2 text-sm">No {kind.label.toLowerCase().replace(/^url/, 'URL')} in this text.</div>
    {/if}
  </div>
</div>
