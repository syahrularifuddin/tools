<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { readText } from '../../lib/files';
  import { sanitizeCss, countRules, removedSummary, BASE_CSS, SAMPLE_HTML, SAMPLE_CSS } from './logic';
  import { sanitizeHtml, type Clean } from './sanitize';

  // focus 'css' = CSS Playground (big CSS editor); 'html' = HTML Playground.
  let { slug, focus = 'html' }: { slug: string; focus?: 'html' | 'css' } = $props();
  const s = toolState(slug, { html: SAMPLE_HTML, css: SAMPLE_CSS, width: 'full' });

  let host: HTMLDivElement;
  let root: ShadowRoot | null = null;
  let userSheet: CSSStyleSheet | null = null;
  let clean = $state<Clean | null>(null);
  let elements = $state(0);
  let fileError = $state('');
  let ready = $state(false);

  const cssOut = $derived(sanitizeCss(s.css));
  const rules = $derived(countRules(cssOut.css));
  const summary = $derived(clean ? removedSummary(clean.removed, cssOut.blocked + clean.cssBlocked) : null);

  onMount(() => {
    root = host.attachShadow({ mode: 'open' });
    const base = new CSSStyleSheet();
    base.replaceSync(BASE_CSS);
    userSheet = new CSSStyleSheet();
    root.adoptedStyleSheets = [base, userSheet];
    ready = true;
  });

  // Constructable sheets aren't <style> elements, so the hash-only CSP allows them; @import is ignored there too.
  $effect(() => { if (ready) userSheet?.replaceSync(cssOut.css); });

  let seq = 0;
  $effect(() => {
    if (!ready) return;
    const html = s.html, n = ++seq;
    sanitizeHtml(html).then((r) => {
      if (n !== seq || !root) return;
      // eslint-disable-next-line no-restricted-syntax -- sanitize.ts output (DOMPurify, local URLs only), into a shadow root
      root.innerHTML = r.html;
      elements = root.querySelectorAll('*').length;
      clean = r;
    }).catch(() => { if (n === seq) fileError = 'The sanitiser could not load. Reload the page and try again.'; });
  });

  async function open(kind: 'html' | 'css', files: File[]) {
    fileError = '';
    const f = files[0];
    if (!f) return;
    if (f.size > 2_000_000) { fileError = `${f.name} is larger than 2 MB.`; return; }
    try { s[kind] = await readText(f); } catch { fileError = `${f.name} could not be read as text.`; }
  }

  const widths: Record<string, string> = { full: '100%', tablet: '768px', phone: '375px' };
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    {#if focus === 'css'}
      <TextField label="CSS" bind:value={s.css} rows={16} mono hint="url() is allowed for data: URLs only; @import is removed." />
      <TextField label="HTML" bind:value={s.html} rows={7} mono hint="Scripts, event handlers, forms and remote files are removed." />
    {:else}
      <TextField label="HTML" bind:value={s.html} rows={14} mono hint="Scripts, event handlers, forms and remote files are removed." />
      <TextField label="CSS" bind:value={s.css} rows={7} mono hint="Optional. url() is allowed for data: URLs only." />
    {/if}
    <div class="grid gap-3 sm:grid-cols-2">
      <FileDrop label="HTML file" compact accept=".html,.htm,.txt,text/html,text/plain" onfiles={(f) => open('html', f)} />
      <FileDrop label="CSS file" compact accept=".css,.txt,text/css,text/plain" onfiles={(f) => open('css', f)} />
    </div>
    {#if fileError}<p class="hint-error" role="status">{fileError}</p>{/if}
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <Segmented label="Preview width" bind:value={s.width} options={[{ value: 'full', label: 'Full' }, { value: 'tablet', label: '768 px' }, { value: 'phone', label: '375 px' }]} />
    </div>
    <div class="overflow-x-auto rounded-lg border border-line bg-subtle p-2" role="region" aria-label="Preview" tabindex="0">
      <div bind:this={host} class="mx-auto min-h-48 rounded-md" style:max-width={widths[s.width] ?? '100%'}></div>
    </div>
    <div class="card p-4 grid gap-1 text-sm" aria-live="polite">
      <p><strong>{elements}</strong> {elements === 1 ? 'element' : 'elements'} · <strong>{rules}</strong> CSS {rules === 1 ? 'rule' : 'rules'}</p>
      <p class="text-fg-2">{summary ?? 'Nothing unsafe found: no scripts, handlers or remote files.'}</p>
    </div>
  </div>
</div>
