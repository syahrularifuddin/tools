import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'diff-checker',
  name: 'Diff Checker',
  description: 'Compare two texts or files by line, word or character, side by side or inline.',
  category: 'text',
  keywords: ['diff', 'compare', 'difference', 'changes', 'text compare', 'file compare', 'side by side'],
  aliases: ['bandingkan teks', 'text comparison', 'compare files'],
  icon: 'git-compare',
  related: ['text-diff', 'markdown-diff', 'find-replace'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Both texts are split into tokens (lines, words with the spaces between them, or characters as you see them, so emoji and accented letters stay whole). The Myers algorithm then finds the shortest set of removals and additions that turns the original into the changed text.</p>
<p><strong>Ignore case</strong> and <strong>Ignore whitespace</strong> change only how tokens are compared; each side still shows its own text. With lines, ignoring whitespace treats runs of spaces as one and skips leading and trailing spaces.</p>
<p>The comparison runs in a background thread of this page. Files you open are read in the browser and never uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Original text': 'one\ntwo', 'Changed text': 'one\nthree' }, expect: '1 line added' };
