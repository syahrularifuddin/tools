<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtInt } from '../../lib/num';
  import { downloadText } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import { PLATFORMS, counters } from '../social-character-counter/logic';
  import { splitThread, validate, MAX_TEXT, type Numbering } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    text: 'Keeping your tools offline is easier than it sounds. Everything in this kit runs in the browser tab you opened, so nothing you type leaves your device.\n\nThat matters for the boring stuff too: invoices, contracts, the draft you are not ready to share. A converter that uploads your file is a converter that keeps a copy somewhere.\n\nSo here is the rule we follow: no network requests after the page loads, no accounts, no tracking. Turn off Wi-Fi and try it.',
    platform: 'x', limit: '280', numbering: 'suffix',
  });

  const choices = ['x', 'threads', 'bluesky', 'mastodon'].map((id) => PLATFORMS.find((p) => p.id === id)!);
  const platform = $derived(choices.find((p) => p.id === s.platform));
  const limit = $derived(platform ? platform.limit : parseNum(s.limit));
  const count = $derived(counters[platform?.counter ?? 'graphemes']);
  const error = $derived(s.text.length > MAX_TEXT ? `Text is too long: keep it under ${fmtInt(MAX_TEXT)} characters.` : platform ? null : validate(limit));
  const posts = $derived(error ? [] : splitThread(s.text, { limit, count, numbering: s.numbering as Numbering }));
  const all = $derived(posts.join('\n\n'));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Text" bind:value={s.text} rows={10} hint="Blank lines start a new paragraph; posts break at sentences first, then words." />
    <div class="grid gap-4 sm:grid-cols-2">
      <Select label="Platform" bind:value={s.platform} options={[...choices.map((p) => ({ value: p.id, label: `${p.name.replace(' post', '')} (${fmtInt(p.limit)})` })), { value: 'custom', label: 'Custom limit' }]} />
      {#if !platform}<NumberInput label="Characters per post" bind:value={s.limit} integer min={20} max={10000} />{/if}
    </div>
    <Segmented label="Numbering" bind:value={s.numbering} options={[
      { value: 'suffix', label: 'Text 1/5' }, { value: 'prefix', label: '1/5 Text' }, { value: 'paren', label: 'Text (1/5)' }, { value: 'none', label: 'None' },
    ]} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if !posts.length}
      <div class="card p-5 text-fg-2" role="status">Paste or type the text you want to split.</div>
    {:else}
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm font-semibold" aria-live="polite">{posts.length} {posts.length === 1 ? 'post' : 'posts'}</p>
        <div class="flex gap-2">
          <CopyButton text={all} label="Copy all" small />
          <button type="button" class="btn btn-ghost btn-sm" onclick={() => downloadText(all, 'thread.txt')}><span class="text-[15px] flex">{@html iDownload}</span>Download .txt</button>
        </div>
      </div>
      <ol class="grid gap-3">
        {#each posts as p, i (i)}
          <li class="card p-4 grid gap-2 min-w-0">
            <div class="flex items-center justify-between gap-3">
              <span class="text-[13px] font-medium text-fg-2">Post {i + 1} · <span class="tabular">{fmtInt(count(p))} / {fmtInt(limit)}</span></span>
              <CopyButton text={p} iconOnly label="Copy post {i + 1}" />
            </div>
            <p class="whitespace-pre-wrap [overflow-wrap:anywhere] text-[15px]">{p}</p>
          </li>
        {/each}
      </ol>
    {/if}
  </div>
</div>
