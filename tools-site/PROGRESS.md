# Progress

90 of 90 tools built (Phase 2). Review status below. A tool is done when it meets docs/TOOL_CONTRACT.md §10 and `pnpm verify` passes with it.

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

## Phases

- [x] Phase 0: recon (docs/DESIGN.md, DECISIONS.md)
- [x] Phase 1: foundation, harness, exemplars, TOOL_CONTRACT.md
- [x] Phase 2: fan-out (7 builder subagents; all tools pass unit, lint, smoke, axe and privacy tests)
- [ ] Phase 3: independent review
- [ ] Phase 4: local run and hand-over
