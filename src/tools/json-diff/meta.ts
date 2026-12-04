import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-diff',
  name: 'JSON Diff',
  description: 'Compare two JSON documents by structure, ignoring key order, and list each added, removed or changed path.',
  category: 'data',
  keywords: ['json', 'diff', 'compare', 'difference', 'changes', 'structural'],
  aliases: ['json compare', 'bandingkan json'],
  icon: 'git-compare',
  related: ['json-sort-keys', 'json-studio', 'json-path'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Both documents are parsed and walked side by side. Objects are matched by key, so reordering keys is not a change. Arrays are matched by position: item 0 with item 0, and so on. Every difference is listed with its path in JSONPath style (<code>$.owner.city</code>, <code>$.tags[1]</code>) and the value before and after.</p>
<p>Numbers compare by value (<code>1.0</code> equals <code>1</code>), but very long numbers compare digit by digit so IDs beyond 2^53 are never rounded together. A value that changes type, such as <code>1</code> to <code>"1"</code>, counts as changed.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Original JSON': '{"plan":"basic","seats":3}', 'Changed JSON': '{"seats":5,"plan":"basic"}' }, expect: ['1 difference', '$.seats'] };
