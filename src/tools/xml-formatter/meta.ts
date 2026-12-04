import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'xml-formatter',
  name: 'XML Formatter',
  description: 'Pretty-print or minify XML with your choice of indent, keeping text and mixed content intact.',
  category: 'data',
  keywords: ['xml', 'format', 'beautify', 'pretty print', 'minify', 'indent', 'svg', 'rss'],
  aliases: ['xml beautifier', 'xml pretty print', 'xml minifier', 'rapikan xml'],
  icon: 'code-xml',
  related: ['xml-validator', 'html-formatter', 'json-formatter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The XML is read by a small parser written for this page, which checks that it is well-formed as it goes. Elements that contain only other elements are put one per line and indented. Elements that hold text, or a mix of text and tags, are written exactly as they were, because whitespace there can be part of the content. <code>xml:space="preserve"</code> is respected, and CDATA sections, entities and attribute quotes are kept as written.</p>
<p>Minify removes whitespace between elements (and comments, if you switch them off). The XML is never loaded as a document, so external entities and DTDs are never fetched.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { XML: '<kota><nama>Medan</nama><kode>061</kode></kota>' }, expect: ['Well-formed XML', '  <nama>Medan</nama>'] };
