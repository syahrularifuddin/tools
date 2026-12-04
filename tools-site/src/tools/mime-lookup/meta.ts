import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'mime-lookup',
  name: 'MIME Type Lookup',
  description: 'Find the media type for a file extension or the extensions for a MIME type, across 300+ formats.',
  category: 'developer',
  keywords: ['mime', 'media type', 'content-type', 'extension', 'file type'],
  aliases: ['mime types', 'content type lookup', 'tipe mime'],
  icon: 'file-type',
  related: ['http-headers-reference', 'http-status'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Type an extension (<code>.webp</code>), a whole file name (<code>report.final.docx</code>, the last extension counts) or a media type (<code>image/jpeg</code>). The list was compiled for this site from the IANA media type registry and the defaults common web servers ship with.</p>
<p>Types starting with <code>x-</code> or in the <code>vnd.</code> tree are conventions or vendor registrations; servers may differ. When a server does not know an extension it usually sends <code>application/octet-stream</code>, which makes browsers download the file.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Extension, file name or MIME type': 'photo.webp' }, expect: ['Media type for .webp', 'image/webp'] };
