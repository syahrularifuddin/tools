import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-add-date',
  name: 'Add Date to PDF',
  description: 'Stamp a date, such as today or a received date, on PDF pages in the format and corner you choose.',
  category: 'pdf',
  keywords: ['pdf', 'date', 'stamp', 'received', 'today', 'timestamp'],
  aliases: ['tanggal pdf', 'date stamp pdf', 'stempel tanggal'],
  icon: 'calendar-plus',
  related: ['pdf-watermark', 'pdf-header-footer', 'pdf-page-numbers', 'pdf-bates'],
  engine: 'pdf-watermark',
  props: { kind: 'date' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The date you pick (today by default) is written in the chosen format, after the text you put before it, and drawn on each chosen page with a standard PDF font. The date is formatted from its calendar digits, so no time zone can move it to another day.</p>
<p>Everything happens with pdf-lib in this tab; nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, fill: { Date: '2026-12-04' }, click: ['Add date'], expect: ['sample-dated.pdf', 'Date: 4 December 2026'] };
