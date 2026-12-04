import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-margins',
  name: 'Add PDF Margins',
  description: 'Add white space around PDF pages for binding, hole punching or notes. Nothing is uploaded.',
  category: 'pdf',
  keywords: ['pdf', 'margins', 'add margin', 'binding', 'gutter', 'white space', 'border'],
  aliases: ['tambah margin pdf', 'pdf binding margin'],
  icon: 'square-dashed',
  related: ['pdf-crop', 'pdf-resize', 'pdf-n-up', 'pdf-header-footer'],
  engine: 'pdf-n-up',
  props: { mode: 'margins' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each page is made larger by the amounts you enter (<code>points = mm × 72 ÷ 25.4</code>), on the sides as the page is shown. The content stays the same size and position, so a 10 mm margin on an A4 page gives a 230 × 317 mm page.</p>
<p>To keep the original paper size instead, add margins and then use the page resizer to fit the pages back onto A4 or Letter.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Add margins'], expect: ['sample-margins.pdf', 'Page 1 is now 230 × 317 mm'] };
