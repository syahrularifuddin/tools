# Design

Style reference: larksuite.com, studied at 1440 px and 390 px (headless Chrome screenshots plus computed styles, because Claude in Chrome was not available in this session). Nothing from it ships here: no logo, wordmark, icons, images, fonts, CSS or copy. We reproduce the design language only, with our own name (Halo Tools), mark and words.

## What the reference does

- **Ink, not colour.** Text is a warm near-black (`#1F2329`) on white. Secondary text is a mid grey (`#646A73`), tertiary lighter. Colour appears only as one saturated blue (`#1456F0`-ish) for primary actions, links and a few highlights; everything else is greyscale.
- **Strong weight contrast.** Headings are bold (700) and large with slight negative tracking (about −0.008em at 36–54 px). Body is 14–16 px regular. Navigation and buttons are 14–16 px medium (500). Very few sizes in use: 12, 14, 16, 18, 20, 36, 54.
- **Pill buttons.** Primary: solid blue, white text, fully rounded, 40 px tall on desktop (54 px for hero CTAs), 24 px side padding. Secondary: 1 px blue outline, blue text, transparent fill. No shadows on buttons.
- **Cards** have a 12 px radius, white fill, and either a hairline border or a very soft, blue-tinted, long shadow (`0 16px 24px rgba(88,103,212,.06)`). Small chips and inputs use 4–6 px radii.
- **Flat nav bar**: white, no border until scrolled, logo left, links centred-left, actions right.
- **Generous section spacing** (80–120 px between sections), container about 1200 px, content centred. Big headings centred above content.
- **Hover states** are colour shifts (lighter blue on primary; soft blue wash on outline buttons), not movement.

## Our tokens (src/styles/global.css `@theme`)

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#ffffff` | `#0f1115` | page |
| `surface` | `#ffffff` | `#171a1f` | cards, inputs |
| `subtle` | `#f5f6f8` | `#1d2127` | table headers, segmented track, hover |
| `tint` | `#f3f6fe` | `#172033` | highlighted result card, selected rows |
| `fg` | `#1f2329` | `#e9ebee` | text |
| `fg-2` | `#565c66` | `#b0b6bf` | secondary text, labels |
| `fg-3` | `#62686f` | `#969ca6` | hints, meta (≥ 4.5:1 on bg and subtle) |
| `line` / `line-strong` | `#e3e5e8` / `#c4c8ce` | `#2a2f36` / `#434a54` | hairlines / input borders |
| `primary` (+ `-hover`, `-press`, `-soft`) | `#1d5cf0` | `#6b97ff` | the one accent |
| `danger`, `success`, `warn` (+ `-soft`) | | | validation, status |
| `chart-1..3` | blue, teal, amber | lighter variants | chart series |

- **Radii:** `xs 4`, `sm 6` (inputs), `md 8` (list items, small panels), `lg 12` (cards), `xl 16` (dialogs), `full` (buttons, chips, search).
- **Elevation:** borders first. `shadow-card` (hairline + soft tinted drop) for hover and raised items; `shadow-pop` for the palette, tooltips and toasts.
- **Type:** system stack (`ui-sans-serif, -apple-system, Segoe UI, Roboto…`); 15 px body; labels 13/500; page title clamp(26–34 px)/700/−0.012em; home display clamp(30–44 px)/700/−0.02em; result values 26–34 px/700 with tabular numbers.
- **Spacing:** 4 px grid. Card padding 20 px; form gaps 16 px; section gaps 40 px; page padding 16/24/40 px by breakpoint; content max width 1120 px.
- **Controls:** 44 px tall inputs and buttons (`.btn`, `.input`); small buttons are 36 px on fine pointers and 44 px on touch. Focus: 2 px primary outline, 2 px offset; inputs add a 3 px primary ring at 20 %.
- **Motion:** 120–200 ms colour/transform transitions, view transitions cross-fade at 120 ms; everything disabled under `prefers-reduced-motion`.

## App surfaces (designed here, in the same language)

- **Shell:** 256 px sidebar on desktop (collapsible to a 72 px icon rail), sticky 64 px top bar with a pill search field (opens the palette) and a theme toggle. On mobile the sidebar is a drawer with a backdrop; the top bar shows the menu button, the mark and icon buttons.
- **Tool page:** breadcrumb, bold title, one-line description, star button. Inputs sit in a bordered card on the left; results on the right (stacked on mobile). The headline result uses the `tint` card with the value in primary blue; secondary results are plain cards. A toolbar under the tool holds Reset, Copy link with values and the Remember toggle; then "How it's calculated" as a disclosure card, then related tools.
- **Forms:** label above control, hint or error below. Choice sets of 2–5 options use the segmented pill control; longer lists use a select.
- **Tables:** bordered card with a caption bar (title + CSV button), sticky grey header, hairline rows, right-aligned numbers.
- **Charts:** hand-written SVG, hairline grid, 2 px lines with 14 % area fills, legend below, tooltip card on hover.
- **Command palette:** centred dialog, 16 px radius, big borderless input, results as two-line rows with a `primary-soft` active row, keyboard hints in the footer.
- **Cards on Home:** icon tile in `primary-soft`, bold name, two-line description; hover adds a blue-tinted border and `shadow-card`.

Review everything in one place at `/styleguide/`.
