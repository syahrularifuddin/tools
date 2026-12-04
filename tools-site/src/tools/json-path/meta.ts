import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-path',
  name: 'JSONPath Tester',
  description: 'Run JSONPath queries with wildcards, slices, recursive descent and filters on your JSON, with matched paths.',
  category: 'data',
  keywords: ['jsonpath', 'json', 'query', 'filter', 'select', 'path', 'xpath'],
  aliases: ['json path', 'jsonpath evaluator', 'json query'],
  icon: 'search-code',
  related: ['json-viewer', 'json-flatten', 'json-studio'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The query is read by a small JSONPath parser built for this page, following RFC 9535 where it can:</p>
<ul>
<li><code>$</code> the whole document; <code>.name</code> or <code>['name']</code> a key; <code>[0]</code>, <code>[-1]</code> an item; <code>[0,2]</code> several.</li>
<li><code>*</code> every child; <code>..name</code> that key at any depth; <code>[start:end:step]</code> a slice (end not included).</li>
<li><code>[?(@.price &lt; 10)]</code> a filter on each child: compare with <code>== != &lt; &lt;= &gt; &gt;=</code>, combine with <code>&amp;&amp;</code>, <code>||</code>, <code>!</code> and parentheses, or test that a key exists with <code>[?(@.sale)]</code>. <code>$</code> inside a filter refers to the document root.</li>
<li><code>.length</code> gives the length of an array or string (a common extension).</li>
</ul>
<p>Filters are evaluated by this page's own code; the query is never run as JavaScript. Regular-expression matches and functions are not supported.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'JSONPath query': '$..price' }, expect: ['3 matches', '$.shop.products[1].price'] };
