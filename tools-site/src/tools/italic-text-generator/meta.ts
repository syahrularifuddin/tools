import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'italic-text-generator',
  name: 'Italic Text Generator',
  description: 'Italic Unicode letters, serif or sans, ready to paste into any app.',
  category: 'text',
  keywords: ['italic', 'slanted', 'font', 'unicode', 'bio'],
  aliases: ['huruf miring'],
  icon: 'italic',
  engine: 'fancy-text-generator',
  props: { featured: 'italic,sansItalic,boldItalic,sansBoldItalic' },
  related: ['fancy-text-generator', 'fancy-to-plain-text'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each style swaps ordinary letters and digits for other Unicode characters that look styled: the Mathematical Alphanumeric Symbols block (bold, italic, script, Fraktur, double-struck, sans serif, monospace), enclosed letters (bubble and squared), fullwidth forms, small capitals and superscripts. Strikethrough, underline and overline add a combining mark after every character. Upside-down text flips each letter and reverses the order.</p>
<p>Because the result is plain text, it pastes into bios, posts and names anywhere that accepts Unicode. It is not real formatting: search engines and screen readers may read these letters one by one or skip them, and some fonts lack a few glyphs, so use it for short accents, not whole paragraphs.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Hello' }, expect: '𝐻𝑒𝑙𝑙𝑜' };
