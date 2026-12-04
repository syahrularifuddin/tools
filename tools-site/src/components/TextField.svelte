<script lang="ts">
  import Field from './Field.svelte';
  let {
    label, value = $bindable(''), type = 'text', hint = '', error = '', placeholder = '',
    rows = 0, class: cls = '', mono = false, step, inputmode,
  }: {
    label: string; value?: string; type?: string; hint?: string; error?: string; placeholder?: string;
    rows?: number; class?: string; mono?: boolean; step?: string;
    inputmode?: 'text' | 'numeric' | 'decimal' | 'url' | 'email' | 'tel' | 'search' | 'none';
  } = $props();
</script>

<Field {label} {hint} {error} class={cls}>
  {#snippet children({ id, describedby, invalid })}
    {#if rows > 0}
      <textarea {id} class="input {mono ? 'font-mono text-sm' : ''}" {rows} {placeholder} bind:value
        aria-invalid={invalid} aria-describedby={describedby} spellcheck="false"></textarea>
    {:else}
      <input {id} class="input {mono ? 'font-mono text-sm' : ''}" {type} {placeholder} {step} {inputmode} bind:value
        aria-invalid={invalid} aria-describedby={describedby} autocomplete="off" spellcheck="false" />
    {/if}
  {/snippet}
</Field>
