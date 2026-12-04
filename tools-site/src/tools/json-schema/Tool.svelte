<script lang="ts">
  import Toggle from '../../components/Toggle.svelte';
  import TextField from '../../components/TextField.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import CodeInput from '../json-studio/CodeInput.svelte';
  import CodeOutput from '../json-studio/CodeOutput.svelte';
  import { debounced } from '../json-studio/debounce.svelte';
  import { lazy } from '../json-studio/lazy.svelte';

  let { slug }: { slug: string } = $props();
  const SAMPLE = '[\n  { "id": 1, "email": "ana@example.com", "joined": "2024-05-01", "score": 9.5, "tags": ["admin"] },\n  { "id": 2, "email": "budi@example.com", "joined": "2025-01-12", "score": 7, "tags": [], "nickname": null }\n]';
  const s = toolState(slug, { text: SAMPLE, title: '', formats: true, required: true, additional: true });

  const L = lazy(async () => ({ ...(await import('../json-studio/logic')), ...(await import('./logic')) }));
  const src = debounced(() => s.text);
  const parsed = $derived(L.m?.parseJson(src.value));
  const out = $derived(parsed?.ok ? L.m!.stringify(L.m!.toSchema(L.m!.inferShape(parsed.value), { formats: s.formats, required: s.required, additional: s.additional, title: s.title }), 2) : '');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <CodeInput label="JSON sample" bind:value={s.text} accept=".json,application/json,text/plain" rows={12} hint="Arrays merge their items, so give several example objects to find optional fields." />
    <TextField label="Schema title" bind:value={s.title} placeholder="Optional" />
    <div class="grid">
      <Toggle label="Detect string formats" bind:checked={s.formats} hint="date, date-time, email, uri, uuid, ipv4" />
      <Toggle label="Required = present in every sample" bind:checked={s.required} />
      <Toggle label="Allow extra properties" bind:checked={s.additional} hint="Off adds additionalProperties: false." />
    </div>
  </div>
  <div class="grid gap-4 min-w-0">
    {#if !src.value.trim()}
      <div class="card p-5 text-fg-2" role="status">Paste one or more JSON examples to infer a schema.</div>
    {:else if !parsed || !L.m}
      <div class="card p-5 text-fg-2" role="status">{L.error || 'Loading…'}</div>
    {:else}
      <CodeOutput label="JSON Schema (draft 2020-12)" text={out} filename="schema.json" mime="application/schema+json"
        problem={parsed.ok ? null : L.m.problemAt(src.value, parsed.error.message, parsed.error.line, parsed.error.col)} />
    {/if}
  </div>
</div>
