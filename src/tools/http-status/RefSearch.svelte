<script lang="ts">
  // Searchable reference list shared by the B6 reference tools. The data module is loaded with
  // import() after hydration so it never weighs on the page's first JS.
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { searchRef, type RefItem } from './ref';

  type Head = { label: string; value: string; sub?: string } | null;
  let { slug, load, groups, searchLabel = 'Search', placeholder = '', headline, unit = 'entries', query = (q: string) => q }: {
    slug: string;
    load: () => Promise<RefItem[]>;
    groups: { value: string; label: string }[];
    searchLabel?: string;
    placeholder?: string;
    headline?: (q: string, items: RefItem[]) => Head;
    unit?: string;
    /** Turns what was typed into the search text (e.g. a pasted header line into its name). */
    query?: (q: string) => string;
  } = $props();

  const s = toolState(slug, { q: '', g: '' });
  let items = $state<RefItem[]>([]);
  let failed = $state(false);
  onMount(() => { load().then((d) => (items = d)).catch(() => (failed = true)); });

  const LIMIT = 150;
  const hits = $derived(searchRef(items, query(s.q), s.g));
  const head = $derived(items.length && headline ? headline(s.q, items) : null);
</script>

<div class="grid gap-4">
  <div class="card p-5 grid gap-4">
    <TextField label={searchLabel} bind:value={s.q} {placeholder} />
    <div role="group" aria-label="Filter" class="flex gap-2 flex-wrap">
      <button type="button" class="chip" aria-pressed={s.g === ''} onclick={() => (s.g = '')}>All</button>
      {#each groups as g (g.value)}
        <button type="button" class="chip" aria-pressed={s.g === g.value} onclick={() => (s.g = g.value)}>{g.label}</button>
      {/each}
    </div>
  </div>

  {#if head}
    <ResultCard tone="primary" label={head.label} value={head.value} sub={head.sub ?? ''} />
  {/if}

  <p class="text-[13px] text-fg-2" aria-live="polite">
    {#if failed}Could not load the reference data. Reload the page to try again.
    {:else if !items.length}Loading…
    {:else}{hits.length} of {items.length} {unit}{hits.length > LIMIT ? `, showing the first ${LIMIT}` : ''}{/if}
  </p>

  {#if items.length && !hits.length}
    <div class="card p-5 text-fg-2" role="status">Nothing matches “{s.q}”. Try fewer or different words{s.g ? ', or choose All' : ''}.</div>
  {/if}

  <ul class="grid gap-3">
    {#each hits.slice(0, LIMIT) as it (it.id)}
      <li class="card p-4 grid gap-1.5 min-w-0">
        <div class="flex items-baseline gap-2 flex-wrap">
          <h2 class="font-semibold [overflow-wrap:anywhere]">{it.title}</h2>
          {#if it.tag}<span class="text-[12px] font-medium text-fg-3">{it.tag}</span>{/if}
        </div>
        {#if it.summary}<p class="text-sm text-fg-2">{it.summary}</p>{/if}
        {#if it.detail}<p class="text-[13px] text-fg-3">{it.detail}</p>{/if}
        {#if it.code}
          <div class="flex items-start gap-2 rounded-md bg-subtle border border-line px-3 py-1.5 min-w-0">
            <code class="flex-1 min-w-0 font-mono text-[13px] whitespace-pre-wrap [overflow-wrap:anywhere] py-1">{it.code}</code>
            <CopyButton text={it.code} iconOnly label="Copy {it.title}" />
          </div>
        {/if}
      </li>
    {/each}
  </ul>
</div>
