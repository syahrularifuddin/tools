<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { label, parseUA } from './logic';

  let { slug }: { slug: string } = $props();
  let mine = $state('');
  const useMine = () => { if (mine) s.ua = mine; };
  const s = toolState(slug, { ua: '' }, useMine);

  type Hints = { brands?: { brand: string; version: string }[]; mobile?: boolean; platform?: string };
  let hints = $state<Hints | null>(null);
  onMount(() => {
    mine = navigator.userAgent;
    if (!s.ua) s.ua = mine;
    hints = (navigator as Navigator & { userAgentData?: Hints }).userAgentData ?? null;
  });

  const r = $derived(parseUA(s.ua));
  const isMine = $derived(!!mine && s.ua.trim() === mine);
  const brands = $derived((hints?.brands ?? []).filter((b) => !/not.?a.?brand/i.test(b.brand)).map((b) => `${b.brand} ${b.version}`).join(', '));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-3">
    <TextField label="User agent" rows={5} mono bind:value={s.ua} placeholder="Mozilla/5.0 (…)" />
    <div class="flex flex-wrap items-center gap-2">
      <button type="button" class="btn btn-secondary btn-sm" onclick={useMine} disabled={!mine || isMine}>Use this browser's</button>
      {#if isMine}<span class="text-[13px] text-fg-3">Showing this browser. Paste another to parse it.</span>{/if}
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !s.ua.trim()}
      <div class="card p-5 text-fg-2" role="status">Paste a user agent string to parse it.</div>
    {:else}
      <ResultCard tone="primary" label={r.bot ? 'Bot or tool' : 'Browser'} value={r.bot || label(r.browser)}
        sub={r.browser.version ? `Full version ${r.browser.version}` : ''} copy={null} />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Operating system" value={r.os.name ? `${r.os.name}${r.os.version ? ` ${r.os.version}` : ''}` : 'Unknown'} copy={null} />
        <ResultCard size="sm" label="Device type" value={r.device} sub={r.model} copy={null} />
        <ResultCard size="sm" label="Rendering engine" value={label(r.engine, true)} copy={null} />
        <ResultCard size="sm" label="Browser" value={label(r.browser, true)} copy={null} />
      </div>
      {#if r.notes.length}
        <ul class="card p-4 grid gap-1.5 text-sm text-fg-2 list-disc pl-8" aria-label="Notes">
          {#each r.notes as n (n)}<li>{n}</li>{/each}
        </ul>
      {/if}
      {#if isMine && hints && brands}
        <div class="card p-4 text-sm grid gap-1">
          <p class="font-semibold">Client hints from this browser</p>
          <p class="text-fg-2">Brands: {brands}</p>
          <p class="text-fg-2">Platform: {hints.platform || 'not given'} · Mobile: {hints.mobile ? 'yes' : 'no'}</p>
        </div>
      {/if}
    {/if}
  </div>
</div>
