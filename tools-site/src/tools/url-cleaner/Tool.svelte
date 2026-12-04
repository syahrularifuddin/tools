<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { cleanText, parseList, TRACKING_PARAMS, UTM_PARAMS } from './logic';

  // `list="utm"` = the UTM cleaner preset: only utm_* parameters by default.
  let { slug, list = '' }: { slug: string; list?: string } = $props();
  const utmOnly = list === 'utm';

  const s = toolState(slug, {
    text: utmOnly
      ? 'Shared link: https://example.com/blog/spring-sale?ref=home&utm_source=newsletter&utm_medium=email&utm_campaign=spring'
      : 'Read this: https://example.com/blog/post?id=42&utm_source=newsletter&utm_medium=email&fbclid=IwAR0abc\nhttps://example.org/shop?gclid=Cj0KCQ&color=blue#reviews',
    params: (utmOnly ? UTM_PARAMS : TRACKING_PARAMS).join('\n'),
    hash: false,
  });

  const patterns = $derived(parseList(s.params));
  const r = $derived(cleanText(s.text, patterns, s.hash));
  const kinds = $derived([...new Set(r.removed.map((k) => k.toLowerCase()))]);
  const summary = $derived(
    !s.text.trim() ? 'Paste text or links to clean.'
      : !r.urls ? 'No links found.'
      : `${r.removed.length} ${r.removed.length === 1 ? 'parameter' : 'parameters'} removed from ${r.changed} of ${r.urls} ${r.urls === 1 ? 'link' : 'links'}`,
  );
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Text or URLs" bind:value={s.text} rows={6} mono hint="Paste one link, many links, or a whole message. Only the links change." />
    <Toggle label="Also remove #fragments" bind:checked={s.hash} />
    <details class="group">
      <summary class="flex items-center min-h-11 text-sm font-medium cursor-pointer">Parameters to remove ({patterns.length})</summary>
      <TextField label="Parameter names" bind:value={s.params} rows={6} mono hint="One per line. * matches anything, so utm_* removes utm_source, utm_medium and the rest. Case is ignored." />
    </details>
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="rounded-lg border p-4 sm:p-5 bg-tint border-primary/20 grid gap-2 min-w-0">
      <div class="flex items-center justify-between gap-3">
        <h2 class="text-[13px] font-medium text-fg-2">Cleaned text</h2>
        <CopyButton text={r.text} iconOnly label="Copy cleaned text" />
      </div>
      <pre class="font-mono text-sm whitespace-pre-wrap [overflow-wrap:anywhere] min-h-6">{r.text}</pre>
      <p class="text-[13px] text-fg-2" aria-live="polite">{summary}</p>
    </div>
    {#if kinds.length}
      <div class="card p-4 grid gap-2">
        <h2 class="text-sm font-semibold">Removed</h2>
        <ul class="flex flex-wrap gap-1.5">
          {#each kinds as k (k)}<li class="rounded-full bg-subtle border border-line px-2.5 py-0.5 font-mono text-[13px]">{k}</li>{/each}
        </ul>
      </div>
    {/if}
  </div>
</div>
