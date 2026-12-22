# Tool contract

How to build a tool for Tools. Read this, `docs/DESIGN.md`, and the three exemplars before writing code:

- `src/tools/compound-interest/`: form calculator with results, chart and table.
- `src/tools/unit-converter/` + `src/tools/length-converter/`: an engine and a preset.
- `src/tools/qr-code-generator/` (+ `wifi-qr-code`, `vcard-qr-code`): browser APIs, a lazily loaded library, local downloads.

## 1. Files

```
src/tools/<slug>/
  meta.ts         required. default export = ToolMeta; named exports `how` and `e2e`
  logic.ts        pure functions: no DOM, no storage, no window, no side effects
  logic.test.ts   Vitest known-answer tests + edge cases
  Tool.svelte     the UI island; all maths comes from logic.ts
  worker.ts       optional: expensive work (see §7)
```

A **preset** folder has only `meta.ts`, with `engine: '<engine-slug>'` and `props: {...}`. The page renders `src/tools/<engine>/Tool.svelte` with `slug` plus those props. Never duplicate an engine's logic.

Adding a folder is all it takes: routes (`/<slug>/`), home, category pages, palette, related tools and the tests pick it up. **Never edit shared files** (`src/lib`, `src/components`, `src/layouts`, `src/pages`, configs). If something shared is missing, write it inside your tool folder, or report it to the lead.

## 2. meta.ts

```ts
import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'loan-calculator',          // must equal the folder name
  name: 'Loan Calculator',          // page title and h1; Title Case
  description: 'Monthly payment, total interest and a full amortization schedule.', // one line, ≤ 110 chars, ends with a period
  category: 'finance',              // see src/lib/categories.ts: converters math finance business time timers developer data text images pdf files security design audio video social qr random health
  keywords: ['loan', 'payment', 'amortization'],   // lowercase search terms
  aliases: ['kredit', 'cicilan'],   // other names people search for (incl. Indonesian where natural)
  icon: 'landmark',                 // a Lucide icon name (kebab-case) that exists in node_modules/lucide-static/icons/
  featured: false,                  // leave false unless the lead says otherwise
  related: ['emi-calculator', 'mortgage-calculator'], // optional; same-category tools fill the rest
  // presets only:
  // engine: 'loan-calculator', props: { preset: 'emi' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Plain-language explanation, with the formula in <code>…</code>.</p>
<p>Assumptions (finance), the formula's name and "informational, not medical advice" (health).</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Loan amount': '100000', 'Annual interest rate': '6' }, // exact visible label → value
  expect: '1,110.21',          // text (or array of texts) that must appear in the tool afterwards
};
```

- `how` is trusted HTML written by us: `<p>`, `<ul>`, `<ol>`, `<code>`, `<strong>`. No links to other sites. Escape backslashes in template literals.
- `e2e` is mandatory. Tests run in Chrome with locale **en-US** (so `1,234.5`), time zone **Asia/Jakarta**, and default settings (currency **IDR**, which formats as `Rp 1,234` with no decimals). Labels are matched exactly inside the tool. The expected text should prove the main calculation ran (a result value), not just that the page loaded. For `<select>` labels the value is the option `value`.

## 3. logic.ts

- Pure, typed functions. Inputs are numbers/strings already parsed; return plain data. No formatting for display here unless the output *is* text (e.g. Roman numerals, words).
- Validate in a `validate(input): string | null` (or return `{ error }`) with a short human message. The UI shows it; never let `NaN`, `Infinity` or `undefined` reach the screen.
- **Money**: amounts that are summed, split, taxed or discounted use integer minor units (`toMinor`, `fromMinor`, `splitMinor`, `roundTo` in `lib/money.ts`). Projections (interest, amortization) may use floats internally but round only for display; table rows must add up (adjust the last payment).
- Avoid float noise: `clean()` / `fmt()` in `lib/num.ts` round to 15 significant digits. `0.1 + 0.2` must display as `0.3`.
- Big integers: use `BigInt` (factorials, primes, base conversion beyond 2^53).
- Dates: use `Date`/`Intl` only; no date library. Be explicit about UTC vs local, DST and leap years; test them.

## 4. logic.test.ts

