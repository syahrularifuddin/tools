<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseGithub, links, kindLabel, type Gh } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { url: 'github.com/octo-org/hello-world/blob/main/docs/README.md' });

  const res = $derived(parseGithub(s.url));
  const g = $derived('error' in res ? null : (res as Gh));
  const list = $derived(g ? links(g) : []);
  const parts = $derived(g ? [
    ['Owner', g.owner], ['Repository', g.repo], ['Type', kindLabel[g.kind]],
    ...(g.ref ? [[g.kind === 'commit' ? 'Commit' : g.kind === 'release' ? 'Tag' : 'Branch, tag or commit', g.ref]] : []),
    ...(g.path ? [['Path', g.path]] : []),
    ...(g.number ? [['Number', `#${g.number}`]] : []),
  ] : []);
</script>

<div class="grid gap-6">
  <div class="card p-5 grid gap-4">
    <TextField label="GitHub URL" bind:value={s.url} mono inputmode="url" error={'error' in res ? res.error : ''}
      hint="Also accepts git@github.com:owner/repo.git, owner/repo and raw file links. Nothing is opened or requested." />
  </div>

  {#if g}
    <div class="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
      <div class="grid gap-4 min-w-0">
        <ResultCard label="Owner and repository" tone="primary" value="{g.owner}/{g.repo}" sub={kindLabel[g.kind]} />
        <ul class="card divide-y divide-line">
          {#each parts as [k, v] (k)}
            <li class="flex items-center gap-3 px-4 py-2 min-h-12">
              <span class="w-28 shrink-0 text-sm text-fg-2">{k}</span>
              <span class="flex-1 min-w-0 font-mono text-sm [overflow-wrap:anywhere]">{v}</span>
              <CopyButton text={v} iconOnly label="Copy {k.toLowerCase()}" />
            </li>
          {/each}
        </ul>
        {#if g.ref && g.path}
          <p class="text-[13px] text-fg-2">If the branch name contains a slash (feature/login), part of it is read as the path. Links can't tell the two apart.</p>
        {/if}
      </div>
      <section aria-labelledby="gh-links-h" class="grid gap-2 min-w-0">
        <h2 id="gh-links-h" class="text-sm font-semibold">Addresses and commands</h2>
        <ul class="card divide-y divide-line">
          {#each list as l (l.label)}
            <li class="flex items-center gap-3 px-4 py-2 min-h-12">
              <div class="flex-1 min-w-0">
                <p class="text-[13px] text-fg-2">{l.label}</p>
                <p class="font-mono text-sm [overflow-wrap:anywhere]">{l.url}</p>
              </div>
              <CopyButton text={l.url} iconOnly label="Copy {l.label}" />
            </li>
          {/each}
        </ul>
      </section>
    </div>
  {/if}
</div>
