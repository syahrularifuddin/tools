import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'utm-builder',
  name: 'UTM Builder',
  description: 'Tag a link with utm_source, utm_medium, utm_campaign and more to track a campaign.',
  category: 'social',
  keywords: ['utm', 'campaign', 'tracking', 'analytics', 'link', 'url', 'marketing', 'source', 'medium'],
  aliases: ['campaign url builder', 'utm generator', 'utm link', 'buat link utm'],
  icon: 'tag',
  related: ['utm-cleaner', 'url-cleaner', 'query-string-builder', 'url-parser'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The tags are added to the link's query in this order: <code>utm_source</code>, <code>utm_medium</code>, <code>utm_campaign</code>, then the optional <code>utm_id</code>, <code>utm_term</code> and <code>utm_content</code>. Values are percent-encoded with UTF-8, so spaces become <code>%20</code>.</p>
<p>Any <code>utm_*</code> tags already in the link are replaced. Its other parameters and its <code>#fragment</code> are kept. A link without a scheme gets <code>https://</code>.</p>
<p>Analytics tools treat values as case-sensitive, so pick one spelling (lowercase is the usual choice) and reuse it.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Website URL': 'example.com/sale', 'Campaign source': 'Instagram Bio' },
  expect: 'utm_source=Instagram%20Bio',
};
