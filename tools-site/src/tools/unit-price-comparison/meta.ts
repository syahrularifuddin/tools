import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'unit-price-comparison',
  name: 'Unit Price Comparison',
  description: 'Compare pack sizes by price per kg, litre or piece and see which is the best value.',
  category: 'finance',
  keywords: ['unit price', 'price per kg', 'price per litre', 'best value', 'compare', 'grocery', 'bulk', 'shopping'],
  aliases: ['bandingkan harga', 'harga per kg', 'harga satuan', 'price per unit'],
  icon: 'scale',
  related: ['discount-calculator', 'vat-calculator', 'unit-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each item's price is divided by its quantity in a base unit (grams, millilitres or pieces) and the items are ranked from cheapest to dearest. "More expensive" is <code>unit price ÷ best unit price − 1</code>.</p>
<p>Conversions: 1 kg = 1000 g, 1 oz = 28.349523125 g, 1 lb = 453.59237 g, 1 L = 1000 ml, 1 US fl oz = 29.5735295625 ml. Weight and volume can't be compared with each other (that needs the product's density), so items in a different kind of unit than the first one are set aside.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Price: '20000', Quantity: '2' },
  expect: ['10,000', '44% more expensive'],
};
