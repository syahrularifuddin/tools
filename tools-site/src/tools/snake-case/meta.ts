import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'snake-case',
  name: 'snake_case Converter',
  description: 'Turn words or identifiers into snake_case for Python, Ruby and database columns.',
  category: 'text',
  keywords: ['snake case', 'underscore', 'python', 'database column'],
  aliases: ['snakecase', 'underscore case'],
  icon: 'underline',
  related: ['case-converter', 'camel-case', 'pascal-case', 'kebab-case'],
  engine: 'case-converter',
  props: { focus: 'snake' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Words are lower-cased and joined with underscores: <code>Max Retry</code> → <code>max_retry</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Max Retry Count' }, expect: 'max_retry_count' };
