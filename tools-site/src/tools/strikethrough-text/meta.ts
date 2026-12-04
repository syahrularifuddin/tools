import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'strikethrough-text',
  name: 'Strikethrough Text',
  description: 'Cross out text with a combining line so it stays struck through when pasted.',
  category: 'text',
  keywords: ['strikethrough', 'strike', 'cross out', 'line through', 'unicode'],
  aliases: ['coret teks', 'strike text'],
  icon: 'strikethrough',
  engine: 'fancy-text-generator',
  props: { featured: 'strike,slash' },
  related: ['fancy-text-generator', 'fancy-to-plain-text'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each style swaps ordinary letters and digits for other Unicode characters that look styled: the Mathematical Alphanumeric Symbols block (bold, italic, script, Fraktur, double-struck, sans serif, monospace), enclosed letters (bubble and squared), fullwidth forms, small capitals and superscripts. Strikethrough, underline and overline add a combining mark after every character. Upside-down text flips each letter and reverses the order.</p>
<p>Because the result is plain text, it pastes into bios, posts and names anywhere that accepts Unicode. It is not real formatting: search engines and screen readers may read these letters one by one or skip them, and some fonts lack a few glyphs, so use it for short accents, not whole paragraphs.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Hello' }, expect: 'H\u0336e\u0336l\u0336l\u0336o\u0336' };
