<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { read, write } from '../../lib/storage';
  import { toast } from '../../lib/clipboard';
  import { parseNum, fmtInt, locale } from '../../lib/num';
  import { iPlus, iX, iDownload, iUpload } from '../../lib/icons';
  import {
    localZone, parseYmd, wallAt, ymdStr, daysInMonth, toDays, fromDays, weekday, fmtYmd, WEEKDAYS, plural,
  } from '../date-difference/dates';
  import { addWorkdays } from '../date-difference/weeks';
  import { workingDays, holidayDays, parseHolidays, mergeHolidays, type Holiday } from './logic';

  let { slug }: { slug: string } = $props();
  const today = wallAt(localZone(), Date.now());
  const s = toolState(slug, {
    start: ymdStr({ ...today, d: 1 }), end: ymdStr({ ...today, d: daysInMonth(today.y, today.m) }),
    weekend: [0, 6], includeEnd: true, addFrom: ymdStr(today), addN: '10',
  });
  const loc = locale();

  // The user's own holiday list lives in shared storage (not tool input), so other tools can use it too.
  let holidays = $state<Holiday[]>([]);
  onMount(() => {
    const stored = read<unknown>('holidays', []);
    const r = parseHolidays(JSON.stringify(Array.isArray(stored) ? stored : []));
    holidays = 'list' in r ? mergeHolidays(r.list, []) : [];
  });
  function save(list: Holiday[]) { holidays = list; write('holidays', list); }

  let hDate = $state(''), hName = $state('');
  const hOk = $derived(!!parseYmd(hDate));
  function addHoliday() {
    if (!hOk) return;
    save(mergeHolidays(holidays, [{ date: hDate, name: hName.trim() }]));
    hName = '';
  }
  const removeHoliday = (h: Holiday) => save(holidays.filter((x) => x !== h));
  const exportJson = () => void import('../../lib/download').then((m) => m.downloadText(JSON.stringify(holidays, null, 2), 'holidays.json', 'application/json'));
  let fileEl: HTMLInputElement | undefined = $state();
  async function importFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const r = parseHolidays(await file.text());
    if ('error' in r) { toast(r.error); return; }
    save(mergeHolidays(holidays, r.list));
    toast(`Imported ${plural(r.list.length, 'holiday')}${r.skipped ? `, skipped ${r.skipped} invalid` : ''}`);
  }

  const sample = '[{"date": "2025-12-25", "name": "Christmas"}]';
  const order = [1, 2, 3, 4, 5, 6, 0];
  const weekend = $derived(new Set(s.weekend));
  function toggleDay(d: number, on: boolean) { s.weekend = on ? [...s.weekend.filter((x) => x !== d), d] : s.weekend.filter((x) => x !== d); }

  const a = $derived(parseYmd(s.start)), b = $derived(parseYmd(s.end));
  const allWeekend = $derived(weekend.size >= 7);
  const error = $derived(!a ? 'Enter a valid start date' : !b ? 'Enter a valid end date' : allWeekend ? 'Leave at least one working day in the week' : '');
  const r = $derived(error ? null : workingDays(a!, b!, weekend, holidays, s.includeEnd));

  const from = $derived(parseYmd(s.addFrom));
  const addN = $derived(parseNum(s.addN));
  const added = $derived.by(() => {
    if (!from || allWeekend || !Number.isInteger(addN) || Math.abs(addN) > 100_000) return null;
    const d = addWorkdays(toDays(from), addN, weekend, holidayDays(holidays));
    return d === null ? null : fromDays(d);
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-2 gap-3">
      <TextField label="Start date" type="date" bind:value={s.start} />
      <TextField label="End date" type="date" bind:value={s.end} />
    </div>
    <Toggle label="Include end date" bind:checked={s.includeEnd} hint="Count both the first and the last day" />
    <fieldset>
      <legend class="label">Weekend days</legend>
      <div class="flex flex-wrap gap-x-4 gap-y-1">
        {#each order as d (d)}
          <label class="inline-flex items-center gap-2 min-h-11 min-w-11 text-sm cursor-pointer">
            <input type="checkbox" class="size-4 accent-primary" checked={weekend.has(d)} onchange={(e) => toggleDay(d, e.currentTarget.checked)} />
            {WEEKDAYS[d].slice(0, 3)}
          </label>
        {/each}
      </div>
    </fieldset>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Working days" value={fmtInt(r.working)} tone="primary" sub="{fmtInt(r.working)} of {fmtInt(r.calendar)} calendar days" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Weekend days" value={fmtInt(r.weekendDays)} />
        <ResultCard size="sm" label="Holidays on working days" value={fmtInt(r.holidays.length)} copy={null} />
      </div>
      {#if r.holidays.length}
        <p class="text-sm text-fg-2">Skipped: {r.holidays.map((h) => `${h.date}${h.name ? ' ' + h.name : ''}`).join(', ')}</p>
      {/if}
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}

    <section class="card p-5 grid gap-4" aria-labelledby="wd-add-h">
      <h2 id="wd-add-h" class="text-base font-semibold">Add working days to a date</h2>
      <div class="grid grid-cols-2 gap-3">
        <TextField label="From date" type="date" bind:value={s.addFrom} />
        <NumberInput label="Working days to add" bind:value={s.addN} integer hint="Negative goes back" />
      </div>
      <p class="text-sm" aria-live="polite">
        {#if added}Result: <strong>{fmtYmd(added, loc)}</strong> <span class="text-fg-2">({ymdStr(added)}, {WEEKDAYS[weekday(toDays(added))]})</span>
        {:else}<span class="text-fg-2">Enter a date and a whole number.</span>{/if}
      </p>
    </section>
  </div>
</div>

<section class="mt-8 card p-5 grid gap-4" aria-labelledby="wd-hol-h">
  <div>
    <h2 id="wd-hol-h" class="text-base font-semibold">Your holidays</h2>
    <p class="hint">Saved only in this browser and shared with the other date tools. Export them to keep a copy.</p>
  </div>
  <div class="grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
    <TextField label="Holiday date" type="date" bind:value={hDate} />
    <TextField label="Holiday name" bind:value={hName} placeholder="e.g. Independence Day" />
    <button type="button" class="btn btn-primary" onclick={addHoliday} disabled={!hOk}><span class="text-[16px] flex">{@html iPlus}</span><span>Add holiday</span></button>
  </div>
  {#if holidays.length}
    <ul class="divide-y divide-line border border-line rounded-lg max-h-80 overflow-auto">
      {#each holidays as h (h.date + '|' + h.name)}
        <li class="flex items-center gap-3 px-3 py-1.5">
          <span class="font-mono text-sm tabular">{h.date}</span>
          <span class="flex-1 min-w-0 text-sm truncate">{h.name}</span>
          <button type="button" class="btn btn-ghost btn-sm w-9 px-0" aria-label="Remove {h.date} {h.name}" title="Remove" onclick={() => removeHoliday(h)}>
            <span class="text-[16px] flex">{@html iX}</span></button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="text-sm text-fg-2">No holidays yet. Add them one by one or import a JSON file.</p>
  {/if}
  <div class="flex flex-wrap gap-2">
    <button type="button" class="btn btn-secondary btn-sm" onclick={() => fileEl?.click()}><span class="text-[16px] flex">{@html iUpload}</span><span>Import JSON</span></button>
    <button type="button" class="btn btn-secondary btn-sm" onclick={exportJson} disabled={!holidays.length}><span class="text-[16px] flex">{@html iDownload}</span><span>Export JSON</span></button>
    <input bind:this={fileEl} type="file" accept="application/json,.json" hidden onchange={importFile} />
  </div>
  <p class="hint">JSON format: <code class="font-mono">{sample}</code></p>
</section>
