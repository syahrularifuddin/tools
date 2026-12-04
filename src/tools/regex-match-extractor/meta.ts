import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'regex-match-extractor',
  name: 'Regex Match Extractor',
  description: 'Pull every match of a regular expression (or one capture group) out of text, one per line.',
  category: 'developer',
  keywords: ['regex', 'extract', 'matches', 'capture group', 'grep', 'emails', 'list'],
  aliases: ['ambil teks regex', 'regex extract'],
  icon: 'list-filter',
  engine: 'regex-tester',
  props: { mode: 'extract' },
  related: ['regex-tester', 'regex-splitter', 'regex-library'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The pattern runs over your text with JavaScript's <code>RegExp</code> (keep the <code>g</code> flag on to find every match). Each match, or the capture group you pick, becomes one line of the result. "Remove duplicates" keeps the first occurrence of each value in order.</p>
<p>Matching runs in a background worker and is stopped after 1.5 seconds, so a runaway pattern can't freeze the page.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Test text': 'Mail ana@example.com and budi@example.org', 'Capture group': 'domain' },
  expect: ['2 values', 'example.org'],
};
