import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pascal-case',
  name: 'PascalCase Converter',
  description: 'Turn words or identifiers into PascalCase, as used for class and component names.',
  category: 'text',
  keywords: ['pascalcase', 'upper camel case', 'class name', 'component'],
  aliases: ['studlycase', 'upper camel case'],
  icon: 'case-upper',
  related: ['case-converter', 'camel-case', 'snake-case', 'kebab-case'],
  engine: 'case-converter',
  props: { focus: 'pascal' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every word starts with a capital and the words are joined with nothing between them: <code>user profile</code> → <code>UserProfile</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'user profile card' }, expect: 'UserProfileCard' };
