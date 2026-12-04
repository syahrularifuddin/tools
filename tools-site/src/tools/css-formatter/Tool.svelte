<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt, fmtPercent } from '../../lib/num';
  import CodeInput from '../json-studio/CodeInput.svelte';
  import CodeOutput from '../json-studio/CodeOutput.svelte';
  import { debounced } from '../json-studio/debounce.svelte';
  import { lazy } from '../json-studio/lazy.svelte';

  // mode 'minify' = CSS Minifier preset.
  let { slug, mode = 'format' }: { slug: string; mode?: string } = $props();
  const SAMPLE = '/* Card */\n.card{color:#333;padding:12px 16px;border:1px solid rgba(0,0,0,.1)}\n.card:hover,.card:focus-within{color:#000}\n@media (max-width:600px){.card{padding:8px;font-family:"Open Sans",Arial,sans-serif}}';
  const s = toolState(slug, { text: SAMPLE, indent: '2' });
  const minify = $derived(mode === 'minify');

  const L = lazy(() => import('./logic'));
  const src = debounced(() => s.text);
  const r = $derived(L.m?.parseCss(src.value));
  const out = $derived(r && 'nodes' in r ? (minify ? L.m!.minifyCss(r.nodes) : L.m!.formatCss(r.nodes, s.indent === 'tab' ? '\t' : ' '.repeat(Number(s.indent)))) : '');
  const saved = $derived(src.value.length ? 1 - out.length / src.value.length : 0);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <CodeInput label="CSS" bind:value={s.text} accept=".css,text/css,text/plain" rows={14} />
    {#if !minify}
      <Segmented label="Indent" bind:value={s.indent} options={[{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: 'tab', label: 'Tab' }]} />
    {/if}
  </div>
  <div class="grid gap-4 min-w-0">
    {#if !src.value.trim()}
      <div class="card p-5 text-fg-2" role="status">Paste CSS or open a .css file.</div>
    {:else if !r}
      <div class="card p-5 text-fg-2" role="status">{L.error || 'Loading…'}</div>
    {:else if 'problem' in r}
      <CodeOutput label="CSS" problem={r.problem} />
    {:else}
      <CodeOutput label={minify ? 'Minified CSS' : 'Formatted CSS'} text={out} filename={minify ? 'styles.min.css' : 'styles.css'} mime="text/css" />
      {#if minify}<p class="text-[13px] text-fg-3" role="status">{fmtInt(src.value.length)} → {fmtInt(out.length)} characters ({fmtPercent(Math.max(0, saved))} smaller)</p>{/if}
    {/if}
  </div>
</div>
