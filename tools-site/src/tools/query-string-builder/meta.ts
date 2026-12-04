import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'query-string-builder',
  name: 'Query String Builder',
  description: 'Build a correctly encoded query string or link from a list of keys and values.',
  category: 'developer',
  keywords: ['query', 'query string', 'url', 'params', 'parameters', 'encode', 'build', 'search params'],
  aliases: ['url builder', 'url params builder', 'buat query string'],
  icon: 'list-plus',
  related: ['query-string-parser', 'utm-builder', 'url-encoder', 'url-parser'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each key and value is percent-encoded with UTF-8 (<code>encodeURIComponent</code>), so characters such as <code>&amp;</code>, <code>=</code>, <code>#</code>, spaces and emoji cannot break the link. Pairs are joined with <code>&amp;</code>; rows with an empty key are skipped.</p>
<p>Spaces become <code>%20</code>, or <code>+</code> if you switch that on (the form-data style that servers also read as a space; a real plus sign is then written <code>%2B</code>).</p>
<p>The query is added after the base URL's existing parameters and before its <code>#fragment</code>.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Key 1': 'city', 'Value 1': 'São Paulo' },
  expect: 'city=S%C3%A3o%20Paulo',
};
