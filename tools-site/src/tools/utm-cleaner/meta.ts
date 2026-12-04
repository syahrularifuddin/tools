import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'utm-cleaner',
  name: 'UTM Cleaner',
  description: 'Remove utm_source, utm_medium, utm_campaign and other utm_* tags from links before you share them.',
  category: 'developer',
  keywords: ['utm', 'campaign', 'tracking', 'url', 'link', 'clean', 'strip'],
  aliases: ['remove utm', 'utm remover', 'hapus utm'],
  icon: 'link-2-off',
  engine: 'url-cleaner',
  props: { list: 'utm' },
  related: ['url-cleaner', 'utm-builder', 'url-parser'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every link in the text is split at <code>?</code> and <code>#</code>, and query parameters whose name starts with <code>utm_</code> (any case) are dropped. Other parameters keep their order and exact encoding, and the <code>?</code> disappears when nothing is left.</p>
<p>Open "Parameters to remove" to add more names, such as <code>fbclid</code> or <code>gclid</code>; <code>*</code> matches any run of characters.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Text or URLs': 'https://example.com/p?id=7&utm_source=x&utm_medium=social' },
  expect: ['https://example.com/p?id=7', '2 parameters removed'],
};
