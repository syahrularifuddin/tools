import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-restrict',
  name: 'Restrict PDF Permissions',
  description: 'Ask PDF viewers to block printing, copying or editing, while the file still opens without a password.',
  category: 'pdf',
  keywords: ['pdf', 'restrict', 'permissions', 'no print', 'no copy', 'disable copy', 'owner password', 'security'],
  aliases: ['batasi pdf', 'pdf tidak bisa dicopy', 'prevent copy pdf', 'disable printing pdf'],
  icon: 'shield-ban',
  related: ['pdf-protect', 'pdf-unlock', 'pdf-flatten', 'pdf-watermark'],
  engine: 'pdf-protect',
  props: { mode: 'restrict' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The file is encrypted with AES-256 under an owner password only, so it opens without a password, and the permission flags you choose are stored in it: printing (none, low quality, full), copying, editing, comments, filling forms, changing pages and screen reader access.</p>
<p><strong>Restrictions are honoured by viewers, not enforced.</strong> Adobe Acrobat, browsers and most apps obey them, but some tools ignore them and anyone can still read the content. For real secrecy set an open password with Protect PDF. Keep the owner password: it is needed to lift the restrictions.</p>
`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'PDF file': 'sample.pdf' },
  fill: { 'Owner password': 'owner pass 9', 'Confirm owner password': 'owner pass 9' },
  click: ['Apply restrictions'],
  expect: ['sample-restricted.pdf', 'opens without a password'],
};
