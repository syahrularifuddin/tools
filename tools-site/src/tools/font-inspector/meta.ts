import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'font-inspector',
  name: 'Font Inspector',
  description: 'Open a TTF, OTF, WOFF or WOFF2 font to see a specimen, every character, names and vertical metrics.',
  category: 'design',
  keywords: ['font', 'ttf', 'otf', 'woff', 'woff2', 'glyphs', 'specimen', 'metrics', 'typeface', 'preview'],
  aliases: ['font viewer', 'font preview', 'glyph viewer', 'lihat font'],
  icon: 'file-type',
  related: ['font-pairing', 'type-scale', 'px-rem-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The file is read in this tab and handed to the browser as a <code>FontFace</code> built from its bytes, so the specimen and the character grid use the real font. Nothing is uploaded, and the font is removed from the page when you open another one or leave.</p>
<p>Names and metrics come from the font's own tables: <code>name</code> (family, style, version, designer), <code>head</code> (units per em), <code>hhea</code> and <code>OS/2</code> (ascender, descender, line gap, x-height, cap height, weight), <code>maxp</code> (glyph count) and <code>cmap</code> (which characters have a glyph). Values in em are font units divided by units per em. WOFF files are unpacked first; WOFF2 uses Brotli and transformed tables, so for WOFF2 only the rendering is shown.</p>
<p>"Measured in your browser" uses canvas text metrics at 100 px: x-height is the height of a lower-case x, cap height that of H, and average width is the sample text's width divided by its number of characters.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'Font file': 'sample.txt' },
  expect: ['sample.txt: This is not a TrueType, OpenType, WOFF or WOFF2 font.', 'Measured in your browser'],
};