Known answers from an independent source (textbook formula, worked example, a second method), plus edge cases: zero, negative, empty/NaN, very large, pasted junk, boundaries (1 and 3999 for Roman numerals, leap days, DST changes). Run: `npx vitest run src/tools/<slug>`.

## 5. Tool.svelte

```svelte
<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { thing, validate } from './logic';

  let { slug }: { slug: string } = $props();            // presets add their own props
  const s = toolState(slug, { amount: '1000', rate: '5', mode: 'a' }); // ALL inputs, as strings/booleans
  const input = $derived({ amount: parseNum(s.amount), rate: parseNum(s.rate) / 100 });
  const error = $derived(validate(input));
  const r = $derived(error ? null : thing(input));
</script>
```

- **State**: every user input lives in the object from `toolState(slug, defaults)`. Values are strings (what was typed), booleans, or arrays/objects for lists. Defaults must produce a useful result on first load. The shell's Reset, "Copy link with values" (URL fragment) and "Remember my inputs" (localStorage, opt-in) work through this object automatically. Do not use `localStorage`, `sessionStorage`, cookies or IndexedDB yourself (exception: the shared holiday list via `read('holidays')`/`write('holidays')` in `lib/storage.ts`).
- **Live results**: compute with `$derived`. No Calculate button unless the work is expensive (then use a worker, §7).
- **Layout**: two columns on large screens, stacked on mobile:
  `<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">` with inputs in `<div class="card p-5 grid gap-4">` and results in `<div class="grid gap-4 min-w-0">`. Simple tools can be a single column. Must work at 360 px: no horizontal page scroll (tables scroll inside their card).
- **Results**: the main number goes in `<ResultCard tone="primary">` (it has `aria-live="polite"` and a copy button). Secondary values: `ResultCard size="sm"` in a `grid grid-cols-2 gap-3`. Errors: `<div class="card p-5 text-fg-2" role="status">{error}</div>` or the input's own `error` prop.
- **Classes**: use the tokens (`text-fg-2`, `bg-subtle`, `border-line`, `text-primary`, `bg-tint`, `rounded-lg`…) and component classes (`btn btn-primary|btn-secondary|btn-ghost|btn-icon`, `btn-sm`, `card`, `input`, `label`, `hint`, `hint-error`, `chip`, `kbd`). Never hard-code colours (`#hex`, `text-blue-600`) except user-chosen colours (e.g. QR colours). Dark theme must work with no extra code.
- **Accessibility**: every control has a visible label (the shared components do this). Icon-only buttons need `aria-label`. Use real `<button type="button">`. Keyboard must reach and operate everything. Don't put `tabindex` > 0. Status text that changes goes in `aria-live="polite"` (ResultCard already is).
- **Icons in islands**: `import { iCopy, iPlay } from '../../lib/icons'` and `{@html iPlay}` inside a sized span (`<span class="text-[18px] flex">`). Icons available: copy, check, download, x, plus, trash, refresh, play, pause, swap, upload, camera, flag, stop (square), volume. Need another? Inline the SVG path in your component.

### Shared components (`src/components/`)

| Component | Props |
|---|---|
| `NumberInput` | `label`, `bind:value` (string), `hint`, `error`, `prefix`, `suffix`, `min`, `max`, `integer`, `allowEmpty`, `placeholder`. Validates "Enter a number"/min/max itself. |
| `TextField` | `label`, `bind:value`, `type` (text/date/time/datetime-local/email/url/tel…), `rows` (>0 = textarea), `mono`, `hint`, `error`, `placeholder`, `step`, `inputmode` |
| `Select` | `label`, `bind:value`, `options` (strings or `{value,label}`), or `groups: {label, options}[]` |
| `Segmented` | `label`, `bind:value`, `options`, `hideLabel` — radio pills for 2–5 choices |
| `Toggle` | `label`, `bind:checked`, `hint` — switch |
| `Tabs` | `label`, `bind:value`, `options: {value,label}[]` — tab list only; render panels with `{#if}` |
| `ResultCard` | `label`, `value` (formatted string), `sub`, `copy` (string to copy; `null` hides the button), `size` lg/md/sm, `tone` default/primary, children snippet |
| `CopyButton` | `text`, `label`, `small`, `iconOnly` |
| `DataTable` | `caption`, `columns: {key,label,align}[]`, `rows` (display strings), `csvRows` (raw values), `filename` (shows CSV export), `maxHeight` |
| `Chart` | `label` (aria), `xLabels`, `series: {label, values, color?}[]`, `stacked`, `yFormat`, `height` — SVG line/area chart |
| `Field` | wrapper for a custom control: `label`, `hint`, `error`, children snippet `({id, describedby, invalid})` |

