<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { formatHashtags, type Case } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    text: 'travel tips, bali trip, budget travel, Travel Tips, street food, café hopping',
    style: 'camel', limit: '30', dedupe: true, stripAccents: false, sep: 'space',
  });

  const limitN = $derived(parseNum(s.limit));
  const limitOk = $derived(Number.isInteger(limitN) && limitN >= 0 && limitN <= 100);
  const r = $derived(formatHashtags(s.text, { style: s.style as Case, dedupe: s.dedupe, limit: limitOk ? limitN : 30, stripAccents: s.stripAccents }));
  const out = $derived(r.tags.join(s.sep === 'line' ? '\n' : ' '));
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const sub = $derived([
    plural(r.tags.length, 'hashtag'),
    r.duplicates ? `${plural(r.duplicates, 'duplicate')} removed` : '',
    r.dropped ? `${r.dropped} over the limit left out` : '',
    r.invalid.length ? `skipped (no letters): ${r.invalid.join(', ')}` : '',
  ].filter(Boolean).join(' · '));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Keywords" bind:value={s.text} rows={5} hint="Separate phrases with commas or new lines. Without them, every word becomes a tag." />
    <Segmented label="Style" bind:value={s.style} options={[{ value: 'camel', label: '#CamelCase' }, { value: 'lower', label: '#lowercase' }, { value: 'keep', label: '#AsTyped' }]} />
    <Segmented label="Separator" bind:value={s.sep} options={[{ value: 'space', label: 'Spaces' }, { value: 'line', label: 'New lines' }]} />
    <NumberInput label="Maximum hashtags" bind:value={s.limit} integer min={0} max={100} hint="0 means no limit. Instagram allows 30." />
    <div class="grid">
      <Toggle label="Remove duplicates" bind:checked={s.dedupe} hint="Ignores upper and lower case." />
      <Toggle label="Remove accents" bind:checked={s.stripAccents} hint="café becomes cafe." />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r.tags.length}
      <div class="[&_output]:whitespace-pre-line"><ResultCard label="Hashtags" value={out} size="md" tone="primary" {sub} /></div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">Type some keywords or phrases to turn them into hashtags.{#if r.invalid.length} Tags need at least one letter.{/if}</div>
    {/if}
  </div>
</div>
