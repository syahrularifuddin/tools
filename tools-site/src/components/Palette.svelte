<script lang="ts">
  import { index } from '../lib/search-index';
  import { search } from '../lib/fuzzy';
  import { getList } from '../lib/storage';
  import { go } from '../lib/nav';
  import { tick } from 'svelte';

  let { api }: { api: { show: (q?: string) => void } } = $props();

  let dialog: HTMLDialogElement;
  let input: HTMLInputElement;
  let q = $state('');
  let active = $state(0);
  let recent = $state<string[]>([]);

  const bySlug = new Map(index.map((e) => [e.slug, e]));
  const results = $derived.by(() => {
    if (q.trim()) return search(q, index, 40);
    const rec = recent.map((s) => bySlug.get(s)).filter((e) => e !== undefined);
    return [...rec, ...index.filter((e) => !recent.includes(e.slug))].slice(0, 40);
  });
  $effect(() => { void q; active = 0; });

  api.show = async (initial = '') => {
    q = initial;
    recent = getList('recent').slice(0, 5);
    dialog.showModal();
    await tick();
    input.focus();
    input.select();
  };

  function onKey(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(active + 1, results.length - 1); scroll(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(active - 1, 0); scroll(); }
    else if (e.key === 'Home' && e.ctrlKey) { active = 0; scroll(); }
    else if (e.key === 'Enter' && results[active]) { e.preventDefault(); go(`/${results[active].slug}/`); }
  }
  async function scroll() {
    await tick();
    document.getElementById(`pal-${active}`)?.scrollIntoView({ block: 'nearest' });
  }
</script>

<dialog bind:this={dialog} aria-label="Search tools"
  class="palette m-auto mt-[12vh] w-[min(640px,calc(100vw-2rem))] max-h-[70vh] p-0 rounded-xl bg-surface text-fg shadow-pop border border-line backdrop:bg-black/40"
  onclick={(e) => { if (e.target === dialog) dialog.close(); }}>
  <div class="flex flex-col max-h-[70vh]">
    <div class="flex items-center gap-3 px-4 border-b border-line">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" class="text-fg-3 shrink-0"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
      <input bind:this={input} bind:value={q} onkeydown={onKey} type="text" placeholder="Search {index.length} tools…"
        class="flex-1 h-14 bg-transparent outline-none text-base" role="combobox" aria-expanded="true"
        aria-controls="pal-list" aria-activedescendant={results.length ? `pal-${active}` : undefined}
        aria-autocomplete="list" aria-label="Search tools" autocomplete="off" spellcheck="false" />
      <kbd class="kbd">Esc</kbd>
    </div>
    <ul id="pal-list" role="listbox" aria-label="Tools" class="overflow-y-auto p-2">
      {#if !q.trim() && recent.length}<li role="presentation" class="eyebrow px-3 pt-2 pb-1">Recent, then all tools</li>{/if}
      {#each results as r, i (r.slug)}
        <li role="none">
          <a id="pal-{i}" role="option" aria-selected={i === active} href="/{r.slug}/" class="flex flex-col gap-0.5 px-3 py-2.5 rounded-md {i === active ? 'bg-primary-soft' : 'hover:bg-subtle'}"
            onmousemove={() => (active = i)} tabindex="-1">
            <span class="flex items-baseline gap-2"><span class="font-medium {i === active ? 'text-primary' : ''}">{r.name}</span><span class="text-xs text-fg-3">{r.category}</span></span>
            <span class="text-[13px] text-fg-2 line-clamp-1">{r.description}</span>
          </a>
        </li>
      {:else}
        <li class="px-3 py-8 text-center text-fg-2">No tool matches “{q}”.</li>
      {/each}
    </ul>
    <div class="hidden sm:flex gap-4 px-4 py-2.5 border-t border-line text-xs text-fg-3">
      <span><kbd class="kbd">↑</kbd> <kbd class="kbd">↓</kbd> move</span><span><kbd class="kbd">Enter</kbd> open</span><span><kbd class="kbd">Esc</kbd> close</span>
    </div>
  </div>
</dialog>
