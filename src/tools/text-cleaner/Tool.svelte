<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { shuffle } from '../../lib/random';
  import { downloadText } from '../../lib/download';
  import { fmt } from '../../lib/num';
  import { iDownload, iRefresh } from '../../lib/icons';
  import { clean, off, presets } from './logic';
  import { htmlToText } from './html';

  // `preset` set = a single-purpose page (e.g. sort-lines): same pipeline, different starting options.
  let { slug, preset = '' }: { slug: string; preset?: string } = $props();
  const p = presets[preset] ?? presets[''];
  const s = toolState(slug, { text: p.sample, ...off, ...p.opts });

  // The HTML parser and the shuffle only run in the browser, after hydration.
  let mounted = $state(false);
  let round = $state(0);
  onMount(() => (mounted = true));

  const r = $derived.by(() => {
    void round;
    return clean(s.text, s, mounted ? { stripHtml: htmlToText, shuffle } : {});
  });
  const name = $derived(`${slug}.txt`);
  const n = (x: number, w: string) => `${fmt(x)} ${w}${x === 1 ? '' : 's'}`;
  const charDiff = $derived(s.text.replace(/\r\n?/g, '\n').length - r.text.length);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Text" bind:value={s.text} rows={9} hint={n(r.linesIn, 'line')} />
    <Segmented label="Sort" bind:value={s.sort} options={[{ value: 'none', label: 'Keep order' }, { value: 'alpha', label: 'A–Z' }, { value: 'natural', label: 'Natural' }, { value: 'length', label: 'Length' }]} />
    <Segmented label="Line numbers" bind:value={s.numbers} options={[{ value: 'none', label: 'Leave' }, { value: 'add', label: 'Add' }, { value: 'remove', label: 'Remove' }]} />
    <div class="grid sm:grid-cols-2 gap-x-4">
      <Toggle label="Remove duplicate lines" bind:checked={s.dedupe} />
      <Toggle label="Remove empty lines" bind:checked={s.empty} />
      <Toggle label="Trim each line" bind:checked={s.trim} />
      <Toggle label="Remove extra spaces" bind:checked={s.spaces} />
      <Toggle label="Reverse order" bind:checked={s.reverse} />
      <Toggle label="Shuffle lines" bind:checked={s.shuffle} />
      <Toggle label="Ignore case" bind:checked={s.ci} hint="For duplicates and sorting" />
      <Toggle label="Straighten quotes and dashes" bind:checked={s.smart} />
      <Toggle label="Strip HTML tags" bind:checked={s.html} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    <section class="rounded-lg border bg-tint border-primary/20 min-w-0" aria-labelledby="clean-out-h">
      <div class="flex flex-wrap items-center gap-2 px-4 py-2.5 border-b border-primary/20">
        <h2 id="clean-out-h" class="text-sm font-semibold flex-1">Result</h2>
        {#if s.shuffle}
          <button type="button" class="btn btn-ghost btn-sm" onclick={() => round++}><span class="text-[15px] flex">{@html iRefresh}</span><span>Shuffle again</span></button>
        {/if}
        <CopyButton text={r.text} small />
        <button type="button" class="btn btn-ghost btn-sm" disabled={!r.text} onclick={() => downloadText(r.text, name)}><span class="text-[15px] flex">{@html iDownload}</span><span>Download</span></button>
      </div>
      <p class="px-4 pt-3 text-[13px] text-fg-2" aria-live="polite">{n(r.linesIn, 'line')} in, {n(r.linesOut, 'line')} out{r.linesIn > r.linesOut ? ` (${fmt(r.linesIn - r.linesOut)} removed)` : ''}{charDiff > 0 ? ` · ${n(charDiff, 'character')} removed` : ''}</p>
      <pre class="px-4 pb-4 pt-2 font-mono text-sm whitespace-pre-wrap [overflow-wrap:anywhere] max-h-[32rem] overflow-auto" tabindex="0" role="region" aria-label="Cleaned text">{r.text || '(empty)'}</pre>
    </section>
  </div>
</div>
