<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt } from '../../lib/num';
  import CodeInput from '../json-studio/CodeInput.svelte';
  import CodeOutput from '../json-studio/CodeOutput.svelte';
  import { debounced } from '../json-studio/debounce.svelte';
  import { lazy } from '../json-studio/lazy.svelte';

  // mode 'validate' = XML Validator preset (status and stats first).
  let { slug, mode = 'format' }: { slug: string; mode?: string } = $props();
  const SAMPLE = '<?xml version="1.0" encoding="UTF-8"?><catalog><!-- two books --><book id="1" lang="id"><title>Local First</title><price currency="IDR">95000</price></book><book id="2"><title>Offline &amp; Private</title><price currency="IDR">120000</price><note>Ships <b>today</b></note></book></catalog>';
  const s = toolState(slug, { text: SAMPLE, action: 'pretty', indent: '2', comments: true });

  const L = lazy(async () => ({ ...(await import('./logic')), problemAt: (await import('../json-studio/logic')).problemAt }));
  const src = debounced(() => s.text);
  const r = $derived(L.m?.parseXml(src.value));
  const ind = $derived(s.indent === 'tab' ? '\t' : ' '.repeat(Number(s.indent)));
  const out = $derived(r?.ok ? (s.action === 'minify' ? L.m!.minifyXml(r.nodes, { comments: s.comments }) : L.m!.prettyXml(r.nodes, { indent: ind, comments: s.comments })) : '');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <CodeInput label="XML" bind:value={s.text} accept=".xml,.svg,.xsd,.xsl,.rss,.atom,.plist,application/xml,text/xml,text/plain" rows={14} />
    <Segmented label="Output" bind:value={s.action} options={[{ value: 'pretty', label: 'Pretty' }, { value: 'minify', label: 'Minify' }]} />
    {#if s.action === 'pretty'}
      <Segmented label="Indent" bind:value={s.indent} options={[{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: 'tab', label: 'Tab' }]} />
    {/if}
    <Toggle label="Keep comments" bind:checked={s.comments} />
  </div>
  <div class="grid gap-4 min-w-0">
    {#if !src.value.trim()}
      <div class="card p-5 text-fg-2" role="status">Paste XML or open a file to check and format it.</div>
    {:else if !r || !L.m}
      <div class="card p-5 text-fg-2" role="status">{L.error || 'Loading…'}</div>
    {:else if !r.ok}
      <CodeOutput label="XML" problem={L.m.problemAt(src.value, r.message, r.line, r.col)} />
    {:else}
      <ResultCard tone="primary" label="Well-formedness" value="Well-formed XML" copy={null}
        sub="Root <{r.stats.root}> · {fmtInt(r.stats.elements)} elements · {fmtInt(r.stats.attributes)} attributes · depth {r.stats.depth}" />
      {#if mode === 'validate'}
        <p class="text-[13px] text-fg-3 -mt-2">Checks XML syntax only, not a DTD or XML Schema.</p>
      {/if}
      <CodeOutput label={s.action === 'minify' ? 'Minified XML' : 'Formatted XML'} text={out} filename={s.action === 'minify' ? 'minified.xml' : 'formatted.xml'} mime="application/xml" />
    {/if}
  </div>
</div>
