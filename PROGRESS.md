# Progress

v1: 90 of 90 tools built and reviewed (Phases 2–3). v2: 453 more, all 20 batches built and committed (543 tools). Review status below. A tool is done when it meets docs/TOOL_CONTRACT.md §10 and `pnpm verify` passes with it.

Status: `[x]` done · `[ ]` not started · `[~]` in progress / has an open issue (see note).

## Converters (10)

- [x] `unit-converter`
- [x] `length-converter`
- [x] `weight-converter`
- [x] `temperature-converter`
- [x] `speed-converter`
- [x] `area-converter`
- [x] `volume-converter`
- [x] `bytes-converter`
- [x] `number-base-converter`
- [x] `roman-numerals`

## Money and finance (21)

- [x] `compound-interest`
- [x] `simple-interest`
- [x] `cagr-calculator`
- [x] `roi-calculator`
- [x] `rule-of-72`
- [x] `sip-calculator`
- [x] `savings-goal`
- [x] `inflation-calculator`
- [x] `loan-calculator`
- [x] `emi-calculator`
- [x] `mortgage-calculator`
- [x] `discount-calculator`
- [x] `vat-calculator`
- [x] `tip-calculator`
- [x] `split-bill`
- [x] `unit-price-comparison`
- [x] `salary-converter`
- [x] `freelance-rate`
- [x] `amount-in-words`
- [x] `fuel-cost`
- [x] `electricity-cost`

## Math (17)

- [x] `scientific-calculator`
- [x] `percentage-calculator`
- [x] `percentage-change`
- [x] `ratio-calculator`
- [x] `proportion-calculator`
- [x] `fraction-calculator`
- [x] `average-calculator`
- [x] `weighted-average`
- [x] `statistics-calculator`
- [x] `prime-checker`
- [x] `gcd-lcm`
- [x] `factorial-calculator`
- [x] `exponent-root`
- [x] `logarithm-calculator`
- [x] `modulo-calculator`
- [x] `quadratic-solver`
- [x] `number-to-words`

## Date and time (14)

- [x] `timestamp-converter`
- [x] `unix-timestamp`
- [x] `iso-8601-formatter`
- [x] `time-zone-converter`
- [x] `world-clock`
- [x] `date-difference`
- [x] `add-subtract-days`
- [x] `working-days`
- [x] `week-number`
- [x] `age-calculator`
- [x] `relative-time`
- [x] `countdown`
- [x] `duration-calculator`
- [x] `time-calculator`

## Timers (3)

- [x] `stopwatch`
- [x] `countdown-timer`
- [x] `pomodoro`

## QR and barcodes (7)

- [x] `qr-code-generator`
- [x] `wifi-qr-code`
- [x] `vcard-qr-code`
- [x] `qr-code-scanner`
- [x] `barcode-generator`
- [x] `ean-13-barcode`
- [x] `upc-a-barcode`

## Random (5)

- [x] `random-number`
- [x] `random-color`
- [x] `random-name`
- [x] `random-picker`
- [x] `dice-coin`

## Health and fitness (3)

- [x] `bmi-calculator`
- [x] `tdee-calculator`
- [x] `running-pace`

## Design and screen (7)

- [x] `aspect-ratio`
- [x] `resolution-calculator`
- [x] `dpi-print-size`
- [x] `px-rem-converter`
- [x] `viewport-units`
- [x] `grid-8px`
- [x] `golden-ratio`

## Audio (3)

- [x] `tone-generator`
- [x] `noise-generator`
- [x] `metronome`

## v2: the rest of JellyKit (see docs/CATALOG-v2.md)

Foundation done: 10 new categories, scalable home (compact lists, lazy search index), FileDrop/BlobImg/BlobMedia, lib/files.ts + lib/media.ts, 11 lazily loaded libraries (DECISIONS.md), e2e upload/click contract with fixtures (e2e/fixtures, scripts/make-fixtures.mjs), contract §12.

| Batch | Area | Status |
|---|---|---|
| B1 | Text: case, lines, counts, extraction | done (7ed7e19) |
| B2 | Text: styles, social, diff, Markdown | done (f49c491) |
| B3 | Developer: encoders, regex, URLs | done (1368e9d) |
| B4 | Developer: JSON, YAML, XML, formatters | done (94cb9bd) |
| B5 | Data: CSV, SQL, mock data, stats | done (59f6d1d) |
| B6 | Developer: references, HTTP code, Git, networks | done (f1e9abc) |
| B7 | Security: randomness, hashes, keys, encryption | done (54d5349) |
| B8 | Design: colour and CSS generators | done (0354d9f) |
| B9 | Images: convert, compress, resize, metadata | done (ed9769c) |
| B10 | Images: effects, analysis, redaction | done (cb41462) |
| B11 | Images: frames, mockups, text | done (58bf611) |
| B12 | Images: generators, icons, SVG, GIF | done (c99fd86) |
| B13 | PDF: organise, stamp, protect | done (cdeb23b, e0b97d0) |
| B14 | PDF: render, read, convert | done (d5265b4, 904797d) |
| B15 | PDF: editor, annotate, sign | done (cdeb23b) |
| B16 | Files | done (4816a13) |
| B17 | Business documents and maths | done (266a7a4) |
| B18 | Audio files | done (154701f, 8f30a88) |
| B19 | Video and recording | done (154701f) |
| B20 | Photo editor | done (319ac2c) |

## Phases

- [x] Phase 0: recon (docs/DESIGN.md, DECISIONS.md)
- [x] Phase 1: foundation, harness, exemplars, TOOL_CONTRACT.md
- [x] Phase 2: fan-out (7 builder subagents; all tools pass unit, lint, smoke, axe and privacy tests)
- [x] Phase 3: independent review by 4 fresh subagents (correctness, privacy/security, performance, design/accessibility), fixes, then re-reviews of every area that failed until they passed:
  - Correctness: 8 defects fixed (offsets after a space, part-year compounding, money rounding at extreme sizes, trig on huge angles, exact decimal modulo, new-as-%-of-old, zero proportions, date-only note); re-reviews found 7 more edge cases (zero/overflowing proportions, tiny/huge decimal modulo, angles just off 90°), all fixed with tests.
  - Privacy: no critical/high findings; hardened lint and static scan, script/worker CSP header in deploy configs, settings import allow-list, copy link no longer rewrites the address bar, inline scripts after the CSP meta, headers on error and 405 responses.
  - Performance: shell/core chunking, per-icon modules, lean preload helper, cached formatters, no layout shift on load; budgets pass with documented exceptions; Lighthouse 100/100/100 on the five pages measured.
  - Design/accessibility: mobile drawer, rail link names, palette roles, tab panels, IDR chart axis, 44 px touch targets, wrapping, spelling; axe clean on all 108 pages in both themes.
- [x] Phase 4: local run and hand-over
- [x] v2 final review (2026-12-04): 4 fresh reviewers (correctness, privacy, performance, design) on the 453 v2 tools; about 75 findings fixed in acda97e (orphaned PDF pages, big-number rounding, secrets in share links, quadratic regexes, worker reuse, streaming ZIP, offline precache, mobile controls, keyboard focus). `pnpm verify` passes.

Known small gaps (not blocking): world-clock prerenders the build machine's default zone list until hydration; colour inputs on QR/barcode pages log a browser warning on load; the container nginx config is first validated by the Docker build in CI (no Docker on the build machine).
