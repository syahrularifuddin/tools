import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'signature-extractor',
  name: 'Signature Extractor',
  description: 'Lift a signature off a photo or scan of paper into a transparent PNG, cropped and recoloured.',
  category: 'business',
  keywords: ['signature', 'transparent', 'scan', 'sign', 'png', 'ink'],
  aliases: ['tanda tangan transparan', 'signature png', 'ttd'],
  icon: 'signature',
  engine: 'remove-background',
  props: { mode: 'signature' },
  related: ['remove-white-background', 'remove-background'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each pixel's brightness is measured as luminance, <code>0.299 R + 0.587 G + 0.114 B</code>. Pixels brighter than the paper threshold become transparent; darker ones are kept as ink, with a soft ramp across the edge softness range.</p>
<p>Ink can keep its original colour or be set to black or blue. "Crop to signature" trims the empty paper to the ink's bounding box plus an 8 px margin. Photograph in even light for the cleanest result. Nothing leaves your browser.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-signature.png', 'transparent ·'] };
