import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'text-cleaner',
  name: 'Text Cleaner',
  description: 'Clean up lines of text: remove duplicates and blank lines, trim, sort, shuffle and number them.',
  category: 'text',
  keywords: ['clean text', 'lines', 'dedupe', 'sort', 'trim', 'whitespace', 'list'],
  aliases: ['text tidy', 'line tools', 'bersihkan teks'],
  icon: 'eraser',
  related: ['remove-duplicate-lines', 'sort-lines', 'remove-empty-lines'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Steps always run in this order: strip HTML, straighten quotes, remove line numbers, trim lines, remove extra spaces, remove empty lines, remove duplicates, sort, reverse, shuffle, add line numbers. Windows line endings are converted to plain line breaks first.</p>
<ul><li><strong>Duplicates</strong>: the first copy of each line is kept; blank lines are left alone. "Ignore case" treats <code>Apple</code> and <code>apple</code> as the same.</li>
<li><strong>Sort</strong>: A–Z follows your language's alphabet; Natural puts <code>file2</code> before <code>file10</code>; Length sorts shortest first.</li>
<li><strong>Shuffle</strong> uses the browser's cryptographic random generator for a fair Fisher–Yates shuffle.</li>
<li><strong>Strip HTML</strong> uses the browser's own HTML parser on a detached document, so nothing in the markup runs or loads.</li></ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'b  b\nb b\n\na' }, expect: ['4 lines in, 2 lines out', 'b b a'] };
