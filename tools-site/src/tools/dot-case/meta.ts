import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'dot-case',
  name: 'dot.case Converter',
  description: 'Turn words or identifiers into dot.case for config keys and translation keys.',
  category: 'text',
  keywords: ['dot case', 'dot notation', 'config key', 'i18n key'],
  aliases: ['dot notation'],
  icon: 'dot',
  related: ['case-converter', 'camel-case', 'pascal-case', 'snake-case'],
  engine: 'case-converter',
  props: { focus: 'dot' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Words are lower-cased and joined with dots: <code>app settings</code> → <code>app.settings</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'app settings theme' }, expect: 'app.settings.theme' };
