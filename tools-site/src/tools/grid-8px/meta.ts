import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'grid-8px',
  name: '8px Grid Calculator',
  description: 'Snap values to an 8 or 4 px grid, build a spacing scale and work out column widths, with CSS.',
  category: 'design',
  keywords: ['8px grid', '4px grid', 'spacing', 'spacing scale', 'layout grid', 'columns', 'gutter', 'design tokens', 'css variables'],
  aliases: ['8 point grid', 'column width calculator', 'grid calculator'],
  icon: 'layout-grid',
  related: ['px-rem-converter', 'golden-ratio', 'viewport-units'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Snapping divides by the grid unit, rounds, and multiplies back: <code>nearest = round(value ÷ unit) × unit</code> (halves round up), with floor and ceiling for round down and round up. The spacing scale is the unit times 1, 2, 3…; rem values assume a 16 px root.</p>
<p>Column width is what remains of the container after both outer margins and the gutters between columns, shared equally: <code>column = (container − 2 × margin − (columns − 1) × gutter) ÷ columns</code>. A span of <code>n</code> columns is <code>n × column + (n − 1) × gutter</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Container width': '1440', 'Outer margin': '48' }, expect: '90px' };