### Shared helpers (`src/lib/`)

- `num.ts`: `parseNum(str)` (locale-aware, accepts `1,234.5`, `1.234,5`, `1 234`, `12%`, exponent; NaN for junk), `fmt(n, {max, min, group, compact})`, `fmtSig(n, sig)`, `fmtSci`, `fmtPercent(fraction)`, `fmtInt(n|bigint)`, `fmtInput`, `clean(n)`, `locale()`.
- `money.ts`: `fmtMoney(amount, {code, digits, compact})`, `currencySymbol()`, `currency()`, `currencyDigits()`, `currencies`, `roundTo(n, d)`, `toMinor`, `fromMinor`, `splitMinor(total, n)`.
- `random.ts`: `randBelow(n)`, `randInt(min, max)`, `randFloat()`, `shuffle(arr)`, `pick(arr)` — crypto.getRandomValues with rejection sampling. Never use `Math.random`.
- `worker.ts`: `latestWorker(make)` and `serve(fn)` (§7).
- `download.ts`: `downloadBlob`, `downloadText`, `toCsv`.
- `clipboard.ts`: `copyText`, `toast(message)`.
- `storage.ts`: `getSettings()` (theme, locale, currency, currencySymbol, units 'metric'|'imperial'), `read`/`write` (only for the shared `holidays` key).
- `url.ts`: `currentHash()` etc. (read-only). `nav.ts`: `go('/path/')` for same-origin navigation.

## 6. The privacy rules (enforced by lint, a static scan and the privacy test)

- No `fetch`, XHR, WebSocket, EventSource, WebRTC, `sendBeacon`, `importScripts`, `eval`, `new Function`, `window.open`, form submission, writing `location`, remote URLs, iframes/embeds. Not even to the same origin.
- Load code with static `import` or `import()` only. Libraries must be in `package.json`; you may not add one (ask the lead).
- Files: read with `FileReader`, `file.text()`, `createImageBitmap`. Never upload.
- Camera: `getUserMedia` only after a user click; stop every track when scanning ends, on error, and in the component's cleanup (`onMount` return / `$effect` teardown) and on `pagehide`.
- Downloads: `downloadBlob`/`downloadText` (object URLs, no network).
- Do not persist inputs yourself; `toolState` handles opt-in remembering.

## 7. Expensive work: Web Workers

If a computation can take more than ~8 ms (factoring big numbers, huge factorials, long schedules), run it in a worker so typing never stutters:

```ts
// worker.ts
import { serve } from '../../lib/worker';
import { heavy } from './logic';
serve((req: { n: string }) => heavy(req.n));

// Tool.svelte
import { latestWorker } from '../../lib/worker';
const run = latestWorker<{ n: string }, Result>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
let result = $state<Result | null>(null); let busy = $state(false);
$effect(() => { const req = { n: s.n }; busy = true;
  run(req).then((r) => { result = r; busy = false; }).catch((e) => { if (e.message !== 'superseded') busy = false; }); });
```

A newer call terminates the running one. Show a quiet "Working…" only if it takes longer than ~150 ms. Cap inputs so the worst case still ends in a few seconds.

## 8. Domain rules

