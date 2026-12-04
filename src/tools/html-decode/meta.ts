import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'html-decode',
  name: 'HTML Entity Decoder',
  description: 'Turn HTML entities such as &amp;, &eacute; and &#x1F44B; back into characters.',
  category: 'developer',
  keywords: ['html', 'entities', 'unescape', 'decode', 'nbsp'],
  aliases: ['html unescape'],
  icon: 'code-xml',
  engine: 'encoder',
  props: { codec: 'html', dir: 'decode' },
  related: ['html-entities', 'url-decoder', 'json-unescape'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Decimal (<code>&amp;#233;</code>) and hexadecimal (<code>&amp;#xE9;</code>) references are decoded by code point. Named entities use the HTML 4 set (about 250 names, such as <code>&amp;eacute;</code>, <code>&amp;nbsp;</code>, <code>&amp;hellip;</code>, the Greek letters and arrows) plus a few common newer ones.</p>
<p>Unknown names are left as typed and listed. As in browsers, <code>&amp;#0;</code>, surrogates and values past U+10FFFF become U+FFFD.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: '&lt;p&gt;caf&eacute; &#x1F44B;' }, expect: '<p>café 👋' };
