import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-bates',
  name: 'PDF Bates Numbering',
  description: 'Add Bates numbers (prefix plus a running, zero-padded number) to every page of a PDF.',
  category: 'pdf',
  keywords: ['pdf', 'bates', 'numbering', 'legal', 'discovery', 'exhibit', 'stamp'],
  aliases: ['bates stamp', 'bates numbering', 'penomoran bates'],
  icon: 'hash',
  related: ['pdf-page-numbers', 'pdf-header-footer', 'pdf-watermark', 'pdf-merge'],
  engine: 'pdf-watermark',
  props: { kind: 'bates' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each chosen page gets <code>prefix + number + suffix</code>, where the number starts at your start number, goes up by one per page and is padded with zeros to the number of digits (start 1 with 6 digits gives <code>DOC000001</code>, <code>DOC000002</code>…). To continue a run across files, start the next file at the number after the last one used.</p>
<p>The labels are drawn with a standard PDF font by pdf-lib in this tab; nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Add Bates numbers'], expect: ['sample-bates.pdf', 'DOC000001'] };
