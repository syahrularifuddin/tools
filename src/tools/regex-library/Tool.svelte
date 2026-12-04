<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { patterns } from './patterns';
  import { matches, search, testerHash } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { q: '', cat: '', value: '' });

  const cats = [...new Set(patterns.map((p) => p.cat))];
  const list = $derived(search(patterns, s.q, s.cat));
  const hits = $derived(s.value ? list.filter((p) => matches(p, s.value)).length : 0);
  // The page is prerendered with the first cards only (keeps the HTML small); the rest render once hydrated.
  let all = $state(false);
  onMount(() => { all = true; });
  const shown = $derived(all ? list : list.slice(0, 8));
  const show = (xs: string[]) => xs.map((x) => (x === '' ? '(empty)' : JSON.stringify(x).slice(1, -1))).join('  ·  ');
</script>

<div class="grid gap-6">
  <div class="card p-5 grid gap-4 sm:grid-cols-3">
    <TextField label="Search" bind:value={s.q} type="search" placeholder="email, date, ipv4…" />
    <Select label="Category" bind:value={s.cat} options={[{ value: '', label: 'All categories' }, ...cats.map((c) => ({ value: c, label: c }))]} />
    <TextField label="Test a value" bind:value={s.value} placeholder="Paste text to check" mono />
  </div>

  <p class="text-sm text-fg-2" role="status" aria-live="polite">
    {list.length} pattern{list.length === 1 ? '' : 's'}{s.value ? ` · your value matches ${hits}` : ''}
  </p>

  {#if list.length}
    <ul class="grid gap-4 lg:grid-cols-2">
      {#each shown as p (p.id)}
        {@const hit = s.value ? matches(p, s.value) : null}
        <li class="card p-4 grid gap-2.5 content-start min-w-0">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="font-semibold">{p.name}</h2>
              <p class="text-xs text-fg-3">{p.cat}{p.find ? ' · finds inside text' : ' · checks a whole value'}</p>
            </div>
            {#if hit !== null}
              <span class="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium {hit ? 'bg-success-soft text-success' : 'bg-subtle text-fg-2'}">{hit ? 'Matches' : 'No match'}</span>
            {/if}
          </div>
          <p class="text-[13px] text-fg-2">{p.desc}</p>
          <div class="flex items-start gap-2 rounded-md bg-subtle p-2 min-w-0">
            <code class="font-mono text-[13px] break-all flex-1 min-w-0">/{p.pattern}/{p.flags}</code>
            <CopyButton text={p.pattern} iconOnly label="Copy {p.name} pattern" />
          </div>
          <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px]">
            <dt class="text-fg-3">Matches</dt><dd class="font-mono break-all min-w-0">{show(p.ok)}</dd>
            <dt class="text-fg-3">Rejects</dt><dd class="font-mono break-all min-w-0">{show(p.bad)}</dd>
          </dl>
          <a class="btn btn-ghost btn-sm justify-self-start" href="/regex-tester/#{testerHash(p)}">Open in tester<span class="sr-only">: {p.name}</span></a>
        </li>
      {/each}
    </ul>
  {:else}
    <div class="card p-5 text-fg-2" role="status">No pattern matches "{s.q}". Try a shorter word or another category.</div>
  {/if}
</div>
