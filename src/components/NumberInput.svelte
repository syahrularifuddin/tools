<script lang="ts">
  import Field from './Field.svelte';
  import { parseNum } from '../lib/num';
  // Text box for numbers in the user's locale. Value stays a string (what was typed);
  // parse it with parseNum() in the tool. Shows a hint for junk, or the `error` you pass.
  let {
    label, value = $bindable(''), hint = '', error = '', prefix = '', suffix = '',
    placeholder = '', min, max, integer = false, class: cls = '', allowEmpty = false,
  }: {
    label: string; value?: string; hint?: string; error?: string; prefix?: string; suffix?: string;
    placeholder?: string; min?: number; max?: number; integer?: boolean; class?: string; allowEmpty?: boolean;
  } = $props();

  const auto = $derived.by(() => {
    if (value.trim() === '') return allowEmpty ? '' : 'Enter a number';
    const n = parseNum(value);
    if (!Number.isFinite(n)) return 'Enter a number';
    if (integer && !Number.isInteger(n)) return 'Enter a whole number';
    if (min !== undefined && n < min) return `Must be at least ${min}`;
    if (max !== undefined && n > max) return `Must be at most ${max}`;
    return '';
  });
  const shown = $derived(error || auto);
</script>

<Field {label} {hint} error={shown} class={cls}>
  {#snippet children({ id, describedby, invalid })}
    <div class="relative flex items-center">
      {#if prefix}<span class="absolute left-3 text-fg-3 pointer-events-none text-[15px]">{prefix}</span>{/if}
      <input {id} class="input tabular" style:padding-left={prefix ? `${0.75 + prefix.length * 0.6}rem` : undefined}
        style:padding-right={suffix ? `${0.9 + suffix.length * 0.55}rem` : undefined}
        type="text" inputmode={integer && (min ?? 0) >= 0 ? 'numeric' : 'decimal'} autocomplete="off" spellcheck="false"
        {placeholder} bind:value aria-invalid={invalid} aria-describedby={describedby} />
      {#if suffix}<span class="absolute right-3 text-fg-3 pointer-events-none text-[14px]">{suffix}</span>{/if}
    </div>
  {/snippet}
</Field>
