import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-color-space',
  name: 'PDF Colour Space Checker',
  description: 'See whether a PDF uses RGB, CMYK, greyscale or spot colours, page by page, before you print.',
  category: 'pdf',
  keywords: ['pdf', 'color', 'colour', 'cmyk', 'rgb', 'spot', 'icc', 'print', 'preflight', 'color space'],
  aliases: ['ruang warna pdf', 'cek cmyk pdf', 'pdf color space'],
  icon: 'palette',
  related: ['pdf-structure', 'pdf-page-counter', 'pdf-page-dimensions', 'pdf-version'],
  engine: 'pdf-structure',
  props: { focus: 'colors' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each page's drawing instructions are decoded and scanned for colour operators: <code>g</code>/<code>G</code> (grey), <code>rg</code>/<code>RG</code> (RGB), <code>k</code>/<code>K</code> (CMYK) and <code>cs</code>/<code>CS</code> (a named colour space). Images report their own colour space.</p><p>ICC-based spaces are classed by their number of components (1 grey, 3 RGB, 4 CMYK); Separation and DeviceN are spot colours. This is a quick check, not a full preflight: shadings and transparency groups are not examined.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, expect: ['DeviceRGB', 'RGB colour', '1 colour space found'] };
