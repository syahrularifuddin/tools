<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { slugLines } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { text: 'Crème Brûlée: 7 Easy Steps & Tips', sep: '-', max: '', lower: true, ascii: true, and: true });
  const maxN = $derived(parseNum(s.max));
  const max = $derived(s.max.trim() === '' || !Number.isInteger(maxN) || maxN < 0 ? 0 : maxN);
  const out = $derived(slugLines(s.text, { sep: s.sep, lower: s.lower, ascii: s.ascii, and: s.and, max }));
  const first = $derived(out[0]?.slug ?? '');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Title or text" bind:value={s.text} rows={4} hint="One slug per line." />
    <Segmented label="Separator" bind:value={s.sep} options={[{ value: '-', label: 'Hyphen -' }, { value: '_', label: 'Underscore _' }, { value: '.', label: 'Dot .' }]} />
    <NumberInput label="Maximum length" bind:value={s.max} integer min={0} allowEmpty placeholder="No limit" suffix="chars" hint="Cuts at a word boundary." />
    <div class="grid">
      <Toggle label="Lowercase" bind:checked={s.lower} />
      <Toggle label="Transliterate to ASCII" bind:checked={s.ascii} hint="é → e, ß → ss; other scripts are dropped" />
      <Toggle label="Write & as “and”" bind:checked={s.and} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !out.length}
      <div class="card p-5 text-fg-2" role="status">Type a title to make a slug.</div>
    {:else}
      <ResultCard label="Slug" tone="primary" size="md" value={first || '—'} copy={first || null}
        sub={first ? `${fmt(first.length)} characters` : 'Nothing left after removing symbols. Try turning off transliteration.'} />
      {#if out.length > 1}
        <section class="card" aria-labelledby="slugs-h">
          <div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
            <h2 id="slugs-h" class="text-sm font-semibold">{fmt(out.length)} slugs</h2>
            <CopyButton text={out.map((o) => o.slug).join('\n')} small label="Copy all" />
          </div>
          <ul class="divide-y divide-line">
            {#each out as o, i (i)}
              <li class="flex items-center gap-3 px-4 py-2">
                <div class="flex-1 min-w-0">
                  <p class="font-mono text-sm [overflow-wrap:anywhere]">{o.slug || '—'}</p>
                  <p class="text-[13px] text-fg-3 truncate">{o.line}</p>
                </div>
                <CopyButton text={o.slug} iconOnly label="Copy slug {i + 1}" />
              </li>
            {/each}
          </ul>
        </section>
      {/if}
    {/if}
  </div>
</div>
