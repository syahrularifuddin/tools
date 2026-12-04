import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-change-password',
  name: 'Change PDF Password',
  description: 'Open a protected PDF with its current password and save it with a new one (AES-256). Nothing is uploaded.',
  category: 'pdf',
  keywords: ['pdf', 'change password', 'new password', 'reset password', 'encrypt', 'aes-256', 'security'],
  aliases: ['ganti password pdf', 'ubah kata sandi pdf'],
  icon: 'key-round',
  related: ['pdf-protect', 'pdf-unlock', 'pdf-restrict'],
  engine: 'pdf-protect',
  props: { mode: 'change-password' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The file is opened with its current password, decrypted in this tab, and encrypted again with the new password using AES-256. The old password no longer opens the copy.</p>
<p>Permissions the file had (printing, copying, editing) are read and kept. The owner password is replaced: a random one nobody knows, or your own if you set it. Passwords are never stored or uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'PDF file': 'sample-locked.pdf' },
  fill: { 'PDF password': 'secret', 'New password': 'brand new 77', 'Confirm new password': 'brand new 77' },
  click: ['Unlock', 'Change password'],
  expect: ['sample-locked-new-password.pdf', 'opens only with the new password'],
};
