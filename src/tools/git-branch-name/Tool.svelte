<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { branchName, checkBranch } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    prefix: 'feature', issue: 'PROJ-123', title: 'Add dark mode toggle to settings', sep: '-', max: '60', lower: true, check: '',
  });
  const max = $derived(parseNum(s.max));
  const maxErr = $derived(Number.isFinite(max) && max >= 8 && max <= 255 ? '' : 'Use 8 to 255');
  const name = $derived(branchName({ prefix: s.prefix, issue: s.issue, title: s.title, sep: s.sep === '_' ? '_' : '-', max: maxErr ? 60 : max, lower: s.lower }));
  const problems = $derived(s.check.trim() ? checkBranch(s.check.trim()) : []);
  const prefixes = ['feature', 'bugfix', 'fix', 'hotfix', 'release', 'chore', 'docs', 'refactor', 'test'];
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Task or issue title" bind:value={s.title} placeholder="Add dark mode toggle" />
    <div class="grid grid-cols-2 gap-3">
      <Select label="Prefix" bind:value={s.prefix} options={[...prefixes.map((p) => ({ value: p, label: `${p}/` })), { value: '', label: 'No prefix' }]} />
      <TextField label="Issue key (optional)" bind:value={s.issue} placeholder="PROJ-123 or #45" />
    </div>
    <div class="grid grid-cols-2 gap-3 items-end">
      <Segmented label="Word separator" bind:value={s.sep} options={[{ value: '-', label: 'kebab-case' }, { value: '_', label: 'snake_case' }]} />
      <NumberInput label="Max length" bind:value={s.max} integer min={8} max={255} error={maxErr} suffix="chars" />
    </div>
    <Toggle label="Lowercase" bind:checked={s.lower} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if name}
      <ResultCard tone="primary" label="Branch name" value={name} sub="{name.length} characters" />
      <ResultCard size="sm" label="Create and switch to it" value="git switch -c {name}" />
    {:else}
      <div class="card p-5 text-fg-2" role="status">Type a task title or an issue key to get a branch name.</div>
    {/if}

    <div class="card p-5 grid gap-3">
      <TextField label="Check an existing name" bind:value={s.check} mono placeholder="feature/my branch" />
      {#if s.check.trim()}
        <div role="status">
          {#if problems.length}
            <ul class="grid gap-1 text-sm text-danger list-disc pl-5">{#each problems as p (p)}<li>{p}</li>{/each}</ul>
          {:else}
            <p class="text-sm text-success font-medium">Valid branch name.</p>
          {/if}
        </div>
      {/if}
    </div>
  </div>
</div>
