<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  // Password box with a show/hide switch. The value is plain component state in the parent, never tool state.
  let { value = $bindable(''), hint = '' }: { value?: string; hint?: string } = $props();
  let show = $state(false);
</script>

<div class="grid gap-1">
  <TextField label="Password" bind:value type={show ? 'text' : 'password'} {hint} />
  <Toggle label="Show password" bind:checked={show} />
</div>
