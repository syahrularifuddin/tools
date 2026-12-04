<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt, fmtPercent } from '../../lib/num';
  import CodeInput from '../json-studio/CodeInput.svelte';
  import CodeOutput from '../json-studio/CodeOutput.svelte';
  import { debounced } from '../json-studio/debounce.svelte';
  import { lazy } from '../json-studio/lazy.svelte';

  // mode 'minify' = HTML Minifier preset.
  let { slug, mode = 'format' }: { slug: string; mode?: string } = $props();
  const SAMPLE = '<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Toko Kopi</title><style>.menu{margin:0;padding:0}</style></head><body><!-- header --><header><h1>Toko Kopi</h1><nav><a href="#menu">Menu</a> | <a href="#kontak">Kontak</a></nav></header><main><p>Kopi <strong>segar</strong> setiap hari.</p><ul class="menu"><li>Kopi susu</li><li>Teh tarik</li></ul><pre>Buka   07.00\nTutup  21.00</pre></main></body></html>';
  const s = toolState(slug, { text: SAMPLE, indent: '2', comments: mode !== 'minify' });
  const minify = $derived(mode === 'minify');

  const L = lazy(() => import('./logic'));
  const src = debounced(() => s.text);
  const r = $derived(L.m?.parseHtml(src.value));
  const out = $derived(r && 'nodes' in r ? (minify ? L.m!.minifyHtml(r.nodes, { comments: s.comments }) : L.m!.formatHtml(r.nodes, { indent: s.indent === 'tab' ? '\t' : ' '.repeat(Number(s.indent)), comments: s.comments })) : '');
  const saved = $derived(src.value.length ? Math.max(0, 1 - out.length / src.value.length) : 0);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <CodeInput label="HTML" bind:value={s.text} accept=".html,.htm,.xhtml,.svg,text/html,text/plain" rows={14} />
    {#if !minify}
      <Segmented label="Indent" bind:value={s.indent} options={[{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: 'tab', label: 'Tab' }]} />
    {/if}
    <Toggle label="Keep comments" bind:checked={s.comments} hint={minify ? 'Conditional comments (<!--[if …]>) are always kept.' : ''} />
  </div>
  <div class="grid gap-4 min-w-0">
    {#if !src.value.trim()}
      <div class="card p-5 text-fg-2" role="status">Paste HTML or open an .html file.</div>
    {:else if !r}
      <div class="card p-5 text-fg-2" role="status">{L.error || 'Loading…'}</div>
    {:else if 'problem' in r}
      <CodeOutput label="HTML" problem={r.problem} />
    {:else}
      {#if r.warnings.length}
        <ul class="card p-4 grid gap-1 text-[13px] text-fg-2 list-disc pl-8" role="status">{#each r.warnings as w (w)}<li>{w}</li>{/each}</ul>
      {/if}
      <CodeOutput label={minify ? 'Minified HTML' : 'Formatted HTML'} text={out} filename={minify ? 'page.min.html' : 'page.html'} mime="text/html" />
      {#if minify}<p class="text-[13px] text-fg-3" role="status">{fmtInt(src.value.length)} → {fmtInt(out.length)} characters ({fmtPercent(saved)} smaller)</p>{/if}
    {/if}
  </div>
</div>
