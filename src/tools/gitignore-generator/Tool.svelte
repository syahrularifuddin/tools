<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { downloadText } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import type { Template } from './data';
  import { combine, filterTemplates, toggle } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { sel: ['node', 'macos', 'windows', 'vscode', 'env'], q: '', extra: '', dedupe: true });

  // The templates are a separate chunk, loaded after the page is interactive.
  let all = $state<Template[]>([]);
  onMount(() => { import('./data').then((m) => (all = m.default)); });

  const shown = $derived(filterTemplates(all, s.q));
  const groups = $derived([...new Set(shown.map((t) => t.group))]);
  const out = $derived(combine(all, s.sel, { dedupe: s.dedupe, extra: s.extra }));
  const names = $derived(new Map(all.map((t) => [t.id, t.name])));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Find a language, framework, OS or editor" bind:value={s.q} placeholder="python, unity, jetbrains…" />
    {#if !all.length}
      <p class="text-sm text-fg-2" role="status">Loading templates…</p>
    {:else if !shown.length}
      <p class="text-sm text-fg-2" role="status">No template matches “{s.q}”. Add your own patterns below.</p>
    {/if}
    {#each groups as g (g)}
      <div role="group" aria-label={g} class="grid gap-2">
        <p class="eyebrow">{g}</p>
        <div class="flex flex-wrap gap-2">
          {#each shown.filter((t) => t.group === g) as t (t.id)}
            <button type="button" class="chip" aria-pressed={s.sel.includes(t.id)} onclick={() => (s.sel = toggle(s.sel, t.id))}>{t.name}</button>
          {/each}
        </div>
      </div>
    {/each}
    <TextField label="Extra patterns" rows={3} mono bind:value={s.extra} placeholder="*.local" hint="One pattern per line, added at the end." />
    <Toggle label="Remove duplicate patterns" bind:checked={s.dedupe} hint="A pattern already listed by an earlier section is left out." />
  </div>

  <div class="grid gap-3 min-w-0">
    <div class="flex flex-wrap items-center gap-2">
      <p class="text-sm text-fg-2 flex-1 min-w-0">
        {s.sel.length ? `${s.sel.length} selected: ${s.sel.map((id) => names.get(id) ?? id).join(', ')}` : 'Nothing selected yet'}
      </p>
      {#if s.sel.length}<button type="button" class="btn btn-ghost btn-sm" onclick={() => (s.sel = [])}>Clear selection</button>{/if}
    </div>
    <div class="card overflow-hidden">
      <div class="flex items-center justify-between gap-2 px-4 py-2 border-b border-line">
        <p class="text-sm font-semibold font-mono">.gitignore</p>
        <div class="flex gap-1">
          <CopyButton text={out} small label="Copy" />
          <button type="button" class="btn btn-ghost btn-sm" disabled={!out} onclick={() => downloadText(out, '.gitignore')}>
            <span class="text-[15px] flex">{@html iDownload}</span><span>Download</span>
          </button>
        </div>
      </div>
      <pre class="p-4 text-[13px] font-mono overflow-auto max-h-[36rem] whitespace-pre" tabindex="0" aria-label="Generated .gitignore" aria-live="polite">{out || (all.length ? 'Pick at least one template or add a pattern.' : '')}</pre>
    </div>
    <p class="hint">Some browsers save a file whose name starts with a dot as <code>gitignore</code> or <code>.gitignore.txt</code>; rename it to <code>.gitignore</code> in your project root.</p>
  </div>
</div>