- **Randomness**: `lib/random.ts` only.
- **Timers**: compute from timestamps (`performance.now()` / `Date.now()`), never by counting ticks; render with `requestAnimationFrame` or a 100–250 ms interval and survive background tabs. Keep the screen awake with the Wake Lock API while running (release on stop/hide). Countdown alarms use Web Audio.
- **Audio**: create/resume the `AudioContext` only inside a click handler. Default volume low (≈ 0.2 gain) and cap it (≤ 0.5). Stop all sound on stop, on `pagehide`, and in cleanup. The metronome schedules on `audioContext.currentTime` with a look-ahead scheduler, not `setInterval` beats.
- **Health**: name the formula (e.g. Mifflin–St Jeor), show units for both systems (respect `getSettings().units` for the default), and say it is informational, not medical advice, in the UI and in `how`.
- **Finance**: show the formula and the assumptions (in `how`, and a one-line note near results when it matters). Use `fmtMoney` for amounts and `currencySymbol()` for input prefixes.
- **Dates/time**: time zones from `Intl.supportedValuesOf('timeZone')` and `Intl.DateTimeFormat`; no APIs. Use `<input type="date">`/`time`/`datetime-local` via `TextField`. Holidays come from the user's own list (shared storage key `holidays`: `{ date: 'YYYY-MM-DD', name: string }[]`, with JSON import/export in the working-days tool).

## 9. Size budget

A tool page may load ≤ 35 KB gzip of JS up front, and ~20 KB of that is the Svelte runtime. Keep islands lean: no big data tables inline if they can be lazy (`import()` them on first use), reuse shared components, avoid duplicate code. Libraries (`uqr`, `jsbarcode`, `jsqr`) must be loaded with `import()` on the pages that use them, only when needed.

## 10. Checks before you report

```
npx vitest run src/tools/<slug>...          # unit tests
npx eslint src/tools/<slug>...              # lint incl. privacy rules
npx svelte-check --tsconfig ./tsconfig.json --threshold error   # types (whole project; only fix your files)
node scripts/agent-check.mjs <slug> [...]   # private build + smoke + axe + privacy test for your slugs
```

`agent-check` builds into a temp directory, so it is safe to run while other agents work. Do not run `pnpm build`, `pnpm verify` or `astro preview` (the lead does). A tool is done only when all four pass and it meets the quality bar: works at 360 px and 1440 px, light and dark, by keyboard alone; useful result on first load; no NaN/Infinity/undefined or float noise; invalid input gets a short inline hint.

## 11. Gotchas learned from the exemplars

- Write files containing backslashes (regexes, escapes) with an editor tool, not a shell heredoc: one heredoc silently turned `\\;` into `\;`.
- `$props.id()` gives SSR-stable ids if you need your own `id`s.
- Values computed from the browser (locale, currency, time zone, `Date.now()`) differ between prerender and the client; that's fine for text, but start time-dependent UI (clocks) in `onMount`.
- Use `{#each items as item (key)}` with a key (lint enforces it).
- Inside `.tool-root`, labels must be unique per page if the e2e block uses them.
- Don't put a `<form>`; there is nothing to submit (CSP has `form-action 'none'`).


## 12. v2: file, image, PDF, audio and video tools

Everything above still applies. Additions for tools that open files or make files:

### Shared pieces (lead-owned; ask for changes)

