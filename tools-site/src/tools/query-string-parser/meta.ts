import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'query-string-parser',
  name: 'Query String Parser',
  description: 'Decode a query string or link into a table of keys and values, and as JSON.',
  category: 'developer',
  keywords: ['query', 'query string', 'url', 'params', 'parameters', 'decode', 'json', 'search params'],
  aliases: ['url params parser', 'urlsearchparams', 'parameter url'],
  icon: 'search-code',
  related: ['query-string-builder', 'url-parser', 'url-cleaner', 'url-decoder'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The text after <code>?</code> and before <code>#</code> is split at every <code>&amp;</code>, then each part at its first <code>=</code>. Names and values are decoded the way browsers decode form data: <code>+</code> becomes a space and <code>%C3%A9</code> becomes <code>é</code>. A broken escape is shown as <code>�</code>.</p>
<p>Order and repeated keys are kept in the table. In the JSON, a key that appears more than once becomes an array of its values in order.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Query string or URL': 'https://example.com/?a=1&b=hello+world&a=2' },
  expect: ['hello world', '"a": ['],
};
