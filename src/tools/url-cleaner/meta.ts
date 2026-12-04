import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'url-cleaner',
  name: 'URL Cleaner',
  description: 'Strip tracking parameters such as utm_*, fbclid and gclid from links, or from every link in a message.',
  category: 'developer',
  keywords: ['url', 'link', 'tracking', 'utm', 'fbclid', 'gclid', 'clean', 'privacy', 'strip'],
  aliases: ['link cleaner', 'remove tracking', 'bersihkan link'],
  icon: 'eraser',
  related: ['utm-cleaner', 'url-parser', 'query-string-parser', 'utm-builder'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every link in the text (anything starting with <code>http://</code>, <code>https://</code> or <code>www.</code>) is split at <code>?</code> and <code>#</code>. Each <code>name=value</code> pair in the query is kept or dropped by its decoded name; everything else stays exactly as you pasted it, including its encoding.</p>
<p>The list is editable. <code>*</code> matches any run of characters and case is ignored, so <code>utm_*</code> covers <code>utm_source</code>, <code>utm_medium</code>, <code>utm_campaign</code>, <code>utm_term</code> and <code>utm_content</code>. The defaults cover click IDs from the big ad networks (<code>fbclid</code>, <code>gclid</code>, <code>msclkid</code>, <code>ttclid</code>…) and email tools (<code>mc_cid</code>, <code>_hsenc</code>, <code>mkt_tok</code>…).</p>
<p>Full stops, commas and an unmatched closing bracket at the end of a link are treated as part of the sentence. Nothing is opened or checked online.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Text or URLs': 'https://example.com/p?id=7&utm_source=x&fbclid=abc' },
  expect: ['https://example.com/p?id=7', '2 parameters removed'],
};
