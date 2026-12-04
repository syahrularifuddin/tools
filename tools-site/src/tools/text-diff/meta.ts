import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'text-diff',
  name: 'Text Diff',
  description: 'See which words changed between two versions of a text, highlighted inline or side by side.',
  category: 'text',
  keywords: ['text diff', 'word diff', 'compare text', 'changes', 'revision', 'edits'],
  aliases: ['compare two texts', 'perbedaan teks'],
  icon: 'diff',
  engine: 'diff-checker',
  props: { gran: 'words' },
  related: ['diff-checker', 'markdown-diff'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each text is split into words, punctuation marks and the spaces between them. The Myers algorithm finds the fewest removals and additions between the two versions; removed words are struck through and added words are highlighted.</p>
<p>Counts include words only, not spaces or punctuation. Switch to lines or characters for a coarser or finer comparison.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Original text': 'the quick fox', 'Changed text': 'the slow fox' }, expect: '1 word added' };
