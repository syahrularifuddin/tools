import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-interleave',
  name: 'Interleave PDF Pages',
  description: 'Combine front and back scans into one PDF in reading order: front 1, back 1, front 2, back 2…',
  category: 'pdf',
  keywords: ['pdf', 'interleave', 'alternate', 'collate', 'duplex', 'scan', 'front', 'back', 'merge'],
  aliases: ['gabung scan bolak balik', 'collate pdf', 'pdf shuffle pages', 'duplex scan'],
  icon: 'layers',
  related: ['pdf-merge', 'pdf-extract-odd-even', 'pdf-reverse', 'pdf-reorder'],
  engine: 'pdf-merge',
  props: { mode: 'interleave' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Scanners without two-sided scanning give two files: the front of every sheet, then the back of every sheet. This takes page 1 of the fronts, page 1 of the backs, page 2 of the fronts and so on. If one file has more pages, the extra pages go at the end.</p>
<p>When the stack was flipped over for the second pass, the backs come out last-sheet-first; <strong>Back pages are in reverse order</strong> (on by default) undoes that. The pages are copied with pdf-lib in this tab; nothing is uploaded. Bookmarks and interactive form fields are not carried over.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF files': ['sample.pdf', 'sample-2.pdf'] }, click: ['Interleave'], expect: ['sample-interleaved.pdf', '5 pages'] };
