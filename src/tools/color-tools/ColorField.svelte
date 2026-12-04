<script lang="ts">
  // Colour input shared by the design tools: native picker swatch + text box that takes any CSS colour.
  // `value` stays the typed string; parse it with parseColor() in the tool.
  import Field from '../../components/Field.svelte';
  import { extended, parseColor, toHex } from './color';

  let { label, value = $bindable(''), hint = '', class: cls = '', alpha = true }: {
    label: string; value?: string; hint?: string; class?: string; alpha?: boolean;
  } = $props();

  const parsed = $derived(parseColor(value));
  const error = $derived(!value.trim() ? 'Enter a colour' : !parsed ? !extended() ? '' : 'Not a colour (try #1d5cf0, rgb(29 92 240), hsl(222 87% 53%) or a name)' : !alpha && parsed.a < 1 ? 'Use an opaque colour here' : '');
  const swatch = $derived(parsed ? toHex({ ...parsed, a: 1 }) : '#000000');
  // Names and oklab()/oklch() load on first need; re-set the value so every parse of it reruns.
  $effect(() => {
    if (!parsed && value.trim() && !extended()) import('./names-lazy').then(() => { const v = value; value = ''; value = v; });
  });
</script>

<Field {label} {hint} {error} class={cls}>
  {#snippet children({ id, describedby, invalid })}
    <div class="flex gap-2">
      <input type="color" class="h-11 w-12 shrink-0 cursor-pointer rounded-sm border border-line-strong bg-surface p-1"
        aria-label="Pick {label.toLowerCase()}" value={swatch}
        oninput={(e) => (value = (e.currentTarget as HTMLInputElement).value)} />
      <input {id} class="input font-mono min-w-0 flex-1" type="text" spellcheck="false" autocomplete="off"
        aria-describedby={describedby} aria-invalid={invalid} bind:value />
    </div>
  {/snippet}
</Field>
