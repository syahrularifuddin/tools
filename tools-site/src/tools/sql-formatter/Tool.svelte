<script lang="ts">
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt } from '../../lib/num';
  import CodeInput from '../json-studio/CodeInput.svelte';
  import CodeOutput from '../json-studio/CodeOutput.svelte';
  import { debounced } from '../json-studio/debounce.svelte';
  import type { Problem } from '../json-studio/logic';
  import { lazy } from '../json-studio/lazy.svelte';
  import { dialects } from './dialects';

  // mode 'minify' = SQL Minifier preset (no library needed).
  let { slug, mode = 'format' }: { slug: string; mode?: string } = $props();
  const SAMPLE = "-- Active customers by city\nselect c.id, c.name, count(o.id) as orders, sum(o.total) as revenue from customers c left join orders o on o.customer_id = c.id where c.active = 1 and c.city in ('Jakarta', 'Bandung') group by c.id, c.name having count(o.id) > 2 order by revenue desc limit 20;";
  const s = toolState(slug, { text: SAMPLE, language: 'sql', keywordCase: 'upper', indent: '2', comments: false });
  const minify = $derived(mode === 'minify');

  // The minifier needs only our own code; the formatter also loads the sql-formatter library.
  const L = lazy(async () => ({ ...(await import('./logic')), lib: mode === 'minify' ? null : await import('sql-formatter') }));

  const src = debounced(() => s.text);
  const res = $derived.by((): { text: string } | { problem: Problem } | null => {
    if (!src.value.trim()) return null;
    if (!L.m) return null;
    if (minify || !L.m.lib) return L.m.minifySql(src.value, s.comments);
    return L.m.formatSql(L.m.lib, src.value, { language: s.language, keywordCase: s.keywordCase, indent: s.indent });
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <CodeInput label="SQL" bind:value={s.text} accept=".sql,application/sql,text/plain" rows={12} />
    {#if minify}
      <Toggle label="Keep comments" bind:checked={s.comments} hint="Line comments become /* … */ so they stay safe on one line." />
    {:else}
      <Select label="Dialect" bind:value={s.language} options={dialects} />
      <Segmented label="Keywords" bind:value={s.keywordCase} options={[{ value: 'upper', label: 'UPPER' }, { value: 'lower', label: 'lower' }, { value: 'preserve', label: 'As typed' }]} />
      <Segmented label="Indent" bind:value={s.indent} options={[{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: 'tab', label: 'Tab' }]} />
    {/if}
  </div>
  <div class="grid gap-4 min-w-0">
    {#if !src.value.trim()}
      <div class="card p-5 text-fg-2" role="status">Paste SQL or open a .sql file.</div>
    {:else if !res}
      <div class="card p-5 text-fg-2" role="status">{L.error || 'Loading…'}</div>
    {:else if 'problem' in res}
      <CodeOutput label="SQL" problem={res.problem} />
    {:else}
      <CodeOutput label={minify ? 'Minified SQL' : 'Formatted SQL'} text={res.text} filename={minify ? 'minified.sql' : 'formatted.sql'} mime="application/sql" />
      {#if minify}<p class="text-[13px] text-fg-3">{fmtInt(src.value.length)} → {fmtInt(res.text.length)} characters</p>{/if}
    {/if}
  </div>
</div>