- `components/FileDrop.svelte`: `label`, `onfiles(files: File[])`, `accept`, `multiple`, `hint`, `compact`. The hidden `<input type=file>` carries the label, so e2e `upload` finds it by that exact label. Files never leave memory.
- `components/BlobImg.svelte` (`blob`, `alt`, `class`) and `components/BlobMedia.svelte` (`blob`, `kind` video|audio, `label`, `bind:el`): show an in-memory Blob. **Never write `<img src={…}>`, `el.src = …` or `new Image()` yourself**: lint forbids computed resource URLs; these components and `lib/media.ts` are the vetted exceptions.
- `lib/media.ts`: `blobImage(blob)` (an `<img>` for SVG or anything `createImageBitmap` can't read), `blobMedia(blob, 'video'|'audio')` (element with metadata loaded, for frame grabbing/processing), `release(el)`, `setLocalSrc(el, blobUrl|null)`.
- `lib/files.ts`: `fmtBytes`, `baseName`, `withExt`, `extOf`, `loadBitmap(blob)` (EXIF orientation applied), `makeCanvas(w, h)`, `canvasToBlob(canvas, type, quality)` (rejects if the browser can't encode the type), `zipFiles`, `downloadFiles(files, zipName)` (one file downloads as itself, several as a ZIP), `readText(file)`.
- Libraries (all must be loaded with `import()` after the user opens a file or presses a button, never at page load): `fflate` (zip), `@cantoo/pdf-lib` (create/edit/encrypt PDF), `pdfjs-dist` (render PDF pages, read text; pass `{ data, isEvalSupported: false }`, never a URL; worker via `new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url)`), `yaml`, `marked` + `dompurify` (sanitise every HTML string before `{@html}`), `turndown`, `diff`, `sql-formatter`, `gifenc`, `mammoth` (DOCX). Nothing else; ask the lead.

### Rules

- **No network, ever.** Files are read with `file.arrayBuffer()`/`file.text()`/`createImageBitmap`. No URL inputs that fetch ("load from URL" features are left out on purpose).
- **Inputs vs state.** Files are not tool state (they can't go in a URL); keep them in plain `$state`. Options (quality, size, format…) go in `toolState` as usual so Reset/Copy link/Remember work.
- **Batch tools** accept `multiple` files, show a per-file row (name, before → after size, status) and offer "Download all" as a ZIP via `downloadFiles`.
- **Outputs**: preview what will be downloaded; name files sensibly (`photo.webp`, `document-merged.pdf`); show the size. Revoke object URLs (the Blob components do it for you).
- **Big files**: decode/encode off the main thread where the API allows (`createImageBitmap`, `OffscreenCanvas` in a worker, pdf.js worker). Cap work sensibly (e.g. images to 50 megapixels, PDFs to 500 pages, audio to 30 min) with a clear message. Show progress for anything over ~300 ms.
- **Camera, microphone, screen**: only after a click; stop every track on stop, error, `pagehide` and component cleanup.
- **HTML from files or libraries** (Markdown, DOCX, PDF text → HTML) is always passed through DOMPurify (`USE_PROFILES: { html: true }`, and forbid `img` `src` that is not `data:`/`blob:`; forbid `style` URLs) before rendering. Never inject user HTML any other way.
- **Engines and presets**: one engine folder owns logic + Tool.svelte; presets are `meta.ts` only with `engine` and `props` (e.g. `jpg-to-png` → engine `image-convert`, props `{ from: 'jpg', to: 'png' }`). The engine's Tool.svelte must accept those props.

### e2e for file tools

```ts
export const e2e: ToolExtras['e2e'] = {
  upload: { 'Image': 'sample.png' },   // FileDrop label → fixture(s) in e2e/fixtures/
  fill: { 'Quality': '70' },
  click: ['Convert'],                  // only if the tool needs a button press
  expect: ['sample.webp', 'KB'],       // proof the file was processed
};
```

Fixtures (`e2e/fixtures/`, made by `scripts/make-fixtures.mjs`): `sample.png` (96×64), `sample-ai.png` (the same with C2PA, XMP and prompt labels), `sample.jpg` (96×64 with EXIF: Make HaloCam, Model Fixture One, GPS 6°12′S 106°49′E), `sample.webp`, `sample.gif` (3 frames 48×32), `sample.bmp` (4×2), `large.jpg` (800×600), `white-background.png`, `green-screen.png`, `sample.svg`, `sample.pdf` (3 pages, title "Sample A", author "Halo Tools tests", text "Sample A: page N" and "Invoice number INV-0042…", a filled form field "name"), `sample-2.pdf` (2 pages, "Sample B"), `sample-locked.pdf` (user password `secret`), `sample.txt`, `sample.csv` (5 rows incl. one duplicate and one empty cell), `sample.tsv`, `sample.json`, `sample.yaml`, `sample.xml`, `sample.md`, `sample.html`, `sample.sql`, `sample.css`, `sample.zip` (`hello.txt`, `data/numbers.csv`), `sample.docx` ("Hello Word document"), `sample.wav` (1 s stereo 22.05 kHz, 440/660 Hz tone from 0.2 to 0.8 s), `sample.webm` (2 s 160×120 VP8 + Opus). Need another fixture? Ask the lead.

The privacy test uploads your `upload` fixtures and then clicks your buttons (except ones whose name mentions download/save/record/camera/screen/zip/pdf/png/svg/csv/export), so the processing code path is checked for network use too.
