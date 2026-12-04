import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'regex-splitter',
  name: 'Regex Splitter',
  description: 'Split text into parts wherever a regular expression matches, with an option to drop empty parts.',
  category: 'developer',
  keywords: ['regex', 'split', 'separator', 'delimiter', 'tokenize', 'list'],
  aliases: ['pisah teks regex', 'split by regex'],
  icon: 'scissors',
  engine: 'regex-tester',
  props: { mode: 'split' },
  related: ['regex-tester', 'regex-match-extractor', 'regex-escape'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The text is split with JavaScript's <code>String.split(regex)</code>: every match is a separator and the pieces between them are the parts. If the pattern has capture groups, their text is included as parts too; use <code>(?:…)</code> for grouping without that.</p>
<p>"Remove empty parts" drops parts that are empty or only whitespace, which happens when separators sit next to each other.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Test text': 'red | green|blue', Pattern: '\\s*\\|\\s*' },
  expect: ['3 parts', 'green'],
};
