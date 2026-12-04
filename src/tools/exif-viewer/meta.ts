import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'exif-viewer',
  name: 'EXIF Viewer',
  description: 'Check what a photo reveals before you share it: GPS location, date, device and serial numbers.',
  category: 'security',
  keywords: ['exif', 'gps', 'location', 'privacy', 'photo', 'metadata', 'check'],
  aliases: ['cek lokasi foto', 'exif checker', 'photo location'],
  icon: 'eye',
  related: ['exif-remover', 'image-metadata', 'remove-metadata'],
  engine: 'image-metadata',
  props: { focus: 'privacy' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The file is read in your browser and its metadata blocks are parsed by code on this page: JPEG APP1 (EXIF and XMP), APP13 (IPTC) and comments; PNG eXIf, tEXt, iTXt, zTXt and tIME chunks; WebP EXIF and XMP chunks. EXIF is a small TIFF structure; its camera, Exif, GPS and thumbnail directories are walked and each tag is decoded by type (text, integers, fractions).</p>
<p>GPS positions are stored as degrees, minutes and seconds plus N/S/E/W; they are converted with <code>degrees + minutes / 60 + seconds / 3600</code>, negative for south and west. A position of exactly 0, 0 is treated as "no fix".</p>
<p>Maker notes are listed by size only (each manufacturer uses its own format). HEIC and AVIF metadata are not read.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Photo: 'sample.jpg' }, expect: ['HaloCam', '-6.200000, 106.816667'] };
