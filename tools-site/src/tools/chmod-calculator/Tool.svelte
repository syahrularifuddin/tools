<script lang="ts">
  import { untrack } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import Field from '../../components/Field.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseOctal, toOctal, toSymbolic, parseSymbolic, toUgo, applyUmask, SETUID, SETGID, STICKY } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { oct: '755', umask: '022' });

  const mode = $derived(parseOctal(s.oct));
  const shown = $derived(mode ?? 0);
  const sym = $derived(toSymbolic(shown));

  // What the user is typing in the symbolic box, while it differs from the current mode.
  let symDraft = $state<string | null>(null);
  const symError = $derived(symDraft !== null && parseSymbolic(symDraft) === null ? 'Use 9 characters like rwxr-xr-x (s/S, t/T for special bits).' : '');
  $effect(() => {
    const m = mode;
    untrack(() => { if (symDraft !== null && parseSymbolic(symDraft) !== m) symDraft = null; });
  });
  function onSym(e: Event) {
    const v = (e.currentTarget as HTMLInputElement).value;
    symDraft = v;
    const m = parseSymbolic(v);
    if (m !== null) s.oct = toOctal(m);
  }

  const toggle = (bit: number) => { s.oct = toOctal(shown ^ bit); };
  const who = [{ name: 'Owner', shift: 6 }, { name: 'Group', shift: 3 }, { name: 'Others', shift: 0 }];
  const what = [{ name: 'Read', bit: 4 }, { name: 'Write', bit: 2 }, { name: 'Execute', bit: 1 }];
  const specials = [{ name: 'Set user ID', bit: SETUID }, { name: 'Set group ID', bit: SETGID }, { name: 'Sticky', bit: STICKY }];

  const um = $derived(parseOctal(s.umask));
  const masked = $derived(um === null ? null : applyUmask(um & 0o777));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-2 gap-3">
      <TextField label="Octal" bind:value={s.oct} mono inputmode="numeric"
        error={mode === null ? 'Use 3 or 4 digits 0–7, e.g. 755' : ''} />
      <Field label="Symbolic" error={symError}>
        {#snippet children({ id, describedby, invalid })}
          <input {id} class="input font-mono text-sm" value={symDraft ?? sym} oninput={onSym}
            aria-invalid={invalid} aria-describedby={describedby} autocomplete="off" spellcheck="false" />
        {/snippet}
      </Field>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-sm">
        <caption class="sr-only">Permission bits</caption>
        <thead>
          <tr class="text-fg-2 text-[13px]">
            <th scope="col" class="text-left font-medium py-2 pr-2">Who</th>
            {#each what as w (w.bit)}<th scope="col" class="font-medium py-2 px-2">{w.name}</th>{/each}
          </tr>
        </thead>
        <tbody>
          {#each who as p (p.shift)}
            <tr class="border-t border-line">
              <th scope="row" class="text-left font-medium py-1 pr-2">{p.name}</th>
              {#each what as w (w.bit)}
                <td class="text-center px-2">
                  <label class="inline-flex items-center justify-center w-11 h-11 cursor-pointer">
                    <input type="checkbox" class="size-[18px] accent-primary cursor-pointer" aria-label="{p.name} {w.name.toLowerCase()}"
                      checked={(shown & (w.bit << p.shift)) !== 0} onchange={() => toggle(w.bit << p.shift)} />
                  </label>
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <fieldset class="grid gap-1">
      <legend class="label">Special bits</legend>
      <div class="flex flex-wrap gap-x-4">
        {#each specials as sp (sp.bit)}
          <label class="inline-flex items-center gap-2 min-h-11 cursor-pointer text-sm">
            <input type="checkbox" class="size-[18px] accent-primary cursor-pointer" checked={(shown & sp.bit) !== 0} onchange={() => toggle(sp.bit)} />
            {sp.name}
          </label>
        {/each}
      </div>
    </fieldset>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if mode !== null}
      <ResultCard label="Permissions" tone="primary" value={sym} sub="Octal {toOctal(mode)}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Command (octal)" value="chmod {toOctal(mode)} file" />
        <ResultCard size="sm" label="Command (symbolic)" value="chmod {toUgo(mode)} file" />
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">Enter an octal mode such as 644, 755 or 4755.</div>
    {/if}

    <div class="card p-5 grid gap-4">
      <TextField label="umask" bind:value={s.umask} mono inputmode="numeric"
        error={um === null ? 'Use up to 4 digits 0–7, e.g. 022' : ''} hint="Bits the system removes from new files and folders" />
      {#if masked}
        <div class="grid grid-cols-2 gap-3">
          <ResultCard size="sm" label="New files" value={toOctal(masked.file)} sub={toSymbolic(masked.file)} />
          <ResultCard size="sm" label="New folders" value={toOctal(masked.dir)} sub={toSymbolic(masked.dir)} />
        </div>
      {/if}
    </div>
  </div>
</div>
