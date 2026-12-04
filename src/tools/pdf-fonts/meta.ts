import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-fonts',
  name: 'PDF Font Checker',
  description: 'List the fonts in a PDF: type, embedded or not, subset, encoding and the pages each is used on.',
  category: 'pdf',
  keywords: ['pdf', 'fonts', 'embedded', 'subset', 'typeface', 'check', 'preflight'],
  aliases: ['font pdf', 'cek font pdf', 'pdf font list'],
  icon: 'type',
  related: ['pdf-structure', 'pdf-page-counter', 'pdf-page-dimensions', 'pdf-version'],
  engine: 'pdf-structure',
  props: { focus: 'fonts' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every page's resources are read, including those of the form objects the page draws, and each font is listed once with the pages it appears on.</p><ul><li><strong>Embedded</strong> when its descriptor carries a font program (<code>FontFile</code>, <code>FontFile2</code> or <code>FontFile3</code>). The 14 standard fonts (Helvetica, Times, Courier, Symbol, ZapfDingbats) may be left out safely.</li><li><strong>Subset</strong> when the name starts with six capitals and a plus, like <code>ABCDEF+Arial</code>: only the used characters are stored.</li></ul>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, expect: ['Helvetica', 'Type1', 'No (standard font)'] };
