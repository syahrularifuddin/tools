<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { escapedPattern, regexLiteral, regexString } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { text: 'Total: $9.99 (incl. tax) [promo*]', whole: false });

  const pattern = $derived(escapedPattern(s.text, s.whole));
  const literal = $derived(regexLiteral(s.text, s.whole));
  const str = $derived(regexString(s.text, s.whole));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Text to escape" bind:value={s.text} rows={4} mono hint="Matched literally: every special character is escaped." />
    <Toggle label="Match the whole text only" hint="Adds ^ and $ anchors." bind:checked={s.whole} />
  </div>
  <div class="grid gap-4 min-w-0">
    {#if s.text}
      <ResultCard label="Escaped pattern" tone="primary" size="md" value={pattern} sub="For a pattern field, or the first argument of new RegExp() when typed directly." />
      <ResultCard label="Regex literal" size="sm" value={literal} sub="For JavaScript source: slashes are escaped too." />
      <ResultCard label="String for new RegExp()" size="sm" value={str} sub="A quoted JavaScript or JSON string, with backslashes doubled." />
    {:else}
      <div class="card p-5 text-fg-2" role="status">Type or paste text to escape.</div>
    {/if}
  </div>
</div>
