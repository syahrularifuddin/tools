<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { downloadText } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import { findMatches, redact, counts, parseCustom, KINDS, type Kind, type Style } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    text: 'Hi team, please contact Ana Putri at ana.putri@example.com or +62 812-3456-7890.\nCard on file: 4111 1111 1111 1111. Refunds go to GB82 WEST 1234 5698 7654 32.\nThe server at 192.168.1.20 logs every visit to https://intranet.example.com/login.\nProject Falcon launches on 2025-03-01.',
    custom: 'Falcon',
    style: 'redacted',
    email: true, url: true, card: true, iban: true, ip: true, phone: true,
  });

  const NAMES: Record<Kind, [string, string]> = {
    email: ['Email addresses', 'Emails'], url: ['Links (URLs)', 'Links'], card: ['Card numbers (Luhn-checked)', 'Cards'],
    iban: ['IBANs (checksum-checked)', 'IBANs'], ip: ['IP addresses (v4 and v6)', 'IPs'], phone: ['Phone numbers', 'Phones'], custom: ['', 'Custom'],
  };
  const toggles = KINDS.filter((k): k is Exclude<Kind, 'custom'> => k !== 'custom');

  const custom = $derived(parseCustom(s.custom));
  const enabled = $derived([...toggles.filter((k) => s[k]), 'custom'] as Kind[]);
  const matches = $derived(findMatches(s.text, enabled, custom));
  const out = $derived(redact(s.text, matches, s.style as Style));
  const c = $derived(counts(matches));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Text" bind:value={s.text} rows={8} />
    <fieldset>
      <legend class="label">Find</legend>
      <div class="grid sm:grid-cols-2 gap-x-4">
        {#each toggles as k (k)}<Toggle label={NAMES[k][0]} bind:checked={s[k]} />{/each}
      </div>
    </fieldset>
    <TextField label="Custom words" bind:value={s.custom} rows={2} hint="Names, projects or phrases, separated by commas or new lines. Whole words, any case." />
    <Segmented label="Replace with" bind:value={s.style} options={[{ value: 'redacted', label: '[REDACTED]' }, { value: 'block', label: '█ Blocks' }, { value: 'label', label: '[TYPE]' }]} />
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="rounded-lg border bg-tint border-primary/20 p-4 sm:p-5 min-w-0">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-[13px] font-medium text-fg-2">Redacted text</p>
        <div class="flex gap-1">
          <CopyButton text={out} label="Copy" small />
          <button type="button" class="btn btn-ghost btn-sm" onclick={() => downloadText(out, 'redacted.txt')} disabled={!out}><span class="text-[15px] flex">{@html iDownload}</span>Download .txt</button>
        </div>
      </div>
      <output aria-live="polite" class="block mt-2 whitespace-pre-wrap [overflow-wrap:anywhere] text-[15px] leading-relaxed">{out || 'Paste or type text on the left.'}</output>
    </div>
    <div class="card p-5">
      <p class="text-sm font-semibold mb-3" aria-live="polite">{matches.length === 0 ? 'Nothing found to redact' : `${matches.length} item${matches.length === 1 ? '' : 's'} redacted`}</p>
      <ul class="flex flex-wrap gap-2" aria-label="Redacted items by type">
        {#each KINDS as k (k)}
          {#if c[k] || (k !== 'custom' && s[k]) || (k === 'custom' && custom.length)}
            <li class="badge">{NAMES[k][1]} {c[k]}</li>
          {/if}
        {/each}
      </ul>
    </div>
    <p class="text-[13px] text-fg-3">Pattern matching catches common formats, not every one. Read the result before you share it.</p>
  </div>
</div>
