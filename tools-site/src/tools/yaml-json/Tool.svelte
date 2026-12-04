<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { iSwap } from '../../lib/icons';
  import CodeInput from '../json-studio/CodeInput.svelte';
  import CodeOutput from '../json-studio/CodeOutput.svelte';
  import { debounced } from '../json-studio/debounce.svelte';
  import { lazy } from '../json-studio/lazy.svelte';
  import type { Out } from './logic';

  // mode: 'yaml-json' (switchable YAML ⇄ JSON) or 'format' (YAML formatter preset).
  let { slug, mode = 'yaml-json' }: { slug: string; mode?: string } = $props();
  const YAML_SAMPLE = '# Shop settings\nname: Halo Tools\nversion: 2\ntags: [private, local]\nowner:\n    city: Jakarta\n    active: true\ndefaults: &d\n  currency: IDR\nstore:\n  <<: *d\n  open: "08:00"\n';
  const s = toolState(slug, { text: YAML_SAMPLE, dir: 'to-json', indent: '2', sort: false });
  const fmt = $derived(mode === 'format');
  const fromYaml = $derived(fmt || s.dir === 'to-json');

  const L = lazy(async () => ({ ...(await import('./logic')), Y: await import('yaml') }));

  const src = debounced(() => s.text);
  const res = $derived.by((): Out | null => {
    if (!L.m || !src.value.trim()) return null;
    const { Y, formatYaml, yamlToJson, jsonToYaml } = L.m;
    const ind = Number(s.indent);
    if (fmt) return formatYaml(Y, src.value, ind, s.sort);
    return fromYaml ? yamlToJson(Y, src.value, ind) : jsonToYaml(Y, src.value, ind);
  });

  function swap() {
    if (res && 'text' in res) s.text = res.text;
    s.dir = s.dir === 'to-json' ? 'to-yaml' : 'to-json';
  }
  const outLabel = $derived(fmt ? 'Formatted YAML' : fromYaml ? 'JSON' : 'YAML');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    {#if !fmt}
      <div class="flex flex-wrap items-end gap-3">
        <Segmented label="Direction" bind:value={s.dir} options={[{ value: 'to-json', label: 'YAML → JSON' }, { value: 'to-yaml', label: 'JSON → YAML' }]} />
        <button type="button" class="btn btn-ghost btn-sm" onclick={swap} disabled={!res || !('text' in res)}>
          <span class="text-[15px] flex" aria-hidden="true">{@html iSwap}</span>Use output as input
        </button>
      </div>
    {/if}
    <CodeInput label={fromYaml ? 'YAML' : 'JSON'} bind:value={s.text} rows={14}
      accept={fromYaml ? '.yaml,.yml,application/yaml,text/yaml,text/plain' : '.json,application/json,text/plain'} />
    <Segmented label="Indent" bind:value={s.indent} options={[{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }]} />
    {#if fmt}<Toggle label="Sort keys A–Z" bind:checked={s.sort} />{/if}
  </div>
  <div class="grid gap-4 min-w-0">
    {#if !src.value.trim()}
      <div class="card p-5 text-fg-2" role="status">Paste {fromYaml ? 'YAML' : 'JSON'} or open a file.</div>
    {:else if !res}
      <div class="card p-5 text-fg-2" role="status">{L.error || 'Loading…'}</div>
    {:else if 'problem' in res}
      <CodeOutput label={fromYaml ? 'YAML' : 'JSON'} problem={res.problem} />
    {:else}
      {#if res.notes.length}
        <ul class="card p-4 grid gap-1 text-[13px] text-fg-2 list-disc pl-8" role="status">{#each res.notes as n (n)}<li>{n}</li>{/each}</ul>
      {/if}
      <CodeOutput label={outLabel} text={res.text} filename={fromYaml && !fmt ? 'data.json' : 'data.yaml'} mime={fromYaml && !fmt ? 'application/json' : 'application/yaml'} />
    {/if}
  </div>
</div>
