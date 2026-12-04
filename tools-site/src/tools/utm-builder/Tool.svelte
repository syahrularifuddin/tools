<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { buildUtm, validateUtm } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    url: 'https://example.com/spring-sale', source: 'newsletter', medium: 'email', campaign: 'spring_sale',
    term: '', content: '', id: '', lower: false,
  });

  const errors = $derived(validateUtm(s));
  const ok = $derived(Object.keys(errors).length === 0);
  const url = $derived(ok ? buildUtm(s, s.lower) : '');
  const mixedCase = $derived(!s.lower && [s.source, s.medium, s.campaign, s.term, s.content].some((v) => v !== v.toLowerCase()));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Website URL" bind:value={s.url} mono inputmode="url" error={errors.url} hint="The page people should land on." />
    <div class="grid gap-4 sm:grid-cols-2">
      <TextField label="Campaign source" bind:value={s.source} error={errors.source} hint="Where the click comes from: newsletter, instagram." />
      <TextField label="Campaign medium" bind:value={s.medium} error={errors.medium} hint="The channel type: email, social, cpc." />
      <TextField label="Campaign name" bind:value={s.campaign} error={errors.campaign} hint="The promotion: spring_sale." />
      <TextField label="Campaign ID" bind:value={s.id} hint="Optional." />
      <TextField label="Campaign term" bind:value={s.term} hint="Optional: paid search keywords." />
      <TextField label="Campaign content" bind:value={s.content} hint="Optional: which link or ad, e.g. header_button." />
    </div>
    <Toggle label="Lowercase the values" bind:checked={s.lower} hint="Analytics tools count Email and email as different sources." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if ok}
      <ResultCard label="Campaign URL" tone="primary" size="md" value={url}
        sub={mixedCase ? 'Some values have capital letters. Keep the same spelling in every link, or switch on lowercase.' : ''} />
    {:else}
      <div class="card p-5 text-fg-2" role="status">Fill in the website URL, source, medium and campaign name.</div>
    {/if}
  </div>
</div>
