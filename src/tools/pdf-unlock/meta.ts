import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-unlock',
  name: 'Unlock PDF',
  description: 'Remove the password and restrictions from a PDF you can open. Runs in your browser; nothing is uploaded.',
  category: 'pdf',
  keywords: ['pdf', 'unlock', 'remove password', 'decrypt', 'unprotect', 'restrictions', 'security'],
  aliases: ['buka kunci pdf', 'hapus password pdf', 'pdf password remover', 'decrypt pdf'],
  icon: 'lock-open',
  related: ['pdf-protect', 'pdf-change-password', 'pdf-restrict', 'pdf-compress'],
  engine: 'pdf-protect',
  props: { mode: 'unlock' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>You enter the password once; the file is decrypted in this tab and saved again without encryption, so it opens anywhere without asking. Files that open freely but block printing or copying (an owner password only) are freed too.</p>
<p>This does not guess or crack passwords: you need the password that opens the file. Only remove protection from documents you are allowed to. The password is never stored or uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'PDF file': 'sample-locked.pdf' },
  fill: { 'PDF password': 'secret' },
  click: ['Unlock', 'Remove password'],
  expect: ['sample-locked-unlocked.pdf', 'opens without a password'],
};
