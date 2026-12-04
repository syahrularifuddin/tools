<script lang="ts">
  import { onMount } from 'svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { keyText, locationName, mainRows, modifiers, navRows, record, simulated, type KeyDef, type KeyRecord } from './logic';

  // Key events are only shown here; nothing is stored or sent.
  let last = $state<KeyRecord | null>(null);
  let log = $state<KeyRecord[]>([]);
  let down = $state<string[]>([]);
  let seen = $state<string[]>([]);
  let area = $state<HTMLDivElement>();
  let n = 0;

  function push(r: KeyRecord) {
    log = [r, ...log].slice(0, 25);
    if (r.type !== 'keyup') last = r;
    if (r.code && !seen.includes(r.code)) seen = [...seen, r.code];
  }

  function onKey(e: KeyboardEvent) {
    // Inside the capture area, keep the browser from scrolling or running shortcuts; Tab still leaves.
    if (area && e.target === area && e.key !== 'Tab') e.preventDefault();
    if (e.type === 'keydown') { if (e.code && !down.includes(e.code)) down = [...down, e.code]; }
    else down = down.filter((c) => c !== e.code);
    push(record(e, ++n));
  }

  function press(code: string) {
    const r = simulated(code, ++n);
    if (r) push(r);
  }

  function clear() { last = null; log = []; seen = []; down = []; }

  onMount(() => {
    const blur = () => (down = []);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKey, true);
      window.removeEventListener('blur', blur);
    };
  });

  const side = (code: string) => (/Left$/.test(code) && /^(Shift|Control|Alt|Meta)/.test(code) ? 'Left ' : /Right$/.test(code) && /^(Shift|Control|Alt|Meta)/.test(code) ? 'Right ' : '');
  const keyClass = (code: string) =>
    down.includes(code) ? 'bg-primary text-on-primary border-primary'
      // Tested keys: primary border and text plus an underline, so the state does not rest on a faint fill.
      : seen.includes(code) ? 'bg-primary-soft border-primary text-primary underline decoration-2 underline-offset-2' : 'bg-surface border-line-strong text-fg-2';
</script>

{#snippet keyBtn(k: KeyDef)}
  <button type="button" tabindex="-1" onclick={() => press(k[0])} aria-label={side(k[0]) + k[1] + (seen.includes(k[0]) ? ', tested' : '')} style:flex="0 0 {(k[4] ?? 1) * 2.75}rem"
    class="h-11 rounded-md border text-[12px] font-medium px-1 truncate transition-colors {keyClass(k[0])}">{k[1]}</button>
{/snippet}

<div class="grid gap-4">
  <div bind:this={area} tabindex="0" role="group" aria-label="Key capture area: focus here and press keys"
    class="card p-5 grid gap-4 focus:outline-2 focus:outline-primary sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:items-start">
    <ResultCard tone="primary" label="event.key" value={last ? keyText(last.key) : 'Press a key'}
      sub={last ? `${last.type === 'click' ? 'On-screen key' : last.repeat ? 'Held (repeating)' : 'Key pressed'}` : 'Click here first to keep the page from scrolling.'} copy={null} />
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
      <ResultCard size="sm" label="event.code" value={last?.code || '—'} copy={null} />
      <ResultCard size="sm" label="keyCode / which" value={last ? String(last.keyCode) : '—'} copy={null} />
      <ResultCard size="sm" label="Location" value={last ? `${last.loc} · ${locationName(last.loc)}` : '—'} copy={null} />
      <ResultCard size="sm" label="Modifiers" value={last ? modifiers(last) : '—'} copy={null} />
      <ResultCard size="sm" label="Repeat" value={last ? (last.repeat ? 'Yes' : 'No') : '—'} copy={null} />
      <ResultCard size="sm" label="Keys tested" value={String(seen.length)} copy={null} />
    </div>
  </div>

  <div class="card p-4 min-w-0">
    <div class="flex items-center justify-between gap-3 mb-3">
      <p class="text-sm font-semibold">Keyboard (US layout) <span class="font-normal text-fg-3">· pressed keys stay highlighted</span></p>
      <button type="button" class="btn btn-ghost btn-sm" onclick={clear}>Clear</button>
    </div>
    <div class="overflow-x-auto pb-1" role="group" aria-label="On-screen keyboard: click a key to see its codes">
      <div class="flex gap-4 w-max">
        <div class="grid gap-1.5">
          {#each mainRows as row, i (i)}
            <div class="flex gap-1.5">{#each row as k (k[0])}{@render keyBtn(k)}{/each}</div>
          {/each}
        </div>
        <div class="grid gap-1.5 content-start">
          {#each navRows as row, i (i)}
            <div class="flex gap-1.5 h-11">
              {#each row as k, j (j)}
                {#if k}{@render keyBtn(k)}{:else}<span class="w-11"></span>{/if}
              {/each}
            </div>
          {/each}
        </div>
      </div>
    </div>
  </div>

  {#if log.length}
    <div class="card overflow-hidden">
      <p class="px-4 py-2.5 border-b border-line text-sm font-semibold">Event log</p>
      <div class="overflow-auto max-h-80" tabindex="0" role="region" aria-label="Event log">
        <table class="w-full text-sm">
          <thead class="sticky top-0 bg-subtle text-fg-2 text-[13px]">
            <tr>{#each ['Event', 'key', 'code', 'keyCode', 'Location', 'Modifiers', 'Repeat'] as h (h)}<th scope="col" class="px-4 py-2 text-left font-medium whitespace-nowrap">{h}</th>{/each}</tr>
          </thead>
          <tbody>
            {#each log as r (r.id)}
              <tr class="border-t border-line font-mono text-[13px]">
                <td class="px-4 py-1.5">{r.type}</td><td class="px-4 py-1.5">{keyText(r.key)}</td><td class="px-4 py-1.5">{r.code || '—'}</td>
                <td class="px-4 py-1.5">{r.keyCode}</td><td class="px-4 py-1.5">{locationName(r.loc)}</td><td class="px-4 py-1.5">{modifiers(r)}</td><td class="px-4 py-1.5">{r.repeat ? 'yes' : ''}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  {/if}
</div>
