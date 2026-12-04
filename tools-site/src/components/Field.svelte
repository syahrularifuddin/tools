<script lang="ts">
  import type { Snippet } from 'svelte';
  // Label + control + hint/error. The control snippet receives the id and the describedby id.
  let { label, hint = '', error = '', class: cls = '', children }: {
    label: string; hint?: string; error?: string; class?: string;
    children: Snippet<[{ id: string; describedby: string | undefined; invalid: boolean }]>;
  } = $props();
  const id = $props.id();
  const hid = `${id}-hint`;
</script>

<div class={cls}>
  <label class="label" for={id}>{label}</label>
  {@render children({ id, describedby: error || hint ? hid : undefined, invalid: !!error })}
  {#if error}<p id={hid} class="hint-error">{error}</p>{:else if hint}<p id={hid} class="hint">{hint}</p>{/if}
</div>
