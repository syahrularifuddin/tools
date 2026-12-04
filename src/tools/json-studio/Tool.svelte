<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { toCsv } from '../../lib/download';
  import { fmtInt } from '../../lib/num';
  import CodeInput from './CodeInput.svelte';
  import CodeOutput from './CodeOutput.svelte';
  import { debounced } from './debounce.svelte';
  import { lazy } from './lazy.svelte';

  // Presets open on a view (format, minify, tree…) and may switch key sorting on.
  let { slug, view = 'format', sort = false }: { slug: string; view?: string; sort?: boolean } = $props();

  const SAMPLE = '{"name":"Halo Tools","version":2,"private":true,"tags":["json","yaml","local"],"owner":{"city":"Jakarta","since":2024},"orderId":12345678901234567890,"price":9.5,"note":null,"greeting":"Selamat pagi ☀"}';
  const s = toolState(slug, { text: SAMPLE, view, indent: '2', sort });

  const L = lazy(async () => ({ ...(await import('./logic')), flatten: (await import('../json-flatten/logic')).flatten }));
  const src = debounced(() => s.text);
  const parsed = $derived(L.m?.parseJson(src.value));
  const value = $derived(parsed?.ok ? (s.sort ? L.m!.sortKeysDeep(parsed.value) : parsed.value) : null);
  const ind = $derived(s.indent === 'tab' ? '\t' : Number(s.indent));
  const st = $derived(parsed?.ok ? L.m!.stats(parsed.value) : null);

  type YamlLib = typeof import('yaml');
  let YAML = $state<YamlLib | null>(null);
  let loadError = $state('');
  $effect(() => {
    if (s.view === 'yaml' && !YAML) import('yaml').then((m) => (YAML = m)).catch(() => (loadError = 'The YAML library failed to load. Reload the page.'));
  });
  // The tree view loads on first use. (Not {#await}: it adds runtime to the shared core chunk on every page.)
  let TreeNode = $state.raw<typeof import('./TreeNode.svelte').default | null>(null);
  $effect(() => {
    if (s.view === 'tree' && !TreeNode) import('./TreeNode.svelte').then((m) => (TreeNode = m.default), () => {});
  });

  const out = $derived.by(() => {
    if (!parsed?.ok || !L.m) return '';
    const { stringify, forYaml, toTable, flatten } = L.m;
    const v = value!;
    switch (s.view) {
      case 'format': return stringify(v, ind);
      case 'minify': return stringify(v, '');
      case 'yaml': return YAML ? YAML.stringify(forYaml(v), { indent: ind === '\t' ? 2 : ind, lineWidth: 0 }) : '';
      case 'csv': {
        const t = toTable(v, (x) => flatten(x, 'dot'));
        return 'error' in t ? t.error : toCsv([t.columns, ...t.rows]);
      }
      default: return '';
    }
  });

  const views = [
    { value: 'format', label: 'Formatted' }, { value: 'minify', label: 'Minified' }, { value: 'tree', label: 'Tree' },
    { value: 'yaml', label: 'YAML' }, { value: 'csv', label: 'CSV' },
  ];
  const files: Record<string, [string, string, string]> = {
    format: ['Formatted JSON', 'formatted.json', 'application/json'], minify: ['Minified JSON', 'minified.json', 'application/json'],
    yaml: ['YAML', 'data.yaml', 'application/yaml'], csv: ['CSV (nested keys as dot paths)', 'data.csv', 'text/csv'],
  };
  const plural = (n: number, w: string) => `${fmtInt(n)} ${w}${n === 1 ? '' : 's'}`;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <CodeInput label="JSON" bind:value={s.text} accept=".json,application/json,text/plain" placeholder={'{"paste": "JSON here"}'} />
    <Segmented label="Indent" bind:value={s.indent} options={[{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: 'tab', label: 'Tab' }]} />
    <Toggle label="Sort keys A–Z" bind:checked={s.sort} hint="Recursively, in every object." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !src.value.trim()}
      <div class="card p-5 text-fg-2" role="status">Paste JSON or open a .json file to check and format it.</div>
    {:else if !parsed || !L.m}
      <div class="card p-5 text-fg-2" role="status">{L.error || 'Loading…'}</div>
    {:else if !parsed.ok}
      <CodeOutput label="JSON" problem={L.m.problemAt(src.value, parsed.error.message, parsed.error.line, parsed.error.col)} />
    {:else}
      <ResultCard label="Validation" value="Valid JSON" copy={null} tone="primary"
        sub="{Array.isArray(parsed.value) ? 'Array' : parsed.value instanceof Map ? 'Object' : 'Single value'} · depth {st!.depth} · {plural(st!.keys, 'key')} · {plural(st!.objects, 'object')} · {plural(st!.arrays, 'array')} · {plural(st!.strings, 'string')} · {plural(st!.numbers, 'number')} · {plural(st!.booleans, 'boolean')} · {plural(st!.nulls, 'null')}" />
      {#if parsed.warnings.length || st!.bigNumbers}
        <div class="card p-4" role="status"><ul class="grid gap-1 text-[13px] text-fg-2 list-disc pl-4">
          {#each parsed.warnings as w (w)}<li>{w}</li>{/each}
          {#if st!.bigNumbers}<li>{plural(st!.bigNumbers, 'number')} too long for JavaScript's 64-bit floats {st!.bigNumbers === 1 ? 'is' : 'are'} kept exactly as written.</li>{/if}
        </ul></div>
      {/if}

      <Segmented label="Output" bind:value={s.view} options={views} />
      <div class="min-w-0">
        {#if s.view === 'tree'}
          <div class="card p-4 overflow-x-auto">
            {#if TreeNode}
              <ul class="font-mono text-[13px] leading-relaxed"><TreeNode name="$" value={value!} /></ul>
            {:else}
              <p class="text-fg-2" role="status">Loading…</p>
            {/if}
          </div>
        {:else if s.view === 'yaml' && loadError}
          <div class="card p-5 text-fg-2" role="status">{loadError}</div>
        {:else}
          {@const f = files[s.view] ?? files.format}
          <CodeOutput label={f[0]} text={out} filename={f[1]} mime={f[2]} busy={s.view === 'yaml' && !YAML} />
        {/if}
      </div>
    {/if}
  </div>
</div>
