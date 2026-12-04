import type { ToolExtras, ToolMeta } from '../../lib/types';
import { FORMAT_HOW } from './format-how';

export default {
  slug: 'encrypt-text',
  name: 'Encrypt Text',
  description: 'Lock a message with a password using AES-256-GCM, and get text you can paste anywhere.',
  category: 'security',
  keywords: ['encrypt', 'text', 'password', 'aes', 'aes-256', 'gcm', 'secret message', 'cipher'],
  aliases: ['enkripsi teks', 'encrypt message', 'password protect text'],
  icon: 'lock',
  related: ['decrypt-text', 'encrypt-file', 'password-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = FORMAT_HOW;

export const e2e: ToolExtras['e2e'] = {
  fill: { Text: 'hello', Password: 'correct horse' },
  click: ['Encrypt'],
  expect: ['SEFMTwEACSfA', 'AES-256-GCM'],
};
