<script lang="ts">
  import Toggle from '../../components/Toggle.svelte';
  import TextField from '../../components/TextField.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import CodeInput from '../json-studio/CodeInput.svelte';
  import CodeOutput from '../json-studio/CodeOutput.svelte';
  import { debounced } from '../json-studio/debounce.svelte';
  import { lazy } from '../json-studio/lazy.svelte';

  let { slug }: { slug: string } = $props();
  const SAMPLE = '{\n  "id": 42,\n  "name": "Ana Putri",\n  "address": { "city": "Jakarta", "zip": "10110" },\n  "orders": [\n    { "sku": "K-7", "qty": 2, "note": "gift" },\n    { "sku": "K-8", "qty": 1, "note": null }\n  ],\n  "verified": true\n}';
  const s = toolState(slug, { text: SAMPLE, root: 'Root', exportKw: true, useType: false });

  const L = lazy(async () => ({ ...(await import('../json-studio/logic')), ...(await import('../json-schema/logic')), ...(await import('./logic')) }));
  const src = debounced(() => s.text);
  const parsed = $derived(L.m?.parseJson(src.value));
  const out = $derived(parsed?.ok ? L.m!.toTypeScript(L.m!.inferShape(parsed.value), { root: s.root, exportKw: s.exportKw, useType: s.useType }) : '');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <CodeInput label="JSON sample" bind:value={s.text} accept=".json,application/json,text/plain" rows={12} hint="Put several examples in an array to find optional fields." />
    <TextField label="Root type name" bind:value={s.root} placeholder="Root" />
    <div class="grid">
      <Toggle label="Add export" bind:checked={s.exportKw} />
      <Toggle label="Use type aliases instead of interfaces" bind:checked={s.useType} />
    </div>
  </div>
  <div class="grid gap-4 min-w-0">
    {#if !src.value.trim()}
      <div class="card p-5 text-fg-2" role="status">Paste a JSON example to generate TypeScript types.</div>
    {:else if !parsed || !L.m}
      <div class="card p-5 text-fg-2" role="status">{L.error || 'Loading…'}</div>
    {:else}
      <CodeOutput label="TypeScript" text={out} filename="types.ts" mime="text/x-typescript"
        problem={parsed.ok ? null : L.m.problemAt(src.value, parsed.error.message, parsed.error.line, parsed.error.col)} />
    {/if}
  </div>
</div>
