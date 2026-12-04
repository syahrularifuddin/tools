<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt } from '../../lib/num';
  import { inspect, MAX_POINTS } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { text: 'Café 👍🏽 👨‍👩‍👧 🇮🇩' });

  const r = $derived(inspect(s.text));
  const points = $derived(r.graphemes.flatMap((g) => g.points));
  const rows = $derived(points.map((p) => ({
    g: p.grapheme, char: p.show, cp: p.label, name: p.name || '—', category: p.category, script: p.script,
    utf8: p.utf8, utf16: p.utf16, dec: p.cp,
  })));
  const columns = [
    { key: 'g', label: 'Grapheme', align: 'right' as const }, { key: 'char', label: 'Char' }, { key: 'cp', label: 'Code point' },
    { key: 'name', label: 'Name' }, { key: 'category', label: 'Category' }, { key: 'script', label: 'Script' },
    { key: 'utf8', label: 'UTF-8 bytes' }, { key: 'utf16', label: 'UTF-16 units' }, { key: 'dec', label: 'Decimal', align: 'right' as const },
  ];
  const strip = $derived(r.graphemes.slice(0, 300));
</script>

<div class="grid gap-6">
  <div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
    <div class="card p-5 grid gap-4">
      <TextField label="Text" bind:value={s.text} rows={4} hint="Paste anything: emoji, accents, invisible characters, other scripts." />
    </div>
    <div class="grid grid-cols-2 gap-3 min-w-0">
      <ResultCard size="sm" tone="primary" label="Graphemes (what you see)" value={fmtInt(r.count)} copy={null} />
      <ResultCard size="sm" label="Code points" value={fmtInt(r.codePoints)} copy={null} />
      <ResultCard size="sm" label="UTF-16 units (JS length)" value={fmtInt(r.utf16)} copy={null} />
      <ResultCard size="sm" label="UTF-8 bytes" value={fmtInt(r.utf8)} copy={null} />
    </div>
  </div>

  {#if r.count}
    <section aria-labelledby="ui-graphemes" class="grid gap-2">
      <h2 id="ui-graphemes" class="text-sm font-semibold">Grapheme clusters</h2>
      <ol class="flex flex-wrap gap-2">
        {#each strip as g, i (i)}
          <li class="rounded-md bg-subtle border border-line px-2.5 py-1.5 text-center min-w-12">
            <span class="block text-xl leading-tight whitespace-pre">{g.points.length === 1 ? g.points[0].show : g.text}</span>
            <span class="block text-[11px] text-fg-3 tabular">#{i + 1} · {g.points.length} cp</span>
          </li>
        {/each}
      </ol>
      {#if r.graphemes.length > strip.length}<p class="hint">Showing the first {strip.length} graphemes.</p>{/if}
    </section>
    <DataTable caption="Code points" {columns} {rows} filename="unicode-inspector.csv" maxHeight="32rem" />
    {#if r.truncated}<p class="hint">Showing the first {fmtInt(MAX_POINTS)} code points; the counts above cover all the text.</p>{/if}
  {:else}
    <div class="card p-5 text-fg-2" role="status">Type or paste some text to see its characters.</div>
  {/if}
</div>
