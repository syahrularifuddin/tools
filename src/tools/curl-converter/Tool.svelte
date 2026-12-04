<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseCurl, buildReq, emit, targets, LAZY_TARGETS, type Target, type BodyType, type Auth } from './logic';

  // Presets fix `mode` ('build') and pick a starting `target`.
  let { slug, mode: fixedMode = '', target: startTarget = 'fetch' }: { slug: string; mode?: string; target?: string } = $props();

  const SAMPLE = `curl -X POST 'https://example.com/api/items?draft=1' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer YOUR_TOKEN' \\
  --data-raw '{"name":"Widget","price":9.5,"tags":["new"]}'`;

  const s = toolState(slug, {
    mode: fixedMode || 'convert', target: startTarget, curl: SAMPLE,
    method: 'POST', url: 'https://example.com/api/items', headers: 'Accept: application/json',
    bodyType: 'json', body: '{\n  "name": "Widget",\n  "price": 9.5\n}', auth: 'none',
  }, () => { user = pass = token = ''; });
  // Credentials: plain component state, never in links or storage.
  let user = $state('');
  let pass = $state('');
  let token = $state('');
  const mode = $derived(fixedMode || s.mode);
  const target = $derived((targets.some((t) => t.value === s.target) ? s.target : 'fetch') as Target);
  const parsed = $derived(mode === 'convert' ? parseCurl(s.curl) : buildReq({
    method: s.method, url: s.url, headers: s.headers, bodyType: s.bodyType as BodyType, body: s.body,
    auth: s.auth as Auth, user, pass, token,
  }));
  // Node.js, Python, Go and PHP load when picked (no page starts with them).
  let more = $state.raw<typeof import('./more') | null>(null);
  $effect(() => { if (LAZY_TARGETS.includes(target) && !more) void import('./more').then((m) => (more = m)); });
  const code = $derived(parsed.req ? (more?.emit ?? emit)(parsed.req, target) : '');
  const targetLabel = $derived(targets.find((t) => t.value === target)?.label ?? '');
  const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    {#if !fixedMode}
      <Segmented label="Mode" hideLabel bind:value={s.mode} options={[{ value: 'convert', label: 'Convert cURL' }, { value: 'build', label: 'Build a request' }]} />
    {/if}
    <div class="grid gap-4">
      {#if mode === 'convert'}
        <TextField label="cURL command" bind:value={s.curl} rows={9} mono
          hint="Bash/zsh quoting: '…', &quot;…&quot;, $'…' and \ line breaks. Paste from your browser's “Copy as cURL (bash)”." />
      {:else}
        <div class="grid grid-cols-[minmax(0,2fr)_minmax(0,5fr)] gap-3">
          <Select label="Method" bind:value={s.method} options={methods} />
          <TextField label="URL" bind:value={s.url} type="url" inputmode="url" mono />
        </div>
        <TextField label="Headers" bind:value={s.headers} rows={3} mono hint="One per line: Name: value" />
        <Segmented label="Body" bind:value={s.bodyType} options={[{ value: 'none', label: 'None' }, { value: 'json', label: 'JSON' }, { value: 'form', label: 'Form' }, { value: 'text', label: 'Text' }]} />
        {#if s.bodyType !== 'none'}
          <TextField label="Body content" bind:value={s.body} rows={5} mono
            hint={s.bodyType === 'form' ? 'One key=value per line; values are URL-encoded for you.' : s.bodyType === 'json' ? 'Must be valid JSON.' : ''} />
        {/if}
        <Segmented label="Authentication" bind:value={s.auth} options={[{ value: 'none', label: 'None' }, { value: 'basic', label: 'Basic' }, { value: 'bearer', label: 'Bearer token' }]} />
        {#if s.auth === 'basic'}
          <div class="grid grid-cols-2 gap-3">
            <TextField label="User name" bind:value={user} />
            <TextField label="Password" bind:value={pass} type="password" />
          </div>
        {:else if s.auth === 'bearer'}
          <TextField label="Token" bind:value={token} mono />
        {/if}
      {/if}
      <Select label="Output" bind:value={s.target} options={targets} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if parsed.req}
      <div class="card overflow-hidden">
        <div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
          <h2 class="text-sm font-semibold">{targetLabel}</h2>
          <CopyButton text={code} small label="Copy code" />
        </div>
        <div class="overflow-auto max-h-[36rem]" role="region" aria-label="Generated {targetLabel} code" tabindex="0">
          <pre class="p-4 text-[13px] leading-relaxed font-mono"><code>{code}</code></pre>
        </div>
      </div>
      <p class="text-[13px] text-fg-3">{parsed.req.method} {parsed.req.url} · {parsed.req.headers.length} header{parsed.req.headers.length === 1 ? '' : 's'}{parsed.req.body !== null ? ` · body ${parsed.req.body.length} characters` : ''}{parsed.req.form.length ? ` · ${parsed.req.form.length} form field${parsed.req.form.length === 1 ? '' : 's'}` : ''}. Nothing is sent: this page only writes the code.</p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{parsed.error}</div>
    {/if}
    {#if parsed.warnings.length || parsed.notes.length}
      <ul class="card p-4 grid gap-1.5 text-[13px]" aria-live="polite">
        {#each parsed.warnings as w (w)}<li class="text-warn">⚠ {w}</li>{/each}
        {#each parsed.notes as n (n)}<li class="text-fg-2">{n}</li>{/each}
      </ul>
    {/if}
  </div>
</div>
