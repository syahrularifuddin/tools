import type { ToolExtras, ToolMeta } from '../../lib/types';
import { FORMAT_HOW } from '../encrypt-text/format-how';

export default {
  slug: 'encrypt-file',
  name: 'Encrypt File',
  description: 'Password-protect any file with AES-256-GCM. The encrypted .enc file is made in your browser.',
  category: 'files',
  keywords: ['encrypt', 'file', 'password', 'aes', 'aes-256', 'gcm', 'protect', 'enc', 'lock file'],
  aliases: ['enkripsi file', 'password protect file', 'lock file'],
  icon: 'file-lock',
  related: ['decrypt-file', 'encrypt-text', 'file-hash', 'password-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = FORMAT_HOW;

export const e2e: ToolExtras['e2e'] = {
  upload: { File: 'sample.txt' },
  fill: { Password: 'correct horse' },
  click: ['Encrypt'],
  expect: ['sample.txt.enc', '273 B'],
};
