import type { ToolExtras, ToolMeta } from '../../lib/types';
import { FORMAT_HOW } from '../encrypt-text/format-how';

export default {
  slug: 'decrypt-file',
  name: 'Decrypt File',
  description: 'Open a .enc file made by Encrypt File with its password. Wrong passwords and damage are detected.',
  category: 'files',
  keywords: ['decrypt', 'file', 'password', 'aes', 'aes-256', 'gcm', 'enc', 'unlock file'],
  aliases: ['dekripsi file', 'unlock file', 'open enc file'],
  icon: 'file-key',
  engine: 'encrypt-file',
  props: { mode: 'decrypt' },
  related: ['encrypt-file', 'decrypt-text', 'file-hash'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = FORMAT_HOW;

// No encrypted fixture exists, so the check opens a plain file and expects the clear refusal
// from the decrypt path (header check). The full round trip is covered by the unit tests.
export const e2e: ToolExtras['e2e'] = {
  upload: { 'Encrypted file': 'sample.txt' },
  fill: { Password: 'correct horse' },
  click: ['Decrypt'],
  expect: 'This was not encrypted with this tool',
};
