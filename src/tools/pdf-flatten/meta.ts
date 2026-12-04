import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-flatten',
  name: 'Flatten PDF Form',
  description: 'Turn filled-in PDF form fields into ordinary page content so they can no longer be edited.',
  category: 'pdf',
  keywords: ['pdf', 'flatten', 'form', 'fields', 'fillable', 'lock form', 'acroform'],
  aliases: ['ratakan formulir pdf', 'flatten pdf form', 'pdf form to static'],
  icon: 'layers',
  related: ['pdf-protect', 'pdf-restrict', 'pdf-inspector', 'pdf-compress'],
  engine: 'pdf-n-up',
  props: { mode: 'flatten' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each form field's current appearance (text, ticks, chosen options) is drawn into its page, and the field is removed from the form. The result looks the same but nothing can be typed into it, and every viewer shows the same values.</p>
<p>Flattening also helps before merging or splitting, which drop interactive fields. It is done with pdf-lib in this tab; nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Flatten form'], expect: ['sample-flattened.pdf', '1 form field flattened'] };
