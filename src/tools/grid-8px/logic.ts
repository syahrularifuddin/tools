// Spacing-grid helpers: snapping, a multiples scale, and a column layout.

const tidy = (n: number) => Number(n.toPrecision(12)) + 0; // drop float noise and -0

export function validateUnit(unit: number): string | null {
  if (!Number.isFinite(unit) || unit <= 0) return 'Grid unit must be greater than 0';
  return null;
}

export function snap(v: number, unit: number): { nearest: number; down: number; up: number } {
  return {
    nearest: tidy(Math.round(v / unit) * unit),
    down: tidy(Math.floor(v / unit + 1e-9) * unit),
    up: tidy(Math.ceil(v / unit - 1e-9) * unit),
  };
}

/** unit × 1 … unit × steps. */
export function scale(unit: number, steps: number): number[] {
  return Array.from({ length: steps }, (_, i) => tidy(unit * (i + 1)));
}

export function scaleCss(values: number[], root = 16): string {
  const lines = values.map((v, i) => `  --space-${i + 1}: ${v}px; /* ${tidy(v / root)}rem */`);
  return `:root {\n${lines.join('\n')}\n}`;
}

export interface Layout { container: number; columns: number; gutter: number; margin: number }

export function validateLayout(l: Layout): string | null {
  if (![l.container, l.columns, l.gutter, l.margin].every(Number.isFinite)) return 'Fill in every layout field';
  if (l.container <= 0) return 'Container width must be greater than 0';
  if (!Number.isInteger(l.columns) || l.columns < 1 || l.columns > 48) return 'Columns must be a whole number from 1 to 48';
  if (l.gutter < 0 || l.margin < 0) return 'Gutter and margin cannot be negative';
  if (columnWidth(l) <= 0) return 'Gutters and margins leave no room for columns';
  return null;
}

/** Width of one column: what is left after margins and gutters, shared equally. */
export function columnWidth(l: Layout): number {
  return tidy((l.container - 2 * l.margin - (l.columns - 1) * l.gutter) / l.columns);
}

/** Width spanned by n columns including the gutters between them. */
export function span(l: Layout, n: number): number {
  return tidy(n * columnWidth(l) + (n - 1) * l.gutter);
}

export function layoutCss(l: Layout): string {
  return [
    ':root {',
    `  --grid-columns: ${l.columns};`,
    `  --grid-gutter: ${l.gutter}px;`,
    `  --grid-margin: ${l.margin}px;`,
    `  --grid-column: ${columnWidth(l)}px;`,
    `  --grid-max-width: ${l.container}px;`,
    '}',
    '.grid {',
    '  display: grid;',
    '  grid-template-columns: repeat(var(--grid-columns), minmax(0, 1fr));',
    '  column-gap: var(--grid-gutter);',
    '  max-width: var(--grid-max-width);',
    '  margin-inline: auto;',
    '  padding-inline: var(--grid-margin);',
    '  box-sizing: border-box;',
    '}',
  ].join('\n');
}
