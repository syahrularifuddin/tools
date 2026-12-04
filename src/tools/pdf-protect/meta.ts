import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-protect',
  name: 'Protect PDF',
  description: 'Lock a PDF with a password using AES-256 encryption, with optional print and copy limits.',
  category: 'pdf',
  keywords: ['pdf', 'password', 'protect', 'encrypt', 'lock', 'aes', 'aes-256', 'security', 'secure'],
  aliases: ['kunci pdf', 'password pdf', 'enkripsi pdf', 'encrypt pdf', 'lock pdf'],
  icon: 'lock',
  related: ['pdf-unlock', 'pdf-change-password', 'pdf-restrict', 'pdf-remove-metadata'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The PDF is encrypted in this tab with pdf-lib using the PDF standard security handler, revision 6: <strong>AES-256</strong>, the strongest method in the PDF 2.0 specification. Without the password, the pages, text and images cannot be read.</p>
<p>A PDF has two passwords. The <strong>open password</strong> is the one you set here. The <strong>owner password</strong> lifts the permissions (printing, copying, editing); unless you set your own, a random 32-character one is used, so nobody can lift them. Permissions are honoured by viewers, not enforced: a determined person with the open password can ignore them.</p>
<p>There is no way to recover a forgotten password. The password is never stored, uploaded or put in links.</p>
`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'PDF file': 'sample.pdf' },
  fill: { 'Password': 'open sesame 42', 'Confirm password': 'open sesame 42' },
  click: ['Protect'],
  expect: ['sample-protected.pdf', 'Protected with AES-256'],
};
