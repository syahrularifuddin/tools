import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'fancy-text-generator',
  name: 'Fancy Text Generator',
  description: 'Turn text into 30 Unicode styles: bold, italic, cursive, bubble, Gothic, upside down and more.',
  category: 'text',
  keywords: ['fancy', 'font', 'unicode', 'style', 'bold', 'italic', 'cursive', 'instagram', 'bio', 'text'],
  aliases: ['font generator', 'huruf keren', 'tulisan unik'],
  icon: 'type',
  related: ['bold-text-generator', 'cursive-text-generator', 'fancy-to-plain-text'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each style swaps ordinary letters and digits for other Unicode characters that look styled: the Mathematical Alphanumeric Symbols block (bold, italic, script, Fraktur, double-struck, sans serif, monospace), enclosed letters (bubble and squared), fullwidth forms, small capitals and superscripts. Strikethrough, underline and overline add a combining mark after every character. Upside-down text flips each letter and reverses the order.</p>
<p>Because the result is plain text, it pastes into bios, posts and names anywhere that accepts Unicode. It is not real formatting: search engines and screen readers may read these letters one by one or skip them, and some fonts lack a few glyphs, so use it for short accents, not whole paragraphs.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Hello' }, expect: '𝐇𝐞𝐥𝐥𝐨' };
