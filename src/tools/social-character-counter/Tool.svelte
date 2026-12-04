<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt } from '../../lib/num';
  import { PLATFORMS, countFor, stats } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    text: 'Our new pocket guide to private, offline tools is out today 🎉\n\nEverything runs in your browser. Read it here: https://example.com/guide #privacy #tools',
  });

  const st = $derived(stats(s.text));
  const rows = $derived(PLATFORMS.map((p) => {
    const n = countFor(p, s.text);
    const left = p.limit - n;
    return { ...p, n, left, pct: Math.min(100, (n / p.limit) * 100) };
  }));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Post text" bind:value={s.text} rows={8} />
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
      <ResultCard size="sm" label="Characters" value={fmtInt(st.characters)} copy={null} />
      <ResultCard size="sm" label="Words" value={fmtInt(st.words)} copy={null} />
      <ResultCard size="sm" label="Lines" value={fmtInt(st.lines)} copy={null} />
      <ResultCard size="sm" label="Hashtags" value={fmtInt(st.hashtags)} copy={null} />
      <ResultCard size="sm" label="Mentions" value={fmtInt(st.mentions)} copy={null} />
      <ResultCard size="sm" label="Links" value={fmtInt(st.links)} copy={null} />
    </div>
  </div>

  <div class="card overflow-hidden min-w-0">
    <h2 class="px-4 py-3 border-b border-line text-sm font-semibold">Length by platform</h2>
    <ul class="divide-y divide-line">
      {#each rows as r (r.id)}
        <li class="px-4 py-3 grid gap-1.5">
          <div class="flex items-baseline justify-between gap-3">
            <span class="text-sm font-medium">{r.name}</span>
            <span class="text-sm tabular whitespace-nowrap"><strong>{fmtInt(r.n)} / {fmtInt(r.limit)}</strong></span>
          </div>
          <div class="h-1.5 rounded-full bg-subtle overflow-hidden" aria-hidden="true">
            <div class="h-full rounded-full {r.left < 0 ? 'bg-danger' : r.pct > 90 ? 'bg-warn' : 'bg-primary'}" style:width="{r.pct}%"></div>
          </div>
          <p class="text-[13px] {r.left < 0 ? 'text-danger font-medium' : 'text-fg-2'}">
            {r.left < 0 ? `${fmtInt(-r.left)} over the limit` : `${fmtInt(r.left)} left`}{#if r.id === 'instagram' && st.hashtags > 30}<span class="text-danger">{` · ${st.hashtags} hashtags (max 30)`}</span>{/if}{#if r.note}<span class="text-fg-3">{` · ${r.note}`}</span>{/if}
          </p>
        </li>
      {/each}
    </ul>
  </div>
</div>
