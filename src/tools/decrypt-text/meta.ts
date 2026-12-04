import type { ToolExtras, ToolMeta } from '../../lib/types';
import { FORMAT_HOW } from '../encrypt-text/format-how';

export default {
  slug: 'decrypt-text',
  name: 'Decrypt Text',
  description: 'Unlock text encrypted with Encrypt Text, using its password. Wrong passwords are detected.',
  category: 'security',
  keywords: ['decrypt', 'text', 'password', 'aes', 'aes-256', 'gcm', 'unlock', 'secret message'],
  aliases: ['dekripsi teks', 'decrypt message'],
  icon: 'lock-open',
  engine: 'encrypt-text',
  props: { mode: 'decrypt' },
  related: ['encrypt-text', 'decrypt-file'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = FORMAT_HOW;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Encrypted text': 'SEFMTwEACSfAERERERERERERERERERERESIiIiIiIiIiIiIiImC3/VyWfloqeNmCOQgp0eq90eHYhJC4JYuYw0A=', Password: 'correct horse' },
  click: ['Decrypt'],
  expect: 'Meet at noon',
};
