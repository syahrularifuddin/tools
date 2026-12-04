// Font pairings built only from fonts already on people's devices (no web fonts are loaded).
// Each stack lists the usual installed faces on macOS/iOS, Windows, Android and Linux, then a generic family.

export interface Stack { id: string; name: string; css: string; kind: 'serif' | 'sans' | 'mono' | 'slab' | 'display' }

export const STACKS: Stack[] = [
  { id: 'system', name: 'System UI', kind: 'sans', css: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", Arial, sans-serif' },
  { id: 'neo-grotesque', name: 'Neo-grotesque', kind: 'sans', css: '"Helvetica Neue", Helvetica, "Arial Nova", "Nimbus Sans", Arial, sans-serif' },
  { id: 'humanist', name: 'Humanist sans', kind: 'sans', css: 'Seravek, "Gill Sans Nova", Ubuntu, Calibri, "DejaVu Sans", sans-serif' },
  { id: 'geometric', name: 'Geometric sans', kind: 'sans', css: 'Avenir, "Avenir Next", Montserrat, Corbel, "URW Gothic", sans-serif' },
  { id: 'verdana', name: 'Verdana', kind: 'sans', css: 'Verdana, Geneva, "DejaVu Sans", sans-serif' },
  { id: 'trebuchet', name: 'Trebuchet', kind: 'sans', css: '"Trebuchet MS", "Lucida Grande", "Lucida Sans Unicode", "Lucida Sans", sans-serif' },
  { id: 'industrial', name: 'Industrial', kind: 'display', css: 'Bahnschrift, "DIN Alternate", "Franklin Gothic Medium", "Nimbus Sans Narrow", sans-serif' },
  { id: 'transitional', name: 'Transitional serif', kind: 'serif', css: 'Charter, "Bitstream Charter", "Sitka Text", Cambria, serif' },
  { id: 'old-style', name: 'Old-style serif', kind: 'serif', css: '"Iowan Old Style", "Palatino Linotype", Palatino, "URW Palladio L", P052, serif' },
  { id: 'georgia', name: 'Georgia', kind: 'serif', css: 'Georgia, "Times New Roman", Times, serif' },
  { id: 'didone', name: 'Didone', kind: 'display', css: 'Didot, "Bodoni MT", "Noto Serif Display", "URW Palladio L", P052, Sylfaen, serif' },
  { id: 'native-serif', name: 'Native serif', kind: 'serif', css: 'ui-serif, "New York", Cambria, Georgia, serif' },
  { id: 'slab', name: 'Slab serif', kind: 'slab', css: 'Rockwell, "Rockwell Nova", "Roboto Slab", "DejaVu Serif", "Sitka Small", serif' },
  { id: 'mono', name: 'Monospace', kind: 'mono', css: 'ui-monospace, "Cascadia Code", "Source Code Pro", Menlo, Consolas, "DejaVu Sans Mono", monospace' },
];

export interface Pair { id: string; name: string; heading: string; body: string; why: string }

export const PAIRS: Pair[] = [
  { id: 'editorial', name: 'Editorial', heading: 'didone', body: 'humanist', why: 'A high-contrast display serif gives headlines presence; a quiet humanist sans keeps long paragraphs easy to read.' },
  { id: 'bookish', name: 'Bookish', heading: 'old-style', body: 'georgia', why: 'Two serifs from the same tradition: the old-style heading feels classic, Georgia was drawn for screens and holds up at small sizes.' },
  { id: 'modern-news', name: 'Modern news', heading: 'system', body: 'transitional', why: 'A neutral sans for headings and a sturdy transitional serif for text, the pattern most news sites use.' },
  { id: 'product', name: 'Product UI', heading: 'neo-grotesque', body: 'system', why: 'Tight, confident headings over the platform UI font, so the interface feels native everywhere.' },
  { id: 'friendly', name: 'Friendly', heading: 'geometric', body: 'georgia', why: 'Round geometric headings feel approachable; a serif body adds warmth and contrast in texture.' },
  { id: 'sturdy', name: 'Sturdy', heading: 'slab', body: 'verdana', why: 'Slab serifs make strong, blocky headings; Verdana\'s wide letters stay legible at small sizes.' },
  { id: 'industrial', name: 'Industrial', heading: 'industrial', body: 'system', why: 'Condensed DIN-style headings save width and look technical; the system font keeps the body familiar.' },
  { id: 'technical', name: 'Technical', heading: 'mono', body: 'system', why: 'Monospaced headings signal code and data; a proportional body font keeps reading speed up.' },
  { id: 'native', name: 'Native', heading: 'native-serif', body: 'system', why: 'The platform\'s own serif and sans, both installed with the OS, so nothing is ever swapped in.' },
  { id: 'warm', name: 'Warm', heading: 'trebuchet', body: 'old-style', why: 'Trebuchet\'s humanist curves sit well above an old-style serif with a similar calligraphic origin.' },
];

export const stack = (id: string) => STACKS.find((s) => s.id === id) ?? STACKS[0];

export interface Sizes { heading: number; body: number; lineHeight: number }

export function validate(z: Sizes): string | null {
  if (!Number.isFinite(z.heading) || z.heading < 8 || z.heading > 160) return 'Heading size must be from 8 to 160 px.';
  if (!Number.isFinite(z.body) || z.body < 8 || z.body > 48) return 'Body size must be from 8 to 48 px.';
  if (!Number.isFinite(z.lineHeight) || z.lineHeight < 0.8 || z.lineHeight > 3) return 'Line height must be from 0.8 to 3.';
  return null;
}

const rem = (px: number) => `${Number((px / 16).toFixed(4))}rem`;

/** Heading size ÷ body size: under about 1.5 the hierarchy looks weak. */
export const ratio = (z: Sizes) => z.heading / z.body;

export function pairCss(headingId: string, bodyId: string, z: Sizes): string {
  const h = stack(headingId), b = stack(bodyId);
  return `:root {
  --font-heading: ${h.css};
  --font-body: ${b.css};
}

body {
  font-family: var(--font-body);
  font-size: ${rem(z.body)}; /* ${z.body}px */
  line-height: ${Number(z.lineHeight.toFixed(3))};
}

h1, h2, h3 {
  font-family: var(--font-heading);
  line-height: 1.15;
}

h1 {
  font-size: ${rem(z.heading)}; /* ${z.heading}px */
}`;
}
