<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { buildCommit, gitCommand, types } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    type: 'feat', scope: 'auth', description: 'add password reset link', body: '',
    breaking: false, breakingNote: '', issues: '', issueVerb: 'Closes',
  });
  const c = $derived(buildCommit(s));
  const ok = $derived(!c.problems.length);
  const cmd = $derived(ok ? gitCommand(c.message) : '');
  const bumpText = { major: 'Major release (x.0.0)', minor: 'Minor release (0.x.0)', patch: 'Patch release (0.0.x)', '': 'No release on its own' };
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-2 gap-3">
      <Select label="Type" bind:value={s.type} options={types.map((t) => ({ value: t.value, label: t.label }))} />
      <TextField label="Scope (optional)" bind:value={s.scope} placeholder="api, ui, deps…" />
    </div>
    <TextField label="Description" bind:value={s.description} placeholder="add password reset link"
      hint="Imperative, lowercase, no full stop: what the commit does." />
    <TextField label="Body (optional)" rows={4} bind:value={s.body} placeholder="Why the change was needed and what it affects." />
    <Toggle label="Breaking change" bind:checked={s.breaking} hint="Adds ! to the type and a BREAKING CHANGE footer." />
    {#if s.breaking}
      <TextField label="What breaks" bind:value={s.breakingNote} placeholder="the /v1 endpoints were removed" />
    {/if}
    <div class="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
      <TextField label="Issues (optional)" bind:value={s.issues} placeholder="#12, PROJ-7" />
      <Segmented label="Footer word" hideLabel bind:value={s.issueVerb} options={['Closes', 'Fixes', 'Refs']} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if ok}
      <div class="rounded-lg border bg-tint border-primary/20 p-4 sm:p-5 min-w-0">
        <div class="flex items-start justify-between gap-3">
          <p class="text-[13px] font-medium text-fg-2">Commit message</p>
          <CopyButton text={c.message} iconOnly label="Copy commit message" />
        </div>
        <pre class="mt-2 font-mono text-sm whitespace-pre-wrap [overflow-wrap:anywhere]" aria-live="polite"><strong class="text-primary">{c.header}</strong>{c.message.slice(c.header.length)}</pre>
        <p class="mt-3 text-[13px] text-fg-2">First line: {c.header.length} characters · Semantic versioning: {bumpText[c.bump]}</p>
      </div>
      {#if c.warnings.length}
        <ul class="card p-4 grid gap-1.5 text-sm text-fg-2 list-disc pl-8" aria-label="Suggestions">
          {#each c.warnings as w (w)}<li>{w}</li>{/each}
        </ul>
      {/if}
      <div class="card p-4 grid gap-2 min-w-0">
        <div class="flex items-center justify-between gap-2">
          <p class="text-sm font-semibold">As a git command</p>
          <CopyButton text={cmd} small label="Copy command" />
        </div>
        <code class="font-mono text-[13px] whitespace-pre-wrap [overflow-wrap:anywhere] text-fg-2">{cmd}</code>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{c.problems.join(' ')}</div>
    {/if}
  </div>
</div>
