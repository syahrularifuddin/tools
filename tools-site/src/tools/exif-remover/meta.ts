import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'exif-remover',
  name: 'EXIF Remover',
  description: 'Remove GPS location and camera details from photos before posting or sending them.',
  category: 'security',
  keywords: ['exif', 'gps', 'location', 'remove', 'privacy', 'photo', 'share'],
  aliases: ['hapus lokasi foto', 'remove gps from photo'],
  icon: 'camera-off',
  related: ['exif-viewer', 'remove-metadata', 'image-metadata'],
  engine: 'remove-metadata',
  props: { focus: 'privacy' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>JPEG, PNG and WebP are cleaned without re-encoding: the metadata blocks (JPEG APP1 EXIF/XMP, APP13 IPTC, other APP segments and comments; PNG text, eXIf, tIME and unknown ancillary chunks; WebP EXIF and XMP chunks) are cut out and the compressed image data is copied byte for byte, so quality is identical. Data hidden after the end of a JPEG is removed too.</p>
<p>By default two harmless things stay: the colour profile, so colours don't shift, and a 26-byte EXIF block holding only the rotation, so phone photos stay upright. Other formats are redrawn as PNG, which carries no metadata.</p>
<p>Files never leave your browser. Check the result with the EXIF viewer.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Photos: 'sample.jpg' }, expect: ['sample-clean.jpg', 'GPS location'] };
