<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtInt } from '../../lib/num';
  import { parseBase, toBase, group, bitLength } from './logic';

  let { slug }: { slug: string } = $props();
  // `from` is the field the user last typed in; `text` is exactly what they typed there.
  const s = toolState(slug, { from: 'dec', text: '255', base: '36', grouped: false });

  const customBase = $derived.by(() => {
    const b = parseNum(s.base);
    return Number.isInteger(b) && b >= 2 && b <= 36 ? b : 0;
  });
  const fields = $derived([
    { key: 'bin', label: 'Binary (base 2)', base: 2, g: 4 },
    { key: 'oct', label: 'Octal (base 8)', base: 8, g: 3 },
    { key: 'dec', label: 'Decimal (base 10)', base: 10, g: 3 },
    { key: 'hex', label: 'Hexadecimal (base 16)', base: 16, g: 4 },
    { key: 'custom', label: customBase ? `Base ${customBase} value` : 'Custom base value', base: customBase, g: 0 },
  ]);
  const srcBase = $derived(fields.find((f) => f.key === s.from)?.base ?? 10);
  const parsed = $derived(srcBase ? parseBase(s.text, srcBase) : { error: 'Choose a base from 2 to 36' });
  const value = $derived('value' in parsed ? parsed.value : null);

  function shown(f: { key: string; base: number; g: number }): string {
    if (f.key === s.from) return s.text;
    if (value === null || !f.base) return '';
    const d = toBase(value, f.base);
    return s.grouped && f.g ? group(d, f.g) : d;
  }
  function setBase(v: string) {
    // Keep the number when the custom base changes under it.
    const cur = value; // read before s.from changes, which re-derives `value`
    if (s.from === 'custom' && cur !== null) { s.text = cur.toString(); s.from = 'dec'; }
    s.base = v;
  }
  const bits = $derived(value === null ? 0 : bitLength(value));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    {#each fields as f (f.key)}
      {#if f.key === 'custom'}
        <div class="border-t border-line pt-4">
          <NumberInput label="Custom base" bind:value={() => s.base, setBase} integer min={2} max={36} hint="Any base from 2 to 36; digits above 9 use A–Z." />
        </div>
      {/if}
      <div class="flex items-start gap-2">
        <TextField class="flex-1 min-w-0" label={f.label} mono inputmode={f.base === 10 ? 'numeric' : 'text'}
          bind:value={() => shown(f), (v) => { s.from = f.key; s.text = v; }}
          error={f.key === s.from && 'error' in parsed ? parsed.error : ''} />
        <div class="pt-[1.6rem]">
          <CopyButton iconOnly label="Copy {f.label}" text={value !== null && f.base ? toBase(value, f.base) : ''} />
        </div>
      </div>
    {/each}
    <Toggle label="Group digits" hint="Binary and hex in fours, octal and decimal in threes." bind:checked={s.grouped} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if value !== null}
      <ResultCard tone="primary" label="Bit length" value="{fmtInt(bits)} {bits === 1 ? 'bit' : 'bits'}" copy={String(bits)}
        sub={value < 0n ? 'Of the magnitude; negatives are shown with a minus sign, not two’s complement.' : 'Bits needed to store this number unsigned.'} />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Bytes" value={fmtInt(Math.ceil(bits / 8))} />
        <ResultCard size="sm" label="Decimal digits" value={fmtInt((value < 0n ? -value : value).toString().length)} />
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{'error' in parsed ? parsed.error : 'Type a number in any field.'}</div>
    {/if}
    <p class="hint">Type in any field and the others follow. Whole numbers of any size; a leading minus, 0x / 0b / 0o prefixes and spaces or underscores are accepted. Fractions are not supported.</p>
  </div>
</div>
