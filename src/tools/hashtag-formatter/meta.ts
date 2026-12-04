import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'hashtag-formatter',
  name: 'Hashtag Formatter',
  description: 'Turn keywords and phrases into clean #CamelCase hashtags, without duplicates and within a limit.',
  category: 'social',
  keywords: ['hashtag', 'hashtags', 'instagram', 'tiktok', 'camelcase', 'tags', 'keywords'],
  aliases: ['hashtag generator', 'buat hashtag', 'tagar'],
  icon: 'hash',
  related: ['caption-formatter', 'social-character-counter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each phrase is split into words (letters, digits and underscores; punctuation and spaces are dropped) and joined into one tag. <strong>#CamelCase</strong> capitalises the first letter of every word, which makes tags easier to read and lets screen readers pronounce them word by word. <strong>#lowercase</strong> joins the words in small letters, and <strong>#AsTyped</strong> keeps your capitals.</p>
<p>Duplicates are found ignoring case, so <code>#TravelTips</code> and <code>#traveltips</code> count as one. Tags made only of digits are skipped because most platforms don't turn them into links. Accented and non-Latin letters are kept unless you switch on "Remove accents".</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Keywords: 'summer sale, beach day, Summer Sale' }, expect: ['#SummerSale #BeachDay', '1 duplicate removed'] };
